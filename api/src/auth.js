const crypto = require('crypto');
const { Op } = require('sequelize');
const { Session, User, District } = require('./models');
const { HttpError } = require('./helpers');

const SESSION_DAYS = Number(process.env.SESSION_DAYS) || 7;

// в базе храним хэш токена: если базу украдут, токены из неё не подойдут
const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

async function createSession(user) {
  const token = crypto.randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  await Session.create({ user_id: user.id, token_hash: hashToken(token), expires_at: expiresAt });
  return { token, expires_at: expiresAt };
}

function readToken(req) {
  const header = req.get('Authorization') || '';
  const [type, token] = header.split(' ');
  return type === 'Bearer' && token ? token : null;
}

// для всех запросов: если есть верный токен, кладёт пользователя в req.user
async function loadUser(req, res, next) {
  try {
    req.user = null;
    const token = readToken(req);
    if (!token) return next();

    const session = await Session.findOne({
      where: { token_hash: hashToken(token), expires_at: { [Op.gt]: new Date() } },
      include: [{ model: User, include: [{ model: District, as: 'homeDistrict', attributes: ['slug', 'name'] }] }],
    });
    if (!session) throw new HttpError(401, 'токен недействителен или истёк, войди заново');

    req.user = session.User;
    req.session = session;
    next();
  } catch (err) {
    next(err);
  }
}

function requireAuth(req, res, next) {
  if (!req.user) return next(new HttpError(401, 'нужно войти: заголовок Authorization: Bearer <token>'));
  next();
}

function requireAdmin(req, res, next) {
  if (!req.user) return next(new HttpError(401, 'нужно войти: заголовок Authorization: Bearer <token>'));
  if (req.user.role !== 'admin') return next(new HttpError(403, 'это может делать только админ'));
  next();
}

function userToJson(u) {
  return {
    id: u.id,
    username: u.username,
    email: u.email,
    role: u.role,
    home_district: u.homeDistrict ? { slug: u.homeDistrict.slug, name: u.homeDistrict.name } : null,
    created_at: u.created_at,
  };
}

module.exports = { createSession, loadUser, requireAuth, requireAdmin, userToJson };
