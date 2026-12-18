// выдать пользователю роль admin:
// docker compose exec api node src/scripts/make-admin.js <username>
const { sequelize, User } = require('../models');

async function main() {
  const username = process.argv[2];
  if (!username) {
    console.error('укажи username: node src/scripts/make-admin.js <username>');
    process.exit(1);
  }
  const user = await User.findOne({ where: { username } });
  if (!user) {
    console.error(`пользователь ${username} не найден, сначала зарегистрируйся на сайте`);
    process.exit(1);
  }
  await user.update({ role: 'admin' });
  console.log(`${username} теперь admin`);
  await sequelize.close();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
