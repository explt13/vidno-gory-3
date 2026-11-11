const express = require('express');
const { sequelize, District, Peak, Report } = require('../models');
const { HttpError, wrap, parseId, onlyFields } = require('../helpers');
const { reportInclude, reportToJson, reportOrder } = require('../reportView');

const router = express.Router();
const VISIBILITY = ['yes', 'partly', 'no'];

// проверка тела для POST и PUT, возвращает district и peaks из базы
async function validateReport(body) {
  onlyFields(body, ['district', 'visibility', 'comment', 'peak_ids']);
  const { district, visibility, comment, peak_ids = [] } = body;

  if (typeof district !== 'string' || !district) {
    throw new HttpError(400, 'district: slug района, список в GET /districts');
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
  if (!found) throw new HttpError(400, `нет такого района: ${district}, список в GET /districts`);

  const peaks = await Peak.findAll({ where: { id: uniquePeakIds } });
  if (peaks.length !== uniquePeakIds.length) {
    const existing = peaks.map((p) => p.id);
    const missing = uniquePeakIds.filter((id) => !existing.includes(id));
    throw new HttpError(400, `нет вершин с id: ${missing.join(', ')}`);
  }

  return { districtId: found.id, visibility, comment: comment || null, peaks };
}

async function loadReport(id) {
  const report = await Report.findByPk(id, { include: reportInclude });
  if (!report) throw new HttpError(404, `наблюдение ${id} не найдено`);
  return report;
}

router.get('/', wrap(async (req, res) => {
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 20, 1), 100);
  const where = {};

  if (req.query.visibility !== undefined) {
    if (!VISIBILITY.includes(req.query.visibility)) {
      throw new HttpError(400, `visibility: одно из ${VISIBILITY.join(', ')}`);
    }
    where.visibility = req.query.visibility;
  }

  const reports = await Report.findAll({ where, include: reportInclude, order: reportOrder, limit });
  res.json(reports.map(reportToJson));
}));

router.get('/:id', wrap(async (req, res) => {
  res.json(reportToJson(await loadReport(parseId(req.params.id))));
}));

router.post('/', wrap(async (req, res) => {
  const data = await validateReport(req.body || {});

  const id = await sequelize.transaction(async (t) => {
    const report = await Report.create(
      { district_id: data.districtId, visibility: data.visibility, comment: data.comment },
      { transaction: t }
    );
    await report.setPeaks(data.peaks, { transaction: t });
    return report.id;
  });

  res.status(201).json(reportToJson(await loadReport(id)));
}));

router.put('/:id', wrap(async (req, res) => {
  const id = parseId(req.params.id);
  const report = await Report.findByPk(id);
  if (!report) throw new HttpError(404, `наблюдение ${id} не найдено`);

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

router.delete('/:id', wrap(async (req, res) => {
  const id = parseId(req.params.id);
  const deleted = await Report.destroy({ where: { id } });
  if (!deleted) throw new HttpError(404, `наблюдение ${id} не найдено`);
  res.status(204).end();
}));

module.exports = router;
