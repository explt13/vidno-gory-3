const express = require('express');
const bcrypt = require('bcryptjs');
const { Op } = require('sequelize');
const { User } = require('../models');
const { HttpError, wrap, onlyFields } = require('../helpers');
const { createSession, requireAuth, userToJson } = require('../auth');
const { checkUsername, checkEmail, checkPassword, ensureFree } = require('../userChecks');

const router = express.Router();

router.post('/register', wrap(async (req, res) => {
  const body = req.body || {};
  onlyFields(body, ['username', 'email', 'password']);
  const username = checkUsername(body.username);
  const email = checkEmail(body.email);
  checkPassword(body.password, 'password');

  await ensureFree({ username, email });

  const user = await User.create({
    username,
    email,
    password_hash: await bcrypt.hash(body.password, 10),
  });
  const session = await createSession(user);
  res.status(201).json({ ...session, user: userToJson(user) });
}));

// войти можно по username или по email
router.post('/login', wrap(async (req, res) => {
  const body = req.body || {};
  onlyFields(body, ['login', 'password']);
  if (typeof body.login !== 'string' || !body.login.trim() || typeof body.password !== 'string' || !body.password) {
    throw new HttpError(400, 'нужны login (username или email) и password');
  }

  const login = body.login.trim();
  const user = await User.findOne({
    where: { [Op.or]: [{ username: login }, { email: login.toLowerCase() }] },
    include: ['homeDistrict'],
  });
  // одинаковая ошибка, чтобы нельзя было узнать, какие логины существуют
  if (!user || !(await bcrypt.compare(body.password, user.password_hash))) {
    throw new HttpError(401, 'неверный логин или пароль');
  }

  const session = await createSession(user);
  res.json({ ...session, user: userToJson(user) });
}));

// выход удаляет текущую сессию, токен больше не работает
router.post('/logout', requireAuth, wrap(async (req, res) => {
  await req.session.destroy();
  res.status(204).end();
}));

module.exports = router;
