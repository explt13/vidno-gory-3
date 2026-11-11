const express = require('express');
const { UniqueConstraintError } = require('sequelize');
const { Peak } = require('../models');
const { HttpError, wrap, parseId, onlyFields } = require('../helpers');
const { reportInclude, reportToJson, reportOrder } = require('../reportView');

const router = express.Router();

function checkName(name) {
  if (typeof name !== 'string' || !name.trim() || name.trim().length > 64) {
    throw new HttpError(400, 'name: непустая строка до 64 символов');
  }
}

function checkHeight(height) {
  if (!Number.isInteger(height) || height < 1 || height > 9000) {
    throw new HttpError(400, 'height_m: целое число от 1 до 9000');
  }
}

async function loadPeak(id) {
  const peak = await Peak.findByPk(id);
  if (!peak) throw new HttpError(404, `вершина ${id} не найдена`);
  return peak;
}

async function saveUnique(fn) {
  try {
    return await fn();
  } catch (err) {
    if (err instanceof UniqueConstraintError) throw new HttpError(409, 'вершина с таким name уже есть');
    throw err;
  }
}

router.get('/', wrap(async (req, res) => {
  res.json(await Peak.findAll({ order: [['height_m', 'DESC']] }));
}));

router.get('/:id', wrap(async (req, res) => {
  res.json(await loadPeak(parseId(req.params.id)));
}));

// наблюдения, в которых эту вершину было видно
router.get('/:id/reports', wrap(async (req, res) => {
  const peak = await loadPeak(parseId(req.params.id));
  const reports = await peak.getReports({ include: reportInclude, order: reportOrder, joinTableAttributes: [] });
  res.json(reports.map(reportToJson));
}));

router.post('/', wrap(async (req, res) => {
  const body = req.body || {};
  onlyFields(body, ['name', 'height_m']);
  checkName(body.name);
  checkHeight(body.height_m);

  const peak = await saveUnique(() => Peak.create({ name: body.name.trim(), height_m: body.height_m }));
  res.status(201).json(peak);
}));

router.patch('/:id', wrap(async (req, res) => {
  const id = parseId(req.params.id);
  const body = req.body || {};
  onlyFields(body, ['name', 'height_m']);
  if (!('name' in body) && !('height_m' in body)) {
    throw new HttpError(400, 'нечего обновлять, передай name и/или height_m');
  }
  if ('name' in body) checkName(body.name);
  if ('height_m' in body) checkHeight(body.height_m);

  const peak = await loadPeak(id);
  const changes = {};
  if ('name' in body) changes.name = body.name.trim();
  if ('height_m' in body) changes.height_m = body.height_m;

  await saveUnique(() => peak.update(changes));
  res.json(peak);
}));

router.delete('/:id', wrap(async (req, res) => {
  const id = parseId(req.params.id);
  const deleted = await Peak.destroy({ where: { id } });
  if (!deleted) throw new HttpError(404, `вершина ${id} не найдена`);
  res.status(204).end();
}));

module.exports = router;
