
const { Pool } = require('pg');

const pool = new Pool({
  user: 'postgres',
  host: 'localhost',
  database: 'chat',
  password: 'postgres',
  port: 5432,
});

module.exports = pool;
