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

const User = sequelize.define('User', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  username: { type: DataTypes.STRING(32), allowNull: false, unique: true },
  email: { type: DataTypes.STRING(254), allowNull: false, unique: true },
  password_hash: { type: DataTypes.STRING(100), allowNull: false },
  role: { type: DataTypes.STRING(10), allowNull: false, defaultValue: 'user' },
  home_district_id: { type: DataTypes.INTEGER },
}, {
  tableName: 'users',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: false,
});

const Session = sequelize.define('Session', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  user_id: { type: DataTypes.INTEGER, allowNull: false },
  token_hash: { type: DataTypes.STRING(64), allowNull: false, unique: true },
  expires_at: { type: DataTypes.DATE, allowNull: false },
}, {
  tableName: 'sessions',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: false,
});

const Report = sequelize.define('Report', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  district_id: { type: DataTypes.INTEGER, allowNull: false },
  user_id: { type: DataTypes.INTEGER },
  visibility: { type: DataTypes.STRING(10), allowNull: false },
  comment: { type: DataTypes.STRING(280) },
}, {
  tableName: 'reports',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at',
});

// один район — много наблюдений
District.hasMany(Report, { foreignKey: 'district_id' });
Report.belongsTo(District, { foreignKey: 'district_id' });

// один пользователь — много наблюдений
User.hasMany(Report, { foreignKey: 'user_id' });
Report.belongsTo(User, { foreignKey: 'user_id', as: 'author' });

// один пользователь — много сессий (по одной на каждый вход)
User.hasMany(Session, { foreignKey: 'user_id' });
Session.belongsTo(User, { foreignKey: 'user_id' });

// у пользователя может быть «свой» район
User.belongsTo(District, { foreignKey: 'home_district_id', as: 'homeDistrict' });

// наблюдение — много вершин, вершина — много наблюдений
Report.belongsToMany(Peak, { through: 'report_peaks', foreignKey: 'report_id', otherKey: 'peak_id', timestamps: false });
Peak.belongsToMany(Report, { through: 'report_peaks', foreignKey: 'peak_id', otherKey: 'report_id', timestamps: false });

module.exports = { sequelize, District, Peak, User, Session, Report };
