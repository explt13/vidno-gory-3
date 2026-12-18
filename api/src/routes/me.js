const express = require('express');
const bcrypt = require('bcryptjs');
const { Op } = require('sequelize');
const { District, Session } = require('../models');
const { HttpError, wrap, onlyFields } = require('../helpers');
const { requireAuth, userToJson } = require('../auth');
const { checkUsername, checkEmail, checkPassword, ensureFree } = require('../userChecks');
const { listReports } = require('./reports');

const router = express.Router();

// всё в /api/me только для вошедших
router.use(requireAuth);

async function checkCurrentPassword(user, password) {
  if (typeof password !== 'string' || !(await bcrypt.compare(password, user.password_hash))) {
    throw new HttpError(403, 'неверный текущий пароль');
  }
}

router.get('/', (req, res) => {
  res.json(userToJson(req.user));
});

router.patch('/', wrap(async (req, res) => {
  const body = req.body || {};
  onlyFields(body, ['username', 'email', 'home_district']);
  if (!Object.keys(body).length) {
    throw new HttpError(400, 'нечего обновлять, передай username, email или home_district');
  }

  const changes = {};
  if ('username' in body) changes.username = checkUsername(body.username);
  if ('email' in body) changes.email = checkEmail(body.email);
  if ('home_district' in body) {
    if (body.home_district === null) {
      changes.home_district_id = null;
    } else {
      const district = await District.findOne({ where: { slug: String(body.home_district) } });
      if (!district) throw new HttpError(400, `нет такого района: ${body.home_district}`);
      changes.home_district_id = district.id;
    }
  }

  await ensureFree(changes, req.user.id);
  await req.user.update(changes);
  await req.user.reload({ include: ['homeDistrict'] });
  res.json(userToJson(req.user));
}));

// после смены пароля остальные сессии закрываются, текущая остаётся
router.put('/password', wrap(async (req, res) => {
  const body = req.body || {};
  onlyFields(body, ['current_password', 'new_password']);
  await checkCurrentPassword(req.user, body.current_password);
  checkPassword(body.new_password, 'new_password');

  await req.user.update({ password_hash: await bcrypt.hash(body.new_password, 10) });
  await Session.destroy({ where: { user_id: req.user.id, id: { [Op.ne]: req.session.id } } });
  res.status(204).end();
}));

// удаление аккаунта: каскадом удаляются его наблюдения и сессии
router.delete('/', wrap(async (req, res) => {
  const body = req.body || {};
  onlyFields(body, ['password']);
  await checkCurrentPassword(req.user, body.password);
  await req.user.destroy();
  res.status(204).end();
}));

router.get('/reports', wrap(async (req, res) => {
  res.json(await listReports(req.query, { user_id: req.user.id }));
}));

module.exports = router;
