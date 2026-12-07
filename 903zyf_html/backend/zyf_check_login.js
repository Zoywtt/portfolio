require('dotenv').config();
const m = require('mysql2/promise');
(async () => {
  try {
    const p = await m.createConnection({
      host: process.env.DB_HOST,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME
    });
    const sql = "SELECT a.zyf_id AS zyf_account_id, a.zyf_user_id, a.zyf_username, a.zyf_password_hash, a.zyf_role, a.zyf_status, DATE_FORMAT(a.zyf_created_at, '%Y-%m-%d') AS zyf_account_created, h.zyf_nickname, h.zyf_city, h.zyf_house_type, DATE_FORMAT(h.zyf_register_date, '%Y-%m-%d') AS zyf_register_date FROM zyf_account a JOIN zyf_home_user h ON h.zyf_id = a.zyf_user_id WHERE a.zyf_username = ? LIMIT 1";
    const [r] = await p.query(sql, ['demo']);
    console.log(r);
    await p.end();
  } catch (e) {
    console.error(e);
  }
})();
