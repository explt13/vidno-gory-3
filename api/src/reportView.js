const { District, Peak, User } = require('./models');

// что подгружать вместе с наблюдением
const reportInclude = [
  { model: District, attributes: ['slug', 'name'] },
  { model: User, as: 'author', attributes: ['id', 'username'] },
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
    author: r.author ? { id: r.author.id, username: r.author.username } : null,
    created_at: r.created_at,
    updated_at: r.updated_at,
  };
}

const reportOrder = [['created_at', 'DESC'], ['id', 'DESC']];

module.exports = { reportInclude, reportToJson, reportOrder };
