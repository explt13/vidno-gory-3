const { District, Peak } = require('./models');

// что подгружать вместе с наблюдением
const reportInclude = [
  { model: District, attributes: ['slug', 'name'] },
  { model: Peak, attributes: ['id', 'name', 'height_m'], through: { attributes: [] } },
];

function reportToJson(r) {
  return {
    id: r.id,
    district: r.District.slug,
    district_name: r.District.name,
    visibility: r.visibility,
    comment: r.comment,
    peaks: r.Peaks.map((p) => ({ id: p.id, name: p.name, height_m: p.height_m })),
    created_at: r.created_at,
  };
}

const reportOrder = [['created_at', 'DESC'], ['id', 'DESC']];

module.exports = { reportInclude, reportToJson, reportOrder };
