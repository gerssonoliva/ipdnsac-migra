const fs = require('fs');
const { Client } = require('pg');
const copyFrom = require('pg-copy-streams').from;
const { pg: pgCfg } = require('../config/db');

/**
 * Carga datos desde un archivo CSV hacia una tabla RAW en PostgreSQL
 * Utiliza el comando COPY FROM que es extremadamente rápido para grandes volúmenes
 * 
 * @param {string} schema - Nombre del schema en PostgreSQL (ej: 'ipdnsac')
 * @param {string} rawTable - Nombre de la tabla RAW destino (ej: 'raw_ingreso')
 * @param {Array<string>} columns - Array con nombres de columnas en el orden del CSV
 * @param {string} csvFile - Ruta completa del archivo CSV a cargar
 * 
 * @example
 * await loadCsvToRaw('ipdnsac', 'raw_ingreso', ['id', 'nombre', 'fecha'], 'temp/ingreso.csv');
 */
async function loadCsvToRaw(schema, rawTable, columns, csvFile) {
  // Crear cliente de PostgreSQL (no se puede usar Pool para COPY streams)
  const client = new Client({
    host: process.env.PG_HOST,
    user: process.env.PG_USER,
    password: process.env.PG_PASS,
    database: process.env.PG_DB,
    port: process.env.PG_PORT || 5432
  });
  
  try {
    // Establecer conexión con PostgreSQL
    await client.connect();
    console.log(`🔌 Conectado a PostgreSQL: ${schema}.${rawTable}`);

    // TRUNCATE: Vaciar completamente la tabla RAW antes de cargar datos nuevos
    // Esto garantiza que no haya datos antiguos mezclados con los nuevos
    console.log(`🗑️  Limpiando tabla: ${schema}.${rawTable}`);
    await client.query(`TRUNCATE TABLE ${schema}.${rawTable}`);

    // Construir lista de columnas separadas por comas (ej: "col1, col2, col3")
    const cols = columns.join(', ');

    // Construir comando COPY FROM de PostgreSQL
    // - FORMAT csv: Indica que el archivo es CSV
    // - DELIMITER '|': Usa pipe como separador de campos
    // - NULL '\\N': Reconoce \N como valor NULL
    // - QUOTE '"': Usa comillas dobles para campos con caracteres especiales
    const sql = `COPY ${schema}.${rawTable} (${cols}) FROM STDIN WITH (FORMAT csv, DELIMITER '|', NULL '\\N', QUOTE '"')`;
    
    console.log(`📤 Iniciando carga desde: ${csvFile}`);

    // Crear stream de COPY para PostgreSQL
    // Esto permite enviar datos de forma continua sin cargar todo en memoria
    const stream = client.query(copyFrom(sql));

    // Crear stream de lectura del archivo CSV
    const fileStream = fs.createReadStream(csvFile);

    // Conectar el stream del archivo con el stream de PostgreSQL
    // Los datos fluyen directamente: Archivo → PostgreSQL
    await new Promise((resolve, reject) => {
      fileStream
        .pipe(stream) // Conectar streams
        .on('finish', () => {
          // Evento: Se terminó de transferir todos los datos
          console.log(`✅ Carga completada: ${schema}.${rawTable}`);
          resolve();
        })
        .on('error', (err) => {
          // Evento: Ocurrió un error durante la transferencia
          console.error(`❌ Error en carga: ${err.message}`);
          reject(err);
        });
    });

    // Obtener cantidad de registros cargados (opcional, para estadísticas)
    const result = await client.query(`SELECT COUNT(*) as total FROM ${schema}.${rawTable}`);
    console.log(`   📊 Registros cargados: ${result.rows[0].total}`);

  } catch (err) {
    throw new Error(`Error cargando CSV a ${schema}.${rawTable}: ${err.message}`);
  } finally {
    // Cerrar la conexión, incluso si hubo errores
    // Esto evita memory leaks y conexiones colgadas
    await client.end();
    console.log(`🔌 Conexión cerrada`);
  }
}

module.exports = { loadCsvToRaw };
