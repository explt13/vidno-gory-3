const express = require('express');
const { Op } = require('sequelize');
const { sequelize, District, Peak, Report } = require('../models');
const { HttpError, wrap, parseId, onlyFields, parsePaging, pageJson } = require('../helpers');
const { requireAuth } = require('../auth');
const { reportInclude, reportToJson } = require('../reportView');

const router = express.Router();
const VISIBILITY = ['yes', 'partly', 'no'];
const SORTS = {
  newest: [['created_at', 'DESC'], ['id', 'DESC']],
  oldest: [['created_at', 'ASC'], ['id', 'ASC']],
};

// дата YYYY-MM-DD по времени Алматы (UTC+5)
function parseDate(value, name) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || Number.isNaN(Date.parse(value))) {
    throw new HttpError(400, `${name}: дата в формате YYYY-MM-DD`);
  }
  return new Date(`${value}T00:00:00+05:00`);
}

// общий список с фильтрами, поиском, сортировкой и страницами
// используется в /reports, /me/reports, /districts/:slug/reports и /peaks/:id/reports
async function listReports(query, baseWhere = {}) {
  const paging = parsePaging(query);
  const where = { ...baseWhere };

  if (query.district !== undefined) {
    const district = await District.findOne({ where: { slug: String(query.district) } });
    if (!district) throw new HttpError(400, `нет такого района: ${query.district}`);
    where.district_id = district.id;
  }
  if (query.visibility !== undefined) {
    if (!VISIBILITY.includes(query.visibility)) {
      throw new HttpError(400, `visibility: одно из ${VISIBILITY.join(', ')}`);
    }
    where.visibility = query.visibility;
  }
  if (query.peak !== undefined) {
    const peakId = parseId(query.peak, 'peak');
    // id уже проверен как целое число, поэтому его можно вставить в SQL
    where.id = { [Op.in]: sequelize.literal(`(SELECT report_id FROM report_peaks WHERE peak_id = ${peakId})`) };
  }
  if (query.q !== undefined && String(query.q).trim()) {
    const q = String(query.q).trim().slice(0, 100).replace(/[\\%_]/g, '\\$&');
    where.comment = { [Op.iLike]: `%${q}%` };
  }
  if (query.from !== undefined || query.to !== undefined) {
    where.created_at = {};
    if (query.from !== undefined) where.created_at[Op.gte] = parseDate(String(query.from), 'from');
    if (query.to !== undefined) {
      // to включительно: до начала следующего дня
      const to = parseDate(String(query.to), 'to');
      where.created_at[Op.lt] = new Date(to.getTime() + 24 * 60 * 60 * 1000);
    }
  }

  const sort = query.sort === undefined ? 'newest' : query.sort;
  if (!SORTS[sort]) throw new HttpError(400, `sort: одно из ${Object.keys(SORTS).join(', ')}`);

  const { rows, count } = await Report.findAndCountAll({
    where,
    include: reportInclude,
    order: SORTS[sort],
    limit: paging.limit,
    offset: paging.offset,
    distinct: true,
  });
  return pageJson(rows.map(reportToJson), count, paging);
}

// проверка тела для POST и PUT, возвращает district и peaks из базы
async function validateReport(body) {
  onlyFields(body, ['district', 'visibility', 'comment', 'peak_ids']);
  const { district, visibility, comment, peak_ids = [] } = body;

  if (typeof district !== 'string' || !district) {
    throw new HttpError(400, 'district: slug района, список в GET /api/districts');
  }
  if (!VISIBILITY.includes(visibility)) {
    throw new HttpError(400, `visibility: одно из ${VISIBILITY.join(', ')}`);
  }
  if (comment != null && (typeof comment !== 'string' || comment.length > 280)) {
    throw new HttpError(400, 'comment: строка до 280 символов');
  }
  if (!Array.isArray(peak_ids) || !peak_ids.every((id) => Number.isInteger(id) && id > 0)) {
    throw new HttpError(400, 'peak_ids: массив id вершин');
  }
  const uniquePeakIds = [...new Set(peak_ids)];
  if (visibility === 'no' && uniquePeakIds.length) {
    throw new HttpError(400, 'если горы не видно, peak_ids должен быть пустым');
  }

  const found = await District.findOne({ where: { slug: district } });
  if (!found) throw new HttpError(400, `нет такого района: ${district}, список в GET /api/districts`);

  const peaks = await Peak.findAll({ where: { id: uniquePeakIds } });
  if (peaks.length !== uniquePeakIds.length) {
    const existing = peaks.map((p) => p.id);
    const missing = uniquePeakIds.filter((id) => !existing.includes(id));
    throw new HttpError(400, `нет вершин с id: ${missing.join(', ')}`);
  }

  return { districtId: found.id, visibility, comment: comment ? comment.trim() || null : null, peaks };
}

async function loadReport(id) {
  const report = await Report.findByPk(id, { include: reportInclude });
  if (!report) throw new HttpError(404, `наблюдение ${id} не найдено`);
  return report;
}

router.get('/', wrap(async (req, res) => {
  res.json(await listReports(req.query));
}));

router.get('/:id', wrap(async (req, res) => {
  res.json(reportToJson(await loadReport(parseId(req.params.id))));
}));

router.post('/', requireAuth, wrap(async (req, res) => {
  const data = await validateReport(req.body || {});

  const id = await sequelize.transaction(async (t) => {
    const report = await Report.create(
      { district_id: data.districtId, user_id: req.user.id, visibility: data.visibility, comment: data.comment },
      { transaction: t }
    );
    await report.setPeaks(data.peaks, { transaction: t });
    return report.id;
  });

  res.status(201).json(reportToJson(await loadReport(id)));
}));

// изменить может только автор
router.put('/:id', requireAuth, wrap(async (req, res) => {
  const id = parseId(req.params.id);
  const report = await Report.findByPk(id);
  if (!report) throw new HttpError(404, `наблюдение ${id} не найдено`);
  if (report.user_id !== req.user.id) throw new HttpError(403, 'изменять можно только свои наблюдения');

  const data = await validateReport(req.body || {});

  await sequelize.transaction(async (t) => {
    await report.update(
      { district_id: data.districtId, visibility: data.visibility, comment: data.comment },
      { transaction: t }
    );
    await report.setPeaks(data.peaks, { transaction: t });
  });

  res.json(reportToJson(await loadReport(id)));
}));

// удалить может автор или админ
router.delete('/:id', requireAuth, wrap(async (req, res) => {
  const id = parseId(req.params.id);
  const report = await Report.findByPk(id);
  if (!report) throw new HttpError(404, `наблюдение ${id} не найдено`);
  if (report.user_id !== req.user.id && req.user.role !== 'admin') {
    throw new HttpError(403, 'удалять можно только свои наблюдения');
  }
  await report.destroy();
  res.status(204).end();
}));

module.exports = router;
module.exports.listReports = listReports;
