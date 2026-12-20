const mysql = require('mysql2/promise');
const { Pool, types } = require('pg');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

// Mode PostgreSQL (Vercel + Supabase)
if (process.env.DATABASE_URL) {
  // DATE (OID 1082) dikembalikan sebagai string 'YYYY-MM-DD'
  types.setTypeParser(1082, (v) => v);

  // 1. Baca sertifikat CA resmi Supabase
  const caPath = path.join(__dirname, 'certs', 'prod-ca-2021.crt');
  const caCert = fs.readFileSync(caPath, 'utf8');

  // 2. Bersihkan parameter sslmode dari URL agar tidak bentrok dengan objek ssl manual
  function cleanPgUrl(url) {
    if (!url) return url;
    try {
      const u = new URL(url);
      u.searchParams.delete('sslmode');
      u.searchParams.delete('sslrootcert');
      return u.toString();
    } catch {
      return url;
    }
  }

  const pgPool = new Pool({
    connectionString: cleanPgUrl(process.env.DATABASE_URL),
    ssl: {
      ca: caCert,
      rejectUnauthorized: true
    },
    max: 1,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 10000
  });

  function toPgPlaceholders(sql) {
    let i = 0;
    return sql.replace(/\?/g, () => `$${++i}`);
  }

  async function execute(sql, params = []) {
    let pgSql = toPgPlaceholders(sql.trim());
    const firstWord = sql.trim().split(/\s+/)[0].toLowerCase();

    if (/^insert\s+ignore\s/i.test(pgSql)) {
      pgSql = pgSql.replace(/^insert\s+ignore\s+/i, 'insert ');
      if (!/on\s+conflict/i.test(pgSql)) pgSql += ' ON CONFLICT DO NOTHING';
    }

    const isInsert = firstWord === 'insert';
    if (isInsert && !/returning/i.test(pgSql) && !/on\s+conflict/i.test(pgSql)) {
      pgSql += ' RETURNING *';
    }

    const res = await pgPool.query(pgSql, params);

    if (['select', 'with', 'show'].includes(firstWord)) {
      return [res.rows];
    }

    let insertId = null;
    if (res.rows && res.rows.length) {
      const row = res.rows[0];
      const key = Object.keys(row).find((k) => k.endsWith('_id'));
      insertId = key ? row[key] : Object.values(row)[0];
    }

    return [{ insertId, affectedRows: res.rowCount, rowCount: res.rowCount }];
  }

  // Kompatibilitas dengan src/server.js yang memanggil pool.getConnection()
  async function getConnection() {
    await pgPool.query('SELECT 1');
    return {
      query: (...args) => execute(...args),
      execute: (...args) => execute(...args),
      release: () => {}
    };
  }

  module.exports = {
    execute,
    query: execute,
    getConnection,
    rawPool: pgPool,
    isPostgres: true
  };
} else {
  // Mode lokal MySQL (Laragon)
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