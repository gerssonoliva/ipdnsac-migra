BEGIN;

-- Upsert: insertar nuevos, actualizar existentes basados en tb_ingreso_id
INSERT INTO ipdnsac.tb_ingreso (
  tb_ingreso_id, tb_ingreso_fecreg, tb_ingreso_fecmod, tb_ingreso_usureg, tb_ingreso_usumod,
  tb_ingreso_xac, tb_ingreso_fec, tb_documento_id, tb_ingreso_numdoc, tb_ingreso_det,
  tb_ingreso_imp, tb_ingreso_est, tb_cuenta_id, tb_subcuenta_id, tb_cliente_id,
  tb_caja_id, tb_moneda_id, tb_modulo_id, tb_ingreso_modide, tb_empresa_id,
  tb_ingreso_fecdep, tb_ingreso_numope, tb_ingreso_mondep, tb_ingreso_comi, tb_cuentadeposito_id,
  tb_banco_id, tb_mediopago_id, tb_ingreso_ap, tb_ingreso_mot, tb_ingreso_pro,
  tb_ingreso_detex, tb_ventainterna_id, tb_ingreso_array, tb_ingreso_tipcam, tb_chequedetalle_id,
  tb_ingreso_apro
)
SELECT
  tb_ingreso_id, tb_ingreso_fecreg, tb_ingreso_fecmod, tb_ingreso_usureg, tb_ingreso_usumod,
  tb_ingreso_xac, tb_ingreso_fec, tb_documento_id, tb_ingreso_numdoc, tb_ingreso_det,
  tb_ingreso_imp, tb_ingreso_est, tb_cuenta_id, tb_subcuenta_id, tb_cliente_id,
  tb_caja_id, tb_moneda_id, tb_modulo_id, tb_ingreso_modide, tb_empresa_id,
  tb_ingreso_fecdep, tb_ingreso_numope, tb_ingreso_mondep, tb_ingreso_comi, tb_cuentadeposito_id,
  tb_banco_id, tb_mediopago_id, tb_ingreso_ap, tb_ingreso_mot, tb_ingreso_pro,
  tb_ingreso_detex, tb_ventainterna_id, tb_ingreso_array, tb_ingreso_tipcam, tb_chequedetalle_id,
  tb_ingreso_apro
FROM ipdnsac.raw_ingreso
ON CONFLICT (tb_ingreso_id) DO UPDATE
SET
  tb_ingreso_fecreg = EXCLUDED.tb_ingreso_fecreg,
  tb_ingreso_fecmod = EXCLUDED.tb_ingreso_fecmod,
  tb_ingreso_usureg = EXCLUDED.tb_ingreso_usureg,
  tb_ingreso_usumod = EXCLUDED.tb_ingreso_usumod,
  tb_ingreso_xac = EXCLUDED.tb_ingreso_xac,
  tb_ingreso_fec = EXCLUDED.tb_ingreso_fec,
  tb_documento_id = EXCLUDED.tb_documento_id,
  tb_ingreso_numdoc = EXCLUDED.tb_ingreso_numdoc,
  tb_ingreso_det = EXCLUDED.tb_ingreso_det,
  tb_ingreso_imp = EXCLUDED.tb_ingreso_imp,
  tb_ingreso_est = EXCLUDED.tb_ingreso_est,
  tb_cuenta_id = EXCLUDED.tb_cuenta_id,
  tb_subcuenta_id = EXCLUDED.tb_subcuenta_id,
  tb_cliente_id = EXCLUDED.tb_cliente_id,
  tb_caja_id = EXCLUDED.tb_caja_id,
  tb_moneda_id = EXCLUDED.tb_moneda_id,
  tb_modulo_id = EXCLUDED.tb_modulo_id,
  tb_ingreso_modide = EXCLUDED.tb_ingreso_modide,
  tb_empresa_id = EXCLUDED.tb_empresa_id,
  tb_ingreso_fecdep = EXCLUDED.tb_ingreso_fecdep,
  tb_ingreso_numope = EXCLUDED.tb_ingreso_numope,
  tb_ingreso_mondep = EXCLUDED.tb_ingreso_mondep,
  tb_ingreso_comi = EXCLUDED.tb_ingreso_comi,
  tb_cuentadeposito_id = EXCLUDED.tb_cuentadeposito_id,
  tb_banco_id = EXCLUDED.tb_banco_id,
  tb_mediopago_id = EXCLUDED.tb_mediopago_id,
  tb_ingreso_ap = EXCLUDED.tb_ingreso_ap,
  tb_ingreso_mot = EXCLUDED.tb_ingreso_mot,
  tb_ingreso_pro = EXCLUDED.tb_ingreso_pro,
  tb_ingreso_detex = EXCLUDED.tb_ingreso_detex,
  tb_ventainterna_id = EXCLUDED.tb_ventainterna_id,
  tb_ingreso_array = EXCLUDED.tb_ingreso_array,
  tb_ingreso_tipcam = EXCLUDED.tb_ingreso_tipcam,
  tb_chequedetalle_id = EXCLUDED.tb_chequedetalle_id,
  tb_ingreso_apro = EXCLUDED.tb_ingreso_apro;

-- reajustar sequence si usas SERIAL en la tabla final
SELECT setval(pg_get_serial_sequence('ipdnsac.tb_ingreso','tb_ingreso_id'),
              COALESCE((SELECT MAX(tb_ingreso_id) FROM ipdnsac.tb_ingreso),0));

COMMIT;
