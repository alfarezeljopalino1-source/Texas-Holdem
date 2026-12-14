const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const config = require('../config/env');

async function initializeDatabase() {
  const connection = await mysql.createConnection({
    host: config.db.host,
    port: config.db.port,
    user: config.db.user,
    password: config.db.password,
    multipleStatements: true
  });

  try {
    const schemaSql = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf-8');
    const seedSql = fs.readFileSync(path.join(__dirname, 'seed.sql'), 'utf-8');

    await connection.query(schemaSql);
    await connection.query(seedSql);
    console.log('Database Laragon MySQL "texas_holdem_tour" berhasil diinisialisasi.');
  } finally {
    await connection.end();
  }
}

if (require.main === module) {
  initializeDatabase().catch((err) => {
    console.error('Gagal inisialisasi database:', err.message);
    process.exit(1);
  });
}

module.exports = { initializeDatabase };
