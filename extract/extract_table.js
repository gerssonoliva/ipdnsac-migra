const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const { getMysqlConnection } = require('../config/db');

/**
 * Obtiene automáticamente las columnas de una tabla MySQL
 * @param {Object} connection - Conexión MySQL activa
 * @param {string} tableName - Nombre de la tabla
 * @returns {Array<string>} Array con nombres de columnas
 */
async function getTableColumns(connection, tableName) {
  const query = `SHOW COLUMNS FROM ${tableName}`;
  const [columns] = await connection.execute(query);
  
  // Retornar solo los nombres de las columnas
  return columns.map(col => col.Field);
}

/**
 * Extrae datos de MySQL y los escribe en un archivo CSV
 * @param {string} tableName - Nombre de la tabla en MySQL
 * @param {string} outputPath - Ruta del archivo CSV de salida
 */

async function extractTable(tableName, outputPath) {
  let connection;
  
  try {
    // Conectar a MySQL
    connection = await getMysqlConnection();
    
    // 🎯 EXTRAER COLUMNAS AUTOMÁTICAMENTE
    const columns = await getTableColumns(connection, tableName);
    console.log(`📋 Columnas detectadas (${columns.length}): ${columns.slice(0, 5).join(', ')}...`);

    // Detectar si existe columna {tableName}_xac
    const xacColumnName = `${tableName}_xac`;
    const hasXacColumn = columns.includes(xacColumnName);

    // Construir query SELECT
    const columnList = columns.join(', ');
    let query = `SELECT ${columnList} FROM ${tableName}`;
    
    // Si existe columna _xac, filtrar solo registros activos
    if (hasXacColumn) {
      query += ` WHERE ${xacColumnName} = 1`;
      console.log(`🔍 Filtrando registros activos: ${xacColumnName} = 1`);
    }

    // APLICAR MÁS VALIDACIONES PARA LIMPIAR DATA




    //

    // Ejecutar query
    const [rows] = await connection.execute(query);
    
    if (rows.length === 0) {
      console.log(`⚠️  No hay datos en la tabla ${tableName}`);
      // Crear archivo vacío para evitar errores posteriores
      fs.writeFileSync(outputPath, '');
      return { columns, rowCount: 0 };
    }
    
    // Convertir a CSV con delimitador pipe (|)
    const csvLines = rows.map(row => {
      return columns.map(col => {
        const value = row[col];
        
        // Manejar NULL como \N (formato PostgreSQL)
        if (value === null || value === undefined) {
          return '\\N';
        }
        
        // Manejar fechas válidas e inválidas
        if (value instanceof Date) {
          // Verificar si la fecha es válida
          if (isNaN(value.getTime())) {
            // Fecha inválida (ej: 0000-00-00) → convertir a NULL
            return '\\N';
          }
          // Fecha válida → convertir a formato ISO
          return value.toISOString();
        }
        
        // Manejar strings que parecen fechas inválidas de MySQL
        if (typeof value === 'string') {
          // Detectar fechas inválidas comunes de MySQL
          if (value === '0000-00-00' || value === '0000-00-00 00:00:00' || value.startsWith('0000-')) {
            return '\\N';
          }
        }
        
        // Escapar caracteres especiales
        let strValue = String(value);
        
        // Reemplazar pipe (|) por espacio para evitar conflictos
        strValue = strValue.replace(/\|/g, ' ');
        
        // Reemplazar saltos de línea por espacios
        strValue = strValue.replace(/\r?\n/g, ' ');
        
        return strValue;
      }).join('|');
    });
    
    // Escribir archivo CSV
    fs.writeFileSync(outputPath, csvLines.join('\n'), 'utf-8');
    
    console.log(`✅ Extracted ${rows.length} rows${hasXacColumn ? ' (solo activos)' : ''}`);
    
    // Retornar columnas y cantidad de filas
    return { columns, rowCount: rows.length };

  } catch (err) {
    throw new Error(`Error extracting table ${tableName}: ${err.message}`);
  } finally {
    // Cerrar conexión MySQL
    if (connection) {
      await connection.end();
    }
  }
}
module.exports = { extractTable };
