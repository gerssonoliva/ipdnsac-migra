# IPDNSAC – Sistema de Migración MySQL → PostgreSQL (ETL RAW → FINAL) - Usando Node.js v24.1.0

Este proyecto implementa un sistema **ETL completo y reutilizable** para migrar información desde MySQL hacia PostgreSQL, usando las tablas **`tb_ingreso`** y **`tb_egreso`** solo como ejemplo.  
El sistema está preparado para que agregues **cualquier cantidad de tablas** siguiendo el mismo patrón.

Incluye:

- ✅ Extracción desde MySQL → CSV (zona RAW)
- ✅ Validación automática de archivos CSV
- ✅ Carga hacia PostgreSQL usando COPY (rápido y eficiente)
- ✅ Sincronización RAW → TABLAS FINALES (SQL)
- ✅ Ejecución SQL nativa con pg (sin dependencia de psql)
- ✅ Arquitectura modular y escalable
- ✅ Ejecución incremental y repetible
- ✅ Configuración clara con `.env`
- ✅ Logs detallados con estadísticas
- ✅ Manejo robusto de errores

---

## 📁 Estructura del Proyecto

```graphql
IPDNSAC-MIGRA/
├── config/
│   └── db.js                 # Conexión MySQL + PostgreSQL
│
├── extract/
│   └── extract_table.js      # Exporta tabla MySQL → CSV (RAW)
│
├── load/
│   └── load_raw.js           # Carga CSV → PostgreSQL (RAW)
│
├── sync/
│   ├── sync_ingreso.sql      # Sincroniza RAW → tabla final
│   └── sync_egreso.sql
│
├── temp/
│   ├── tb_ingreso.csv        # CSV temporal generado automáticamente
│   └── tb_egreso.csv
│
├── .env                      # Configuración de conexiones (NO subir a Git)
├── .env.example              # Plantilla para otros usuarios
├── .gitignore                # Archivos excluidos del control de versiones
├── migration.js              # Script ETL principal (ejecución completa)
├── package.json
└── README.md
```

---

## 🚀 Instalación Rápida

### 1️⃣ Clonar o descargar el proyecto

```bash
cd c:\laragon\www\
git clone [URL-del-repo] ipdnsac-migra
cd ipdnsac-migra
```

### 2️⃣ Instalar dependencias

```bash
npm install
```

### 3️⃣ Configurar variables de entorno

Copia `.env.example` a `.env` y ajusta las credenciales:

```env
MYSQL_HOST=localhost
MYSQL_USER=root
MYSQL_PASS=tu_password
MYSQL_DB=nombre_bd_origen

PG_HOST=localhost
PG_PORT=5432
PG_USER=postgres
PG_PASS=tu_password
PG_DB=ipdnsac_bi
PG_SCHEMA=ipdnsac
```

### 4️⃣ Crear estructura en PostgreSQL

```sql
-- Crear base de datos
CREATE DATABASE ipdnsac_bi;

-- Conectar a ipdnsac_bi y crear schema
\c ipdnsac_bi
CREATE SCHEMA IF NOT EXISTS ipdnsac;

-- Crear tablas RAW (ejemplo para tb_ingreso)
CREATE TABLE ipdnsac.raw_ingreso (
  tb_ingreso_id INTEGER,
  tb_ingreso_fecreg TIMESTAMP,
  tb_ingreso_fecmod TIMESTAMP,
  tb_ingreso_usureg INTEGER,
  tb_ingreso_usumod INTEGER,
  tb_ingreso_xac INTEGER,
  tb_ingreso_fec DATE,
  tb_documento_id INTEGER,
  tb_ingreso_numdoc VARCHAR(50),
  tb_ingreso_det TEXT,
  tb_ingreso_imp DECIMAL(15,2),
  tb_ingreso_est INTEGER,
  tb_cuenta_id INTEGER,
  tb_subcuenta_id INTEGER,
  tb_cliente_id INTEGER,
  tb_caja_id INTEGER,
  tb_moneda_id INTEGER,
  tb_modulo_id INTEGER,
  tb_ingreso_modide INTEGER,
  tb_empresa_id INTEGER,
  tb_ingreso_fecdep DATE,
  tb_ingreso_numope VARCHAR(50),
  tb_ingreso_mondep DECIMAL(15,2),
  tb_ingreso_comi DECIMAL(15,2),
  tb_cuentadeposito_id INTEGER,
  tb_banco_id INTEGER,
  tb_mediopago_id INTEGER,
  tb_ingreso_ap INTEGER,
  tb_ingreso_mot TEXT,
  tb_ingreso_pro INTEGER,
  tb_ingreso_detex TEXT,
  tb_ventainterna_id INTEGER,
  tb_ingreso_array TEXT,
  tb_ingreso_tipcam DECIMAL(10,4),
  tb_chequedetalle_id INTEGER,
  tb_ingreso_apro INTEGER
);

-- Crear tabla FINAL con PRIMARY KEY
CREATE TABLE ipdnsac.tb_ingreso (
  tb_ingreso_id INTEGER PRIMARY KEY,
  tb_ingreso_fecreg TIMESTAMP,
  tb_ingreso_fecmod TIMESTAMP,
  tb_ingreso_usureg INTEGER,
  tb_ingreso_usumod INTEGER,
  tb_ingreso_xac INTEGER DEFAULT 1,
  tb_ingreso_fec DATE NOT NULL,
  tb_documento_id INTEGER,
  tb_ingreso_numdoc VARCHAR(50),
  tb_ingreso_det TEXT,
  tb_ingreso_imp DECIMAL(15,2) NOT NULL,
  tb_ingreso_est INTEGER DEFAULT 1,
  tb_cuenta_id INTEGER,
  tb_subcuenta_id INTEGER,
  tb_cliente_id INTEGER,
  tb_caja_id INTEGER,
  tb_moneda_id INTEGER,
  tb_modulo_id INTEGER,
  tb_ingreso_modide INTEGER,
  tb_empresa_id INTEGER,
  tb_ingreso_fecdep DATE,
  tb_ingreso_numope VARCHAR(50),
  tb_ingreso_mondep DECIMAL(15,2),
  tb_ingreso_comi DECIMAL(15,2),
  tb_cuentadeposito_id INTEGER,
  tb_banco_id INTEGER,
  tb_mediopago_id INTEGER,
  tb_ingreso_ap INTEGER,
  tb_ingreso_mot TEXT,
  tb_ingreso_pro INTEGER,
  tb_ingreso_detex TEXT,
  tb_ventainterna_id INTEGER,
  tb_ingreso_array TEXT,
  tb_ingreso_tipcam DECIMAL(10,4),
  tb_chequedetalle_id INTEGER,
  tb_ingreso_apro INTEGER
);
```

**⚠️ IMPORTANTE sobre NOT NULL:**
- En tablas RAW: **NO uses NOT NULL** (deben aceptar datos tal cual vienen de MySQL)
- En tablas FINALES: Solo marca NOT NULL campos realmente obligatorios
- Si MySQL tiene NULLs, PostgreSQL debe permitirlos también


```sql
-- Crear tablas FINALES 
CREATE TABLE ipdnsac.tb_ingreso (... estructura final ...);
CREATE TABLE ipdnsac.tb_egreso (... estructura final ...);
```

**⚠️ IMPORTANTE sobre TABLAS FINALES:**
- Al igual que las tablas 'raw_*' crear las columnas correspondientes a la tabla que vayas a usar en PostgreSQL
- Las tablas finales son las que usarás para BI (Power BI, Python, R, etc.)

---

## 🎯 Arquitectura del Sistema

### 📦 1. Extracción Automática (`extract/extract_table.js`)

#### ✨ Características:

```javascript
// ✅ Detección automática de columnas
const columns = await getTableColumns(connection, tableName);
// No necesitas declarar arrays de columnas manualmente!

// ✅ Filtrado automático por estado activo (caso particular)
const xacColumnName = `${tableName}_xac`;
if (columns.includes(xacColumnName)) {
  query += ` WHERE ${xacColumnName} = 1`; // Solo registros activos
}

// ✅ Manejo de fechas inválidas de MySQL (caso particular)
if (value === '0000-00-00' || value === '0000-00-00 00:00:00') {
  return '\\N'; // Convertir a NULL para PostgreSQL
}
```

#### 📊 Ejemplo de salida:

```
== EXTRACT tb_ingreso from MySQL to CSV ==
📋 Columnas detectadas (36): tb_ingreso_id, tb_ingreso_fecreg, tb_ingreso_fecmod...
🔍 Filtrando registros activos: tb_ingreso_xac = 1
✅ Extracted 1500 rows (solo activos)
```

#### 🔍 Columnas `_xac` (Control de Estado):

El sistema detecta automáticamente si existe una columna con el patrón `{nombre_tabla}_xac`:

| Tabla | Columna detectada | Filtro aplicado |
|-------|-------------------|-----------------|
| `tb_ingreso` | `tb_ingreso_xac` | `WHERE tb_ingreso_xac = 1` |
| `tb_egreso` | `tb_egreso_xac` | `WHERE tb_egreso_xac = 1` |
| `tb_producto` | `tb_producto_xac` | `WHERE tb_producto_xac = 1` |

**Beneficios:**
- ✅ Solo migra registros activos (no eliminados lógicamente)
- ✅ Reduce volumen de datos transferidos
- ✅ Mejora rendimiento de la migración
- ✅ Automático para cualquier tabla que tenga esta columna

---

### 📦 2. Validación de Archivos (`migration.js` → `validateCsvFile()`)

```javascript
// ✅ Verifica que el archivo existe
if (!fs.existsSync(filePath)) { throw error; }

// ✅ Verifica permisos de lectura
fs.accessSync(filePath, fs.constants.R_OK);

// ✅ Verifica que no está vacío
if (stats.size === 0) { throw error; }

// ✅ Muestra estadísticas
console.log(`✅ Validación OK: ${tableName} - ${lines.length} líneas, ${kb} KB`);
```

---

### 📦 3. Carga Rápida con Streams (`load/load_raw.js`)

#### 🚀 Usa `Client` de `pg` (no Pool):

```javascript
const { Client } = require('pg');
const client = new Client({ host, user, password, database, port });

// ⚠️ IMPORTANTE: COPY FROM requiere Client dedicado, no funciona con Pool
```

#### 📊 Flujo de carga:

```
1. Conectar a PostgreSQL
2. TRUNCATE tabla RAW (limpiar datos antiguos)
3. Crear stream COPY FROM
4. Leer archivo CSV como stream
5. Pipe: CSV → PostgreSQL (sin cargar todo en RAM)
6. Mostrar cantidad de registros cargados
7. Cerrar conexión
```

#### ⚡ Ventajas de COPY FROM:

| Método | 1 millón de registros | Uso de RAM |
|--------|----------------------|------------|
| INSERT múltiples | ~20 minutos | Alto |
| INSERT batch | ~5 minutos | Medio |
| **COPY FROM** | **~30 segundos** | **Bajo** |

---

### 📦 4. Sincronización con UPSERT (`sync/*.sql`)

```sql
-- Usa ON CONFLICT para evitar duplicados
INSERT INTO ipdnsac.tb_ingreso (...)
SELECT * FROM ipdnsac.raw_ingreso
ON CONFLICT (tb_ingreso_id) 
DO UPDATE SET
  tb_ingreso_fecmod = EXCLUDED.tb_ingreso_fecmod,
  tb_ingreso_imp = EXCLUDED.tb_ingreso_imp,
  ...;
```

**Ventajas:**
- ✅ Re-ejecutable: puedes correr la migración múltiples veces
- ✅ Sin duplicados: si el registro existe, se actualiza
- ✅ Auditable: mantiene historial de cambios

---

### 📦 5. Ejecución SQL Nativa (`migration.js` → `executeSqlFile()`)

#### ✅ Nativo con pg:
```javascript
const pgPool = getPostgresPool();
const sqlContent = fs.readFileSync(sqlFilePath, 'utf-8');
await pgPool.query(sqlContent); // ✅ Funciona en Windows/Linux/Mac
```

**Ventajas:**
- ✅ No requiere `psql` instalado
- ✅ Funciona en cualquier sistema operativo
- ✅ Mejor manejo de errores
- ✅ Muestra filas afectadas

---

## ▶️ Ejecución del ETL

### Comando único:

```bash
node migration.js
```

### 🔄 Flujo completo:

```
┌─────────────────────────────────────────────┐
│ 1. EXTRACT (MySQL → CSV)                    │
│    • Detecta columnas automáticamente       │
│    • Filtra por _xac = 1 si existe          │
│    • Convierte fechas inválidas a NULL      │
└─────────────────────────────────────────────┘
                    ↓
┌─────────────────────────────────────────────┐
│ 2. VALIDATE (Verifica archivos CSV)         │
│    • Existe el archivo?                     │
│    • Es legible?                            │
│    • Tiene contenido?                       │
└─────────────────────────────────────────────┘
                    ↓
┌─────────────────────────────────────────────┐
│ 3. LOAD (CSV → PostgreSQL RAW)              │
│    • TRUNCATE tabla RAW                     │
│    • COPY FROM con streams                  │
│    • Muestra cantidad de registros          │
└─────────────────────────────────────────────┘
                    ↓
┌─────────────────────────────────────────────┐
│ 4. SYNC (RAW → FINAL)                       │
│    • UPSERT con ON CONFLICT                 │
│    • Actualiza registros existentes         │
│    • Muestra filas afectadas                │
└─────────────────────────────────────────────┘
                    ↓
┌─────────────────────────────────────────────┐
│ 5. CLEANUP (Cierre de conexiones)           │
│    • Cerrar pool PostgreSQL                 │
│    • Liberar recursos                       │
└─────────────────────────────────────────────┘
```

### 📊 Salida de ejemplo:

```
[dotenv@17.2.3] injecting env (9) from .env

== EXTRACT tb_ingreso from MySQL to CSV ==
📋 Columnas detectadas (36): tb_ingreso_id, tb_ingreso_fecreg, tb_ingreso_fecmod...
🔍 Filtrando registros activos: tb_ingreso_xac = 1
✅ Extracted 1500 rows (solo activos)

== EXTRACT tb_egreso from MySQL to CSV ==
📋 Columnas detectadas (34): tb_egreso_id, tb_egreso_fecreg, tb_egreso_fecmod...
🔍 Filtrando registros activos: tb_egreso_xac = 1
✅ Extracted 890 rows (solo activos)

== VALIDATING CSV FILES ==
✅ Validación OK: tb_ingreso - 1500 líneas, 245.67 KB
✅ Validación OK: tb_egreso - 890 líneas, 156.23 KB

== LOAD CSV to PostgreSQL RAW (ingreso) ==
🔌 Conectado a PostgreSQL: ipdnsac.raw_ingreso
🗑️  Limpiando tabla: ipdnsac.raw_ingreso
📤 Iniciando carga desde: c:\laragon\www\ipdnsac-migra\temp\tb_ingreso.csv
✅ Carga completada: ipdnsac.raw_ingreso
   📊 Registros cargados: 1500
🔌 Conexión cerrada

== LOAD CSV to PostgreSQL RAW (egreso) ==
🔌 Conectado a PostgreSQL: ipdnsac.raw_egreso
🗑️  Limpiando tabla: ipdnsac.raw_egreso
📤 Iniciando carga desde: c:\laragon\www\ipdnsac-migra\temp\tb_egreso.csv
✅ Carga completada: ipdnsac.raw_egreso
   📊 Registros cargados: 890
🔌 Conexión cerrada

== SYNCHRONIZATION: RAW → FINAL TABLES ==
🔄 Ejecutando: SYNC ingreso (RAW → FINAL)
✅ SYNC ingreso (RAW → FINAL) - Completado exitosamente
   📊 Filas afectadas: 1500

🔄 Ejecutando: SYNC egreso (RAW → FINAL)
✅ SYNC egreso (RAW → FINAL) - Completado exitosamente
   📊 Filas afectadas: 890

✅ == MIGRATION COMPLETE ==
📊 Resumen: 2390 registros migrados
🔌 Database connections closed
```

---

## ➕ Agregar Nuevas Tablas

### 🎯 Proceso simplificado (NO necesitas declarar columnas):

#### 1️⃣ Crear tablas en PostgreSQL:

```sql
-- Tabla RAW (sin restricciones)
CREATE TABLE ipdnsac.raw_producto (
  producto_id INTEGER,
  producto_nombre VARCHAR(200),
  producto_precio DECIMAL(10,2),
  producto_stock INTEGER,
  producto_xac INTEGER,
  producto_fecreg TIMESTAMP
);

-- Tabla FINAL (con PRIMARY KEY)
CREATE TABLE ipdnsac.tb_producto (
  producto_id INTEGER PRIMARY KEY,
  producto_nombre VARCHAR(200) NOT NULL,
  producto_precio DECIMAL(10,2) NOT NULL,
  producto_stock INTEGER DEFAULT 0,
  producto_xac INTEGER DEFAULT 1,
  producto_fecreg TIMESTAMP
);
```

#### 2️⃣ Crear archivo SQL de sincronización:

```sql
-- filepath: sync/sync_producto.sql
INSERT INTO ipdnsac.tb_producto 
SELECT * FROM ipdnsac.raw_producto
ON CONFLICT (producto_id) 
DO UPDATE SET
  producto_nombre = EXCLUDED.producto_nombre,
  producto_precio = EXCLUDED.producto_precio,
  producto_stock = EXCLUDED.producto_stock,
  producto_xac = EXCLUDED.producto_xac,
  producto_fecreg = EXCLUDED.producto_fecreg;
```

#### 3️⃣ Agregar en `migration.js`:

```javascript
async function runMigration() {
  const pgPool = getPostgresPool();
  
  try {
    const ingresoPath = path.join(__dirname, 'temp', 'tb_ingreso.csv');
    const egresoPath = path.join(__dirname, 'temp', 'tb_egreso.csv');
    const productoPath = path.join(__dirname, 'temp', 'tb_producto.csv'); // 👈 NUEVO

    // EXTRACT
    const ingresoResult = await extractTable('tb_ingreso', ingresoPath);
    const egresoResult = await extractTable('tb_egreso', egresoPath);
    const productoResult = await extractTable('tb_producto', productoPath); // 👈 NUEVO

    // VALIDATE
    validateCsvFile(ingresoPath, 'tb_ingreso');
    validateCsvFile(egresoPath, 'tb_egreso');
    validateCsvFile(productoPath, 'tb_producto'); // 👈 NUEVO

    // LOAD
    await loadCsvToRaw('ipdnsac', 'raw_ingreso', ingresoResult.columns, ingresoPath);
    await loadCsvToRaw('ipdnsac', 'raw_egreso', egresoResult.columns, egresoPath);
    await loadCsvToRaw('ipdnsac', 'raw_producto', productoResult.columns, productoPath); // 👈 NUEVO

    // SYNC
    await executeSqlFile(path.join(__dirname, 'sync', 'sync_ingreso.sql'), 'SYNC ingreso');
    await executeSqlFile(path.join(__dirname, 'sync', 'sync_egreso.sql'), 'SYNC egreso');
    await executeSqlFile(path.join(__dirname, 'sync', 'sync_producto.sql'), 'SYNC producto'); // 👈 NUEVO

    console.log(`📊 Resumen: ${ingresoResult.rowCount + egresoResult.rowCount + productoResult.rowCount} registros migrados`);

  } catch (err) {
    // ... manejo de errores
  }
}
```

**✅ Eso es todo!** No necesitas declarar arrays de columnas manualmente.

---

## 🛡️ Manejo Especial de Datos

### 📅 Fechas Inválidas de MySQL

MySQL permite fechas inválidas como `0000-00-00`, pero PostgreSQL no. El sistema las convierte automáticamente:

| Valor en MySQL | Valor en PostgreSQL | Representación CSV |
|----------------|---------------------|--------------------|
| `2024-01-15` | `2024-01-15` | `2024-01-15T00:00:00.000Z` |
| `0000-00-00` | `NULL` | `\N` |
| `0000-00-00 00:00:00` | `NULL` | `\N` |
| `NULL` | `NULL` | `\N` |

### 🔄 Valores NULL

Todos los NULLs se manejan con el marcador `\N` (formato estándar de PostgreSQL COPY):

```javascript
if (value === null || value === undefined) {
  return '\\N';
}
```

### 📝 Caracteres Especiales

El sistema escapa automáticamente:
- Pipes (`|`) → reemplazados por espacio
- Saltos de línea (`\n`, `\r\n`) → reemplazados por espacio

---

## 🔁 Ejecución Periódica

Este sistema está diseñado para ejecutarse de forma repetida:

### 📅 Casos de uso:

- **Diario:** Para dashboards actualizados
- **Semanal:** Para reportes semanales
- **Mensual:** Para cierres contables
- **Bajo demanda:** Para auditorías

### ⚙️ Programación automática:

#### Windows (Task Scheduler):

```powershell
# Crear tarea programada que se ejecute diariamente a las 2 AM
schtasks /create /tn "IPDNSAC-ETL" /tr "node c:\laragon\www\ipdnsac-migra\migration.js" /sc daily /st 02:00
```

#### Linux/Mac (cron):

```bash
# Editar crontab
crontab -e

# Agregar línea (ejecutar diariamente a las 2 AM)
0 2 * * * cd /var/www/ipdnsac-migra && node migration.js >> /var/log/ipdnsac-etl.log 2>&1
```

---

## 📊 Integración con Business Intelligence

### 🎯 Conexión desde Power BI:

1. **Obtener datos** → PostgreSQL
2. **Servidor:** `localhost:5432`
3. **Base de datos:** `ipdnsac_bi`
4. **Tablas sugeridas:**
   - `ipdnsac.tb_ingreso`
   - `ipdnsac.tb_egreso`
   - ✅ **NO usar tablas RAW** (son intermedias)

### 📈 Casos de uso recomendados:

| Herramienta | Uso recomendado |
|-------------|-----------------|
| **Power BI** | Dashboards interactivos, reportes ejecutivos |
| **Python** | Análisis estadístico, ML, automatización |
| **R** | Análisis estadístico avanzado |
| **Tableau** | Visualizaciones complejas |
| **Excel** | Reportes simples con Power Query |

---

## 🛡️ Ventajas del Sistema

| Característica | Beneficio |
|----------------|-----------|
| ✅ **100% Automático** | No necesitas declarar columnas manualmente |
| ✅ **Filtrado inteligente** | Detecta y usa columnas `_xac` automáticamente |
| ✅ **Robusto** | Maneja fechas inválidas, NULLs y caracteres especiales |
| ✅ **Rápido** | COPY FROM con streams (30x más rápido que INSERTs) |
| ✅ **Portable** | Funciona en Windows/Linux/Mac sin cambios |
| ✅ **Seguro** | No depende de `psql` externo, usa cliente nativo |
| ✅ **Escalable** | Soporta desde 2 hasta 200+ tablas |
| ✅ **Auditable** | Logs detallados con estadísticas en cada paso |
| ✅ **Repetible** | UPSERT evita duplicados, puedes re-ejecutar siempre |
| ✅ **Mantenible** | Arquitectura modular, fácil de extender |

---

## 📄 Licencia y Autoría

**Desarrollado por:** Gerson Oliva Remigio  
**Organización:** IPDNSAC  
**Versión:** 1.0 (Noviembre 2025)  
**Node.js:** v24.1.0  
**Stack:** Node.js + MySQL2 + pg + pg-copy-streams + dotenv

---

## 🔗 Mejoras Futuras Sugeridas

1. ✅ **Logging avanzado** - Implementar winston o pino para logs estructurados
2. ✅ **Notificaciones** - Email/Slack cuando la migración termine (éxito o error)
3. ✅ **Métricas** - Guardar estadísticas de cada ejecución en tabla de auditoría
4. ✅ **Validación de esquemas** - Comparar estructura MySQL vs PostgreSQL automáticamente
5. ✅ **Rollback** - Sistema de respaldo antes de sincronizar
6. ✅ **Migración incremental** - Solo migrar registros modificados (CDC)
7. ✅ **Paralelización** - Extraer/cargar múltiples tablas simultáneamente
8. ✅ **Dashboard web** - Panel de control para monitorear migraciones

---

## 💡 Tips y Mejores Prácticas

### ✅ DO's (Haz esto):

- ✅ Ejecuta la migración en horarios de bajo tráfico
- ✅ Haz backup de PostgreSQL antes de ejecutar
- ✅ Monitorea el espacio en disco (los CSVs pueden ser grandes)
- ✅ Revisa los logs después de cada ejecución
- ✅ Prueba primero con pocas tablas antes de migrar todo

### ❌ DON'Ts (No hagas esto):

- ❌ No subas `.env` a Git (contiene credenciales)
- ❌ No uses `NOT NULL` en tablas RAW (deben aceptar todo)
- ❌ No conectes BI a tablas RAW (usa las finales)
- ❌ No modifiques CSVs manualmente (se regeneran automáticamente)
- ❌ No ejecutes múltiples migraciones simultáneamente

---
