const express = require('express');
const { District } = require('../models');
const { HttpError, wrap } = require('../helpers');
const { listReports } = require('./reports');

const router = express.Router();

async function loadDistrict(slug) {
  const district = await District.findOne({ where: { slug } });
  if (!district) throw new HttpError(404, `нет такого района: ${slug}`);
  return district;
}

router.get('/', wrap(async (req, res) => {
  res.json(await District.findAll({ attributes: ['slug', 'name'], order: [['name', 'ASC']] }));
}));

router.get('/:slug', wrap(async (req, res) => {
  const district = await loadDistrict(req.params.slug);
  const reportsCount = await district.countReports();
  res.json({ slug: district.slug, name: district.name, reports_count: reportsCount });
}));

// наблюдения района, с теми же фильтрами и страницами, что /reports
router.get('/:slug/reports', wrap(async (req, res) => {
  const district = await loadDistrict(req.params.slug);
  const { district: ignored, ...query } = req.query;
  res.json(await listReports(query, { district_id: district.id }));
}));

module.exports = router;
