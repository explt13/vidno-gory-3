const express = require('express');
const { QueryTypes } = require('sequelize');
const { sequelize } = require('../models');
const { wrap } = require('../helpers');

const router = express.Router();

// yes = 1, partly = 0.5, no = 0
function score(c) {
  if (!c.total) return null;
  return Math.round(((c.yes + c.partly * 0.5) / c.total) * 100);
}

function verdict(s) {
  if (s === null) return 'сегодня ещё никто не смотрел в окно';
  if (s >= 70) return 'горы видно, хороший день для прогулки';
  if (s >= 35) return 'дымка, горы еле угадываются';
  return 'гор не видно, лучше закрыть окна';
}

router.get('/health', wrap(async (req, res) => {
  await sequelize.authenticate();
  res.json({ status: 'ok' });
}));

// агрегация удобнее на SQL, поэтому здесь запрос через sequelize.query
router.get('/today', wrap(async (req, res) => {
  const rows = await sequelize.query(
    `SELECT d.slug, d.name,
            count(r.id)::int AS total,
            count(*) FILTER (WHERE r.visibility = 'yes')::int    AS yes,
            count(*) FILTER (WHERE r.visibility = 'partly')::int AS partly,
            count(*) FILTER (WHERE r.visibility = 'no')::int     AS hidden
     FROM districts d
     LEFT JOIN reports r
       ON r.district_id = d.id
      AND r.created_at >= date_trunc('day', now() AT TIME ZONE 'Asia/Almaty') AT TIME ZONE 'Asia/Almaty'
     GROUP BY d.id
     ORDER BY d.name`,
    { type: QueryTypes.SELECT }
  );

  const city = { total: 0, yes: 0, partly: 0 };
  for (const d of rows) {
    city.total += d.total;
    city.yes += d.yes;
    city.partly += d.partly;
  }
  const cityScore = score(city);

  res.json({
    city: { reports: city.total, score: cityScore, verdict: verdict(cityScore) },
    districts: rows.map((d) => {
      const s = score(d);
      return {
        district: d.slug,
        name: d.name,
        reports: d.total,
        votes: { yes: d.yes, partly: d.partly, no: d.hidden },
        score: s,
        verdict: verdict(s),
      };
    }),
  });
}));

module.exports = router;
