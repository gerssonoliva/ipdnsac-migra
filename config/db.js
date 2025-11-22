require('dotenv').config();
const mysql = require('mysql2/promise');
const { Pool } = require('pg');

// Configuración de MySQL
function getMysqlConnection() {
  return mysql.createConnection({
    host: process.env.MYSQL_HOST,
    user: process.env.MYSQL_USER,
    password: process.env.MYSQL_PASS,
    database: process.env.MYSQL_DB
  });
}

// Configuración de PostgreSQL - Pool único
let pgPool = null;

function getPostgresPool() {
  if (!pgPool) {
    pgPool = new Pool({
      host: process.env.PG_HOST,
      user: process.env.PG_USER,
      password: process.env.PG_PASS,
      database: process.env.PG_DB,
      port: process.env.PG_PORT || 5432,
      max: 10, // Máximo de conexiones en el pool
      idleTimeoutMillis: 30000, // Tiempo de espera antes de cerrar conexiones inactivas
      connectionTimeoutMillis: 2000 // Tiempo máximo para conectar
    });

    // Manejar errores del pool
    pgPool.on('error', (err) => {
      console.error('❌ Error inesperado en el pool de PostgreSQL:', err);
    });
  }
  
  return pgPool;
}

module.exports = {
  getMysqlConnection,
  getPostgresPool
};