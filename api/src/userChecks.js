const { Op } = require('sequelize');
const { User } = require('./models');
const { HttpError } = require('./helpers');

function checkUsername(value) {
  if (typeof value !== 'string' || !/^[a-zA-Z0-9_]{3,32}$/.test(value.trim())) {
    throw new HttpError(400, 'username: от 3 до 32 символов, латиница, цифры и _');
  }
  return value.trim();
}

function checkEmail(value) {
  if (typeof value !== 'string' || value.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())) {
    throw new HttpError(400, 'email: неверный адрес');
  }
  return value.trim().toLowerCase();
}

// bcrypt учитывает только первые 72 байта пароля
function checkPassword(value, field) {
  if (typeof value !== 'string' || value.length < 8 || Buffer.byteLength(value) > 72) {
    throw new HttpError(400, `${field}: от 8 символов (не больше 72 байт)`);
  }
}

// 409, если username или email уже у другого пользователя
async function ensureFree({ username, email }, exceptId = null) {
  const or = [];
  if (username) or.push({ username });
  if (email) or.push({ email });
  if (!or.length) return;

  const where = { [Op.or]: or };
  if (exceptId) where.id = { [Op.ne]: exceptId };
  const taken = await User.findOne({ where });
  if (!taken) return;
  if (username && taken.username === username) throw new HttpError(409, 'этот username уже занят');
  throw new HttpError(409, 'этот email уже зарегистрирован');
}

module.exports = { checkUsername, checkEmail, checkPassword, ensureFree };
