const { DataTypes } = require('sequelize');
const sequelize = require('./db');

// таблицы создаёт db/init.sql, модели только описывают их

const District = sequelize.define('District', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  slug: { type: DataTypes.STRING(32), allowNull: false, unique: true },
  name: { type: DataTypes.STRING(64), allowNull: false },
}, { tableName: 'districts', timestamps: false });

const Peak = sequelize.define('Peak', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  name: { type: DataTypes.STRING(64), allowNull: false, unique: true },
  height_m: { type: DataTypes.INTEGER, allowNull: false },
}, { tableName: 'peaks', timestamps: false });

const Report = sequelize.define('Report', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  district_id: { type: DataTypes.INTEGER, allowNull: false },
  visibility: { type: DataTypes.STRING(10), allowNull: false },
  comment: { type: DataTypes.STRING(280) },
}, {
  tableName: 'reports',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: false,
});

// один район — много наблюдений
District.hasMany(Report, { foreignKey: 'district_id' });
Report.belongsTo(District, { foreignKey: 'district_id' });

// наблюдение — много вершин, вершина — много наблюдений
Report.belongsToMany(Peak, { through: 'report_peaks', foreignKey: 'report_id', otherKey: 'peak_id', timestamps: false });
Peak.belongsToMany(Report, { through: 'report_peaks', foreignKey: 'peak_id', otherKey: 'report_id', timestamps: false });

module.exports = { sequelize, District, Peak, Report };
