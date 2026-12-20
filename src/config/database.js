const mysql = require('mysql2/promise');
const { Pool, types } = require('pg');
require('dotenv').config();

if (process.env.DATABASE_URL) {
  types.setTypeParser(1082, (v) => v);

  const isServerless = Boolean(process.env.VERCEL);
  const pgPool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false },
    max: isServerless ? 1 : Number(process.env.PG_POOL_MAX || 5),
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 10000
  });

  function toPgPlaceholders(sql) {
    let i = 0;
    return sql.replace(/\?/g, () => `$${++i}`);
  }

  async function execute(sql, params = []) {
    const trimmed = sql.trim();
    const firstWord = trimmed.split(/\s+/)[0].toLowerCase();
    let pgSql = toPgPlaceholders(trimmed);
    if (/^insert\s+ignore\s/i.test(pgSql)) {
      pgSql = pgSql.replace(/^insert\s+ignore\s+/i, 'insert ');
      if (!/on\s+conflict/i.test(pgSql)) {
        pgSql += ' ON CONFLICT DO NOTHING';
      }
    }

    const isInsert = firstWord === 'insert';
    if (isInsert && !/returning/i.test(pgSql)) {
      pgSql += ' RETURNING *';
    }

    const res = await pgPool.query(pgSql, params);

    if (['select', 'with', 'show'].includes(firstWord)) {
      return [res.rows];
    }

    let insertId = null;
    if (res.rows && res.rows.length) {
      const row = res.rows[0];
      const pkKey = Object.keys(row).find((k) => k.endsWith('_id'));
      insertId = pkKey ? row[pkKey] : Object.values(row)[0];
    }

    return [{ insertId, affectedRows: res.rowCount, rowCount: res.rowCount }];
  }

  module.exports = {
    execute,
    query: execute,
    rawPool: pgPool,
    isPostgres: true
  };
} else {
  const pool = mysql.createPool({
    host: process.env.DB_HOST || '127.0.0.1',
    port: process.env.DB_PORT || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'school_information',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    dateStrings: true
  });
  module.exports = pool;
}