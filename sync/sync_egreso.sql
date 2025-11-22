BEGIN;

INSERT INTO ipdnsac.tb_egreso (
  tb_egreso_id, tb_egreso_fecreg, tb_egreso_fecmod, tb_egreso_usureg, tb_egreso_usumod,
  tb_egreso_xac, tb_egreso_fec, tb_documento_id, tb_egreso_numdoc, tb_egreso_det,
  tb_egreso_imp, tb_egreso_tipcam, tb_egreso_est, tb_cuenta_id, tb_subcuenta_id,
  tb_proveedor_id, tb_cliente_id, tb_usuario_id, tb_caja_id, tb_moneda_id,
  tb_modulo_id, tb_egreso_modide, tb_empresa_id, tb_egreso_ap, tb_egreso_mot,
  tb_egreso_detalleplanilla, tb_egreso_fecdep, tb_egreso_numope, tb_egreso_mondep, tb_egreso_comi,
  tb_cuentadeposito_id, tb_banco_id, tb_mediopago_id, tb_egreso_apro
)
SELECT
  tb_egreso_id, tb_egreso_fecreg, tb_egreso_fecmod, tb_egreso_usureg, tb_egreso_usumod,
  tb_egreso_xac, tb_egreso_fec, tb_documento_id, tb_egreso_numdoc, tb_egreso_det,
  tb_egreso_imp, tb_egreso_tipcam, tb_egreso_est, tb_cuenta_id, tb_subcuenta_id,
  tb_proveedor_id, tb_cliente_id, tb_usuario_id, tb_caja_id, tb_moneda_id,
  tb_modulo_id, tb_egreso_modide, tb_empresa_id, tb_egreso_ap, tb_egreso_mot,
  tb_egreso_detalleplanilla, tb_egreso_fecdep, tb_egreso_numope, tb_egreso_mondep, tb_egreso_comi,
  tb_cuentadeposito_id, tb_banco_id, tb_mediopago_id, tb_egreso_apro
FROM ipdnsac.raw_egreso
ON CONFLICT (tb_egreso_id) DO UPDATE
SET
  tb_egreso_fecreg = EXCLUDED.tb_egreso_fecreg,
  tb_egreso_fecmod = EXCLUDED.tb_egreso_fecmod,
  tb_egreso_usureg = EXCLUDED.tb_egreso_usureg,
  tb_egreso_usumod = EXCLUDED.tb_egreso_usumod,
  tb_egreso_xac = EXCLUDED.tb_egreso_xac,
  tb_egreso_fec = EXCLUDED.tb_egreso_fec,
  tb_documento_id = EXCLUDED.tb_documento_id,
  tb_egreso_numdoc = EXCLUDED.tb_egreso_numdoc,
  tb_egreso_det = EXCLUDED.tb_egreso_det,
  tb_egreso_imp = EXCLUDED.tb_egreso_imp,
  tb_egreso_tipcam = EXCLUDED.tb_egreso_tipcam,
  tb_egreso_est = EXCLUDED.tb_egreso_est,
  tb_cuenta_id = EXCLUDED.tb_cuenta_id,
  tb_subcuenta_id = EXCLUDED.tb_subcuenta_id,
  tb_proveedor_id = EXCLUDED.tb_proveedor_id,
  tb_cliente_id = EXCLUDED.tb_cliente_id,
  tb_usuario_id = EXCLUDED.tb_usuario_id,
  tb_caja_id = EXCLUDED.tb_caja_id,
  tb_moneda_id = EXCLUDED.tb_moneda_id,
  tb_modulo_id = EXCLUDED.tb_modulo_id,
  tb_egreso_modide = EXCLUDED.tb_egreso_modide,
  tb_empresa_id = EXCLUDED.tb_empresa_id,
  tb_egreso_ap = EXCLUDED.tb_egreso_ap,
  tb_egreso_mot = EXCLUDED.tb_egreso_mot,
  tb_egreso_detalleplanilla = EXCLUDED.tb_egreso_detalleplanilla,
  tb_egreso_fecdep = EXCLUDED.tb_egreso_fecdep,
  tb_egreso_numope = EXCLUDED.tb_egreso_numope,
  tb_egreso_mondep = EXCLUDED.tb_egreso_mondep,
  tb_egreso_comi = EXCLUDED.tb_egreso_comi,
  tb_cuentadeposito_id = EXCLUDED.tb_cuentadeposito_id,
  tb_banco_id = EXCLUDED.tb_banco_id,
  tb_mediopago_id = EXCLUDED.tb_mediopago_id,
  tb_egreso_apro = EXCLUDED.tb_egreso_apro;

SELECT setval(pg_get_serial_sequence('ipdnsac.tb_egreso','tb_egreso_id'),
              COALESCE((SELECT MAX(tb_egreso_id) FROM ipdnsac.tb_egreso),0));

COMMIT;
