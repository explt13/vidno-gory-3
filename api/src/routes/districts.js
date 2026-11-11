const express = require('express');
const { District, Report } = require('../models');
const { HttpError, wrap } = require('../helpers');
const { reportInclude, reportToJson, reportOrder } = require('../reportView');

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

// все наблюдения района
router.get('/:slug/reports', wrap(async (req, res) => {
  const district = await loadDistrict(req.params.slug);
  const reports = await Report.findAll({
    where: { district_id: district.id },
    include: reportInclude,
    order: reportOrder,
  });
  res.json(reports.map(reportToJson));
}));

module.exports = router;
