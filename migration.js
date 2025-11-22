const path = require('path');
const fs = require('fs');
const { extractTable } = require('./extract/extract_table');
const { loadCsvToRaw } = require('./load/load_raw');
const { getPostgresPool } = require('./config/db'); // Esto mostrará errores de pgsql, ya que es nativo Node.js, funciona en cualquier sistema operativo

// columnas en el mismo orden que usamos en SQL
/* const ingresoCols = [
  'tb_ingreso_id','tb_ingreso_fecreg','tb_ingreso_fecmod','tb_ingreso_usureg','tb_ingreso_usumod',
  'tb_ingreso_xac','tb_ingreso_fec','tb_documento_id','tb_ingreso_numdoc','tb_ingreso_det',
  'tb_ingreso_imp','tb_ingreso_est','tb_cuenta_id','tb_subcuenta_id','tb_cliente_id',
  'tb_caja_id','tb_moneda_id','tb_modulo_id','tb_ingreso_modide','tb_empresa_id',
  'tb_ingreso_fecdep','tb_ingreso_numope','tb_ingreso_mondep','tb_ingreso_comi','tb_cuentadeposito_id',
  'tb_banco_id','tb_mediopago_id','tb_ingreso_ap','tb_ingreso_mot','tb_ingreso_pro',
  'tb_ingreso_detex','tb_ventainterna_id','tb_ingreso_array','tb_ingreso_tipcam','tb_chequedetalle_id',
  'tb_ingreso_apro'
];

const egresoCols = [
  'tb_egreso_id','tb_egreso_fecreg','tb_egreso_fecmod','tb_egreso_usureg','tb_egreso_usumod',
  'tb_egreso_xac','tb_egreso_fec','tb_documento_id','tb_egreso_numdoc','tb_egreso_det',
  'tb_egreso_imp','tb_egreso_tipcam','tb_egreso_est','tb_cuenta_id','tb_subcuenta_id',
  'tb_proveedor_id','tb_cliente_id','tb_usuario_id','tb_caja_id','tb_moneda_id',
  'tb_modulo_id','tb_egreso_modide','tb_empresa_id','tb_egreso_ap','tb_egreso_mot',
  'tb_egreso_detalleplanilla','tb_egreso_fecdep','tb_egreso_numope','tb_egreso_mondep','tb_egreso_comi',
  'tb_cuentadeposito_id','tb_banco_id','tb_mediopago_id','tb_egreso_apro'
]; */

/**
 * Valida que el archivo CSV exista, sea legible y tenga contenido
 * @param {string} filePath - Ruta del archivo CSV
 * @param {string} tableName - Nombre de la tabla (para logs)
 * @throws {Error} Si el archivo no existe, no es legible o está vacío
 */
function validateCsvFile(filePath, tableName) {
  // Verificar que el archivo existe
  if (!fs.existsSync(filePath)) {
    throw new Error(`❌ Archivo CSV no encontrado: ${filePath} (tabla: ${tableName})`);
  }

  // Verificar que el archivo es legible
  try {
    fs.accessSync(filePath, fs.constants.R_OK);
  } catch (err) {
    throw new Error(`❌ Archivo CSV no es legible: ${filePath} (tabla: ${tableName})`);
  }

  // Verificar que el archivo no está vacío
  const stats = fs.statSync(filePath);
  if (stats.size === 0) {
    throw new Error(`❌ Archivo CSV está vacío: ${filePath} (tabla: ${tableName})`);
  }

  // Verificar que tiene al menos una línea de datos (más allá de posible header)
  const content = fs.readFileSync(filePath, 'utf-8');
  const lines = content.trim().split('\n');
  
  if (lines.length === 0) {
    throw new Error(`❌ Archivo CSV sin datos: ${filePath} (tabla: ${tableName})`);
  }

  console.log(`✅ Validación OK: ${tableName} - ${lines.length} líneas, ${(stats.size / 1024).toFixed(2)} KB`);
}

/**
 * Ejecuta un archivo SQL usando el cliente pg de Node.js
 * @param {string} sqlFilePath - Ruta del archivo SQL
 * @param {string} description - Descripción para logs
 */
async function executeSqlFile(sqlFilePath, description) {
  const pgPool = getPostgresPool();
  
  try {
    // Leer el contenido del archivo SQL
    const sqlContent = fs.readFileSync(sqlFilePath, 'utf-8');
    
    // Ejecutar el SQL
    console.log(`🔄 Ejecutando: ${description}`);
    const result = await pgPool.query(sqlContent);
    
    console.log(`✅ ${description} - Completado exitosamente`);
    
    // Si hay filas afectadas, mostrarlas
    if (result.rowCount !== undefined && result.rowCount !== null) {
      console.log(`   📊 Filas afectadas: ${result.rowCount}`);
    }
    
  } catch (err) {
    throw new Error(`❌ Error ejecutando ${description}: ${err.message}`);
  }
}

async function runMigration() {
  const pgPool = getPostgresPool();
  
  try {
    const ingresoPath = path.join(__dirname, 'temp', 'tb_ingreso.csv');
    const egresoPath = path.join(__dirname, 'temp', 'tb_egreso.csv');

    // ====== EXTRACT ======
    console.log('== EXTRACT tb_ingreso from MySQL to CSV ==');
    const ingresoResult = await extractTable('tb_ingreso', ingresoPath);

    console.log('\n== EXTRACT tb_egreso from MySQL to CSV ==');
    const egresoResult = await extractTable('tb_egreso', egresoPath);

    // ====== VALIDATE ======
    console.log('\n== VALIDATING CSV FILES ==');
    validateCsvFile(ingresoPath, 'tb_ingreso');
    validateCsvFile(egresoPath, 'tb_egreso');

    // ====== LOAD ======
    console.log('\n== LOAD CSV to PostgreSQL RAW (ingreso) ==');
    await loadCsvToRaw('ipdnsac', 'raw_ingreso', ingresoResult.columns, ingresoPath);

    console.log('== LOAD CSV to PostgreSQL RAW (egreso) ==');
    await loadCsvToRaw('ipdnsac', 'raw_egreso', egresoResult.columns, egresoPath);

    // ====== SYNC ======
    console.log('\n== SYNCHRONIZATION: RAW → FINAL TABLES ==');
    
    await executeSqlFile(
      path.join(__dirname, 'sync', 'sync_ingreso.sql'),
      'SYNC ingreso (RAW → FINAL)'
    );
    
    await executeSqlFile(
      path.join(__dirname, 'sync', 'sync_egreso.sql'),
      'SYNC egreso (RAW → FINAL)'
    );

    console.log('\n✅ == MIGRATION COMPLETE ==');

  } catch (err) {
    console.error('\n❌ Migration error:', err.message);
    console.error('Stack:', err.stack);
    process.exit(1);
  } finally {
    // Cerrar conexiones
    await pgPool.end();
    console.log('🔌 Database connections closed');
  }
}

runMigration();