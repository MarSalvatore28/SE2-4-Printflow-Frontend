import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { AlertTriangle, CheckCircle, ClipboardPen, Loader2, RotateCcw, X, XCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { MAX_INTENTOS_REPROCESO, reprocesarReporte } from '@services/Notificaciones/reproceso.service';
import {
  ErrorAprobacion,
  type AlertaLote,
  type Lote,
  type ReporteStaging,
  type ValidacionLote,
} from '@app/Notificaciones/types/notificaciones';
import { EstadoLoteBadge } from '@app/Notificaciones/components/EstadoLoteBadge';
import {
  aprobarLote,
  getAlertasLote,
  getLote,
  getReportesStagingLote,
  rechazarLote,
  validarLote,
} from '@services/Notificaciones/detalleLote.service';
import { useNotification } from '@context/NotificationContext';
import { usePermisos } from '@hooks/usePermisos';
import { useDialogoAccesible } from '@hooks/useDialogoAccesible';
import { formatNumber } from '@utils/formatUtils';
import { Boton } from '@components/ui/Boton';
import { Etiqueta } from '@components/ui/Etiqueta';

// «ERROR» del backend se muestra «Error»; lo que ya viene escrito normal se deja igual
const textoEstado = (t: string) => (t === t.toUpperCase() ? t.charAt(0) + t.slice(1).toLowerCase() : t);

interface DetalleLoteModalProps {
  loteId: number | string;
  onClose: () => void;
  // Avisa la fecha de corte del lote (AAAA-MM-DD) cuando se carga
  onFechaCorteChange?: (fecha: string) => void;
  // Se llama después de aprobar o rechazar, para que la pantalla recargue
  onLoteActualizado?: (lote: Lote | null) => void;
}

const PERIODO_REGEX = /^\d{4}-(0[1-9]|1[0-2])$/;

const fechaHora = (fecha: string | null | undefined) =>
  fecha ? new Date(fecha).toLocaleString('es-EC', { timeZone: 'America/Guayaquil', dateStyle: 'medium', timeStyle: 'short' }) : '—';

const soloFecha = (fecha: string | null | undefined) =>
  fecha ? new Date(fecha).toLocaleDateString('es-EC', { timeZone: 'America/Guayaquil', dateStyle: 'medium' }) : '—';

// La fecha de corte más reciente de los reportes del lote
const fechaCorteDe = (reportes: ReporteStaging[], lote: Lote): string | null => {
  const fechas = reportes
    .map((r) => r.consolidado_fecha_corte)
    .filter((f): f is string => Boolean(f))
    .sort((a, b) => a.localeCompare(b));
  return fechas.at(-1) ?? lote.fecha_corte;
};

const Dato = ({ etiqueta, children }: { etiqueta: string; children: ReactNode }) => (
  <div>
    <dt className="text-xs text-zinc-500">{etiqueta}</dt>
    <dd className="text-sm text-zinc-900 mt-0.5">{children}</dd>
  </div>
);

// Detalle de un lote: reportes en staging, alertas, validación, y aprobar o rechazar
export const DetalleLoteModal = ({ loteId, onClose, onFechaCorteChange, onLoteActualizado }: DetalleLoteModalProps) => {
  const { refresh } = useNotification();
  // Aprobar o rechazar: admin y operador. El auditor ve el detalle sin esas acciones.
  const { puedeAprobarLotes, etiquetaRol } = usePermisos();
  const [lote, setLote] = useState<Lote | null>(null);
  const [reportes, setReportes] = useState<ReporteStaging[]>([]);
  const [alertas, setAlertas] = useState<AlertaLote[]>([]);
  const [validacion, setValidacion] = useState<ValidacionLote | null>(null);
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState<string | null>(null);

  const [periodo, setPeriodo] = useState('');
  const [accion, setAccion] = useState<'aprobar' | 'rechazar' | null>(null);
  const [motivo, setMotivo] = useState('');
  const [procesando, setProcesando] = useState(false);
  const [erroresAprobacion, setErroresAprobacion] = useState<string[]>([]);
  const [aviso, setAviso] = useState<{ tipo: 'ok' | 'error'; texto: string } | null>(null);
  // S3-05: reporte en ERROR que se está reprocesando
  const [reprocesandoId, setReprocesandoId] = useState<number | null>(null);
  const navigate = useNavigate();
  // El resultado de aprobar, rechazar o reprocesar sale arriba del detalle: se muestra aunque
  // el usuario esté abajo, en los botones (antes el 409 quedaba fuera de la vista)
  const resultadoRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (aviso || erroresAprobacion.length > 0) {
      resultadoRef.current?.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' });
    }
  }, [aviso, erroresAprobacion]);

  // Última versión de los callbacks sin volver a cargar el lote cuando cambian
  const callbacks = useRef({ onFechaCorteChange, onLoteActualizado });
  useEffect(() => {
    callbacks.current = { onFechaCorteChange, onLoteActualizado };
  }, [onFechaCorteChange, onLoteActualizado]);

  const cargar = useCallback(async () => {
    try {
      const datos = await getLote(loteId);
      if (!datos) {
        setErrorCarga('El lote no existe.');
        return;
      }
      const enStaging = datos.estado === 'PENDIENTE' || datos.estado === 'ERROR';
      const [rep, ale, val]: [ReporteStaging[], AlertaLote[], ValidacionLote | null] = enStaging
        ? await Promise.all([getReportesStagingLote(loteId), getAlertasLote(loteId), validarLote(loteId)])
        : [[], [], null];

      setLote(datos);
      setReportes(rep);
      setAlertas(ale);
      setValidacion(val);
      setErrorCarga(null);

      const fechaCorte = fechaCorteDe(rep, datos);
      setPeriodo((actual) => actual || datos.periodo || (fechaCorte ? fechaCorte.slice(0, 7) : ''));
      if (fechaCorte) callbacks.current.onFechaCorteChange?.(fechaCorte.slice(0, 10));
      return datos;
    } catch (err) {
      setErrorCarga(err instanceof Error ? err.message : 'No se pudo cargar el lote.');
    } finally {
      setCargando(false);
    }
  }, [loteId]);

  useEffect(() => {
    void cargar();
  }, [cargar]);

  // Escape cierra (salvo mientras se aprueba o rechaza), el foco queda dentro y vuelve al cerrar
  const dialogoRef = useRef<HTMLDivElement>(null);
  const cerrarSiSePuede = useCallback(() => {
    if (!procesando) onClose();
  }, [onClose, procesando]);
  useDialogoAccesible(true, cerrarSiSePuede, dialogoRef);

  const despuesDeLaAccion = async () => {
    const actualizado = await cargar();
    refresh().catch(() => undefined);
    callbacks.current.onLoteActualizado?.(actualizado ?? null);
  };

  const confirmarAprobacion = async () => {
    if (periodo && !PERIODO_REGEX.test(periodo)) {
      setAviso({ tipo: 'error', texto: 'El período debe tener el formato AAAA-MM.' });
      return;
    }
    setProcesando(true);
    setAviso(null);
    setErroresAprobacion([]);
    try {
      // Con período en el lote, el backend usa ese; el usuario solo elige cuando el lote no lo trae
      const r = await aprobarLote(loteId, !lote?.periodo && periodo ? { periodo } : {});
      setAccion(null);
      setAviso({ tipo: 'ok', texto: `${r.message}. El lote pasó a «Procesado».` });
      await despuesDeLaAccion();
    } catch (err) {
      setAccion(null);
      if (err instanceof ErrorAprobacion) {
        setErroresAprobacion(err.errores.length ? err.errores : [err.message]);
        setAviso({ tipo: 'error', texto: err.message });
      } else {
        setAviso({ tipo: 'error', texto: err instanceof Error ? err.message : 'No se pudo aprobar el lote.' });
      }
    } finally {
      setProcesando(false);
    }
  };

  const confirmarRechazo = async () => {
    setProcesando(true);
    setAviso(null);
    setErroresAprobacion([]);
    try {
      const r = await rechazarLote(loteId, motivo.trim() ? { motivo: motivo.trim() } : {});
      setAccion(null);
      setMotivo('');
      setAviso({ tipo: 'ok', texto: `${r.message}. El lote pasó a «Descartado».` });
      await despuesDeLaAccion();
    } catch (err) {
      setAviso({ tipo: 'error', texto: err instanceof Error ? err.message : 'No se pudo rechazar el lote.' });
    } finally {
      setProcesando(false);
    }
  };

  // S3-05: vuelve a validar un reporte en ERROR y refresca la validación del lote
  const reprocesar = async (reporte: ReporteStaging) => {
    setReprocesandoId(reporte.id_staging_consolidado);
    setProcesando(true);
    setAviso(null);
    setErroresAprobacion([]);
    try {
      const { message, data } = await reprocesarReporte(reporte.id_staging_consolidado);
      const texto = data.aviso ? `${message}. ${data.aviso}` : message;
      setAviso({ tipo: data.corregido && !data.aviso ? 'ok' : 'error', texto });
    } catch (err) {
      setAviso({ tipo: 'error', texto: err instanceof Error ? err.message : 'No se pudo reprocesar el reporte.' });
    } finally {
      setProcesando(false);
      setReprocesandoId(null);
      await despuesDeLaAccion();
    }
  };

  const enStaging = lote?.estado === 'PENDIENTE' || lote?.estado === 'ERROR';

  return (
    <div
      role="presentation"
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/40 p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) cerrarSiSePuede();
      }}
    >
      <div
        ref={dialogoRef}
        tabIndex={-1}
        className="bg-white rounded-xl border border-zinc-200 shadow-flotante w-full max-w-5xl max-h-[90vh] flex flex-col focus:outline-none"
        role="dialog"
        aria-modal="true"
        aria-labelledby="titulo-detalle-lote"
        data-testid="detalle-lote"
      >
        {/* Encabezado */}
        <div className="flex items-start justify-between gap-4 px-5 py-4 border-b border-zinc-200">
          <div className="min-w-0">
            <h2 id="titulo-detalle-lote" className="text-base font-semibold text-zinc-900">Detalle del lote</h2>
            {lote && (
              <div className="flex flex-wrap items-center gap-2 mt-1">
                <span className="font-mono text-[13px] text-zinc-600">{lote.codigo_referencia}</span>
                <EstadoLoteBadge estado={lote.estado} title={lote.motivo ?? undefined} />
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={procesando}
            className="pf-boton-icono -mr-1.5"
            aria-label="Cerrar"
          >
            <X aria-hidden="true" className="h-4 w-4" />
          </button>
        </div>

        {/* Contenido */}
        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-5">
          {cargando && (
            <div className="flex items-center justify-center gap-2 py-12 text-sm text-zinc-500">
              <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" /> Cargando el lote…
            </div>
          )}

          {!cargando && errorCarga && (
            <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{errorCarga}</div>
          )}

          {!cargando && lote && (
            <>
              <dl className="grid grid-cols-2 md:grid-cols-3 gap-x-6 gap-y-4 rounded-lg border border-zinc-200 p-4">
                <Dato etiqueta="Período">{lote.periodo || '—'}</Dato>
                <Dato etiqueta="Fecha de recepción">{fechaHora(lote.fecha_carga)}</Dato>
                <Dato etiqueta="Fecha de procesamiento">{fechaHora(lote.fecha_procesamiento)}</Dato>
                <Dato etiqueta="Cliente">
                  {lote.clientes.length ? lote.clientes.map((c) => c.nombre).join(', ') : 'Sin cliente identificado'}
                </Dato>
                <Dato etiqueta="Reportes recibidos">{lote.total_registros_cargados}</Dato>
                {lote.usuario_aprobacion_nombre && (
                  <Dato etiqueta="Aprobado por">{lote.usuario_aprobacion_nombre}</Dato>
                )}
                {lote.estado === 'DESCARTADO' && lote.usuario_rechazo_nombre && (
                  <Dato etiqueta="Rechazado por">{lote.usuario_rechazo_nombre}</Dato>
                )}
              </dl>

              {lote.motivo && lote.estado !== 'PENDIENTE' && (
                <div className="flex gap-2 rounded-md border border-zinc-200 bg-zinc-50 px-4 py-3 text-sm text-zinc-700">
                  <span className="font-medium text-zinc-900">Motivo:</span> {lote.motivo}
                </div>
              )}

              <div ref={resultadoRef} className="scroll-mt-4" aria-hidden="true" />
              {aviso && (
                <output
                  className={`flex items-start gap-2 rounded-md border px-4 py-3 text-sm ${aviso.tipo === 'ok'
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    : 'bg-red-50 border-red-200 text-red-800'}`}
                  data-testid="aviso-lote"
                >
                  {aviso.tipo === 'ok'
                    ? <CheckCircle aria-hidden="true" className="h-4 w-4 mt-0.5 flex-shrink-0" />
                    : <XCircle aria-hidden="true" className="h-4 w-4 mt-0.5 flex-shrink-0" />}
                  <span>{aviso.texto}</span>
                </output>
              )}

              {erroresAprobacion.length > 0 && (
                <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3" data-testid="errores-aprobacion">
                  <p className="text-sm font-medium text-red-800 mb-2">
                    No se puede aprobar el lote por las siguientes inconsistencias:
                  </p>
                  <ul className="list-disc pl-5 text-sm text-red-800 space-y-1">
                    {erroresAprobacion.map((e, i) => <li key={i}>{e}</li>)}
                  </ul>
                </div>
              )}

              {lote.estado === 'PROCESADO' && (
                <p className="text-sm text-zinc-600">
                  El lote se aprobó el {fechaHora(lote.fecha_aprobacion)}. Sus {lote.reportes_oficiales} reporte(s)
                  ya están en los reportes oficiales.
                </p>
              )}
              {lote.estado === 'DESCARTADO' && (
                <p className="text-sm text-zinc-600">El lote se rechazó: sus reportes se eliminaron de staging.</p>
              )}

              {enStaging && (
                <section>
                  <h3 className="text-sm font-semibold text-zinc-900 mb-2">
                    Reportes en staging <span className="font-normal text-zinc-500 tabular-nums">({reportes.length})</span>
                  </h3>
                  <div className="overflow-x-auto rounded-lg border border-zinc-200">
                    <table className="pf-tabla" data-testid="tabla-reportes-lote">
                      <thead>
                        <tr>
                          <th className="text-left">Serie</th>
                          <th className="text-left">IP</th>
                          <th className="text-left">Cliente</th>
                          <th className="text-right">Impr. B/N</th>
                          <th className="text-right">Impr. color</th>
                          <th className="text-right">Impresiones</th>
                          <th className="text-right">Copias</th>
                          <th className="text-right">Total servicio</th>
                          <th className="text-left">Fecha de corte</th>
                          <th className="text-left">Estado</th>
                        </tr>
                      </thead>
                      <tbody>
                        {reportes.length === 0 && (
                          <tr className="hover:bg-transparent"><td colSpan={10} className="!h-auto py-8 text-center text-zinc-500">El lote no tiene reportes en staging.</td></tr>
                        )}
                        {reportes.map((r) => (
                          <tr key={r.id_staging_consolidado} className={r.procesar_lectura === false ? 'bg-red-50/50' : ''}>
                            <td className="font-mono text-[13px] whitespace-nowrap !text-zinc-900">
                              {r.serie_maquina || '—'}
                              {r.maquina_modelo_nombre && (
                                <span className="block text-xs text-zinc-500 font-sans">{r.maquina_modelo_nombre}</span>
                              )}
                            </td>
                            <td className="font-mono text-[13px] whitespace-nowrap">{r.ip_detectada || '—'}</td>
                            <td>{r.cliente_nombre || <span className="text-zinc-400">Sin asignar</span>}</td>
                            <td className="text-right tabular-nums">{formatNumber(r.consolidado_impresion_bn)}</td>
                            <td className="text-right tabular-nums">{formatNumber(r.consolidado_impresion_color)}</td>
                            <td className="text-right tabular-nums">{formatNumber(r.consolidado_print_total)}</td>
                            <td className="text-right tabular-nums">{formatNumber(r.consolidado_copy_total)}</td>
                            <td className="text-right tabular-nums font-medium !text-zinc-900">{formatNumber(r.totalservicio)}</td>
                            <td className="whitespace-nowrap tabular-nums">{soloFecha(r.consolidado_fecha_corte)}</td>
                            <td className="py-2">
                              {r.procesar_lectura === false ? (
                                <span className="inline-flex" title={r.mensaje_aviso ?? undefined}>
                                  <Etiqueta tono="peligro" punto>{textoEstado(r.estado_maquina || 'Error')}</Etiqueta>
                                </span>
                              ) : (
                                <Etiqueta tono="exito" punto>{textoEstado(r.estado_maquina || 'Lista')}</Etiqueta>
                              )}
                              {/* S3-05: reprocesar (admin y operador); al tercer fallo, descartar o lectura manual */}
                              {r.procesar_lectura === false && puedeAprobarLotes && (
                                (r.intentos_reproceso ?? 0) < MAX_INTENTOS_REPROCESO ? (
                                  <button
                                    type="button"
                                    onClick={() => reprocesar(r)}
                                    disabled={procesando}
                                    className="pf-boton-secundario mt-1.5 !h-7 !px-2 text-xs"
                                    title={`Intento ${(r.intentos_reproceso ?? 0) + 1} de ${MAX_INTENTOS_REPROCESO}`}
                                    data-testid="boton-reprocesar"
                                  >
                                    {reprocesandoId === r.id_staging_consolidado
                                      ? <Loader2 aria-hidden="true" className="h-3.5 w-3.5 animate-spin" />
                                      : <RotateCcw aria-hidden="true" className="h-3.5 w-3.5" />}
                                    Reprocesar {(r.intentos_reproceso ?? 0) + 1}/{MAX_INTENTOS_REPROCESO}
                                  </button>
                                ) : (
                                  <div className="mt-1.5 flex flex-wrap gap-1" data-testid="acciones-sin-intentos">
                                    <button
                                      type="button"
                                      onClick={() => { setAviso(null); setAccion('rechazar'); }}
                                      disabled={procesando}
                                      title="Rechaza el lote: sus reportes se eliminan de staging"
                                      className="pf-boton-secundario !h-7 !px-2 text-xs !text-red-700 hover:!bg-red-50"
                                    >
                                      <XCircle aria-hidden="true" className="h-3.5 w-3.5" /> Descartar
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => navigate(`/lecturas?serie=${encodeURIComponent(r.serie_maquina || '')}`)}
                                      disabled={procesando}
                                      className="pf-boton-secundario !h-7 !px-2 text-xs"
                                    >
                                      <ClipboardPen aria-hidden="true" className="h-3.5 w-3.5" /> Lectura manual
                                    </button>
                                  </div>
                                )
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              )}

              {enStaging && alertas.length > 0 && (
                <section data-testid="alertas-lote">
                  <h3 className="text-sm font-semibold text-zinc-900 mb-2">
                    Alertas <span className="font-normal text-zinc-500 tabular-nums">({alertas.length})</span>
                  </h3>
                  <ul className="divide-y divide-zinc-100 rounded-lg border border-zinc-200">
                    {alertas.map((a, i) => (
                      <li key={`${a.serie_maquina}-${i}`} className="flex gap-2.5 px-4 py-3 text-sm">
                        <AlertTriangle aria-hidden="true" className="h-4 w-4 mt-0.5 flex-shrink-0 text-red-600" />
                        <span className="text-zinc-700">
                          <span className="font-mono font-medium text-zinc-900">{a.serie_maquina || 'Sin serie'}</span>
                          {a.ip_detectada && <span className="font-mono text-zinc-500"> ({a.ip_detectada})</span>}
                          {' · '}{textoEstado(a.estado_maquina || 'Error')}
                          {a.mensaje_aviso && <span className="block text-zinc-500">{a.mensaje_aviso}</span>}
                        </span>
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              {enStaging && validacion && (
                <section data-testid="validacion-lote">
                  <h3 className="text-sm font-semibold text-zinc-900 mb-2">Validación</h3>
                  {validacion.esValido ? (
                    <div className="flex items-center gap-2 rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
                      <CheckCircle aria-hidden="true" className="h-4 w-4 flex-shrink-0" /> El lote está completo y se puede aprobar.
                    </div>
                  ) : (
                    <div className="rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
                      <p className="font-medium mb-1">La validación encontró {validacion.errores.length} problema(s):</p>
                      <ul className="list-disc pl-5 space-y-1">
                        {validacion.errores.map((e, i) => <li key={i}>{e}</li>)}
                      </ul>
                    </div>
                  )}
                </section>
              )}

              {accion === 'aprobar' && (
                <section className="rounded-lg border border-zinc-200 bg-zinc-50 p-4 space-y-3">
                  <p className="text-sm text-zinc-700">
                    Se pasarán los {reportes.length} reporte(s) del lote a los reportes oficiales y se borrarán de staging.
                  </p>
                  {/* El lote se validó con su período: no se puede aprobar en otro mes (el backend responde 409) */}
                  {lote.periodo ? (
                    <p className="text-sm text-zinc-700" data-testid="periodo-lote">
                      Período del informe: <span className="font-medium text-zinc-900 tabular-nums">{lote.periodo}</span>
                    </p>
                  ) : (
                    <label className="pf-label">
                      Período del informe<input
                        type="month"
                        value={periodo}
                        onChange={(e) => setPeriodo(e.target.value)}
                        className="pf-input mt-1.5 !w-48 font-normal"
                        data-testid="periodo-aprobacion"
                      />
                    </label>
                  )}
                  <div className="flex gap-2">
                    <Boton variante="primario" onClick={confirmarAprobacion} cargando={procesando}>
                      Confirmar aprobación
                    </Boton>
                    <Boton variante="fantasma" onClick={() => setAccion(null)} disabled={procesando}>
                      Cancelar
                    </Boton>
                  </div>
                </section>
              )}

              {accion === 'rechazar' && (
                <section className="rounded-lg border border-red-200 bg-red-50/60 p-4 space-y-3">
                  <p className="text-sm text-red-800">
                    Al rechazar el lote se eliminan sus reportes de staging. Esta acción no se puede deshacer.
                  </p>
                  <label className="pf-label">
                    Motivo del rechazo (opcional)<textarea
                      value={motivo}
                      onChange={(e) => setMotivo(e.target.value)}
                      maxLength={500}
                      rows={2}
                      className="pf-input mt-1.5 font-normal"
                      placeholder="Por ejemplo: correo de prueba, máquina equivocada…"
                    />
                  </label>
                  <div className="flex gap-2">
                    <Boton variante="peligro" onClick={confirmarRechazo} cargando={procesando}>
                      Confirmar rechazo
                    </Boton>
                    <Boton variante="fantasma" onClick={() => setAccion(null)} disabled={procesando}>
                      Cancelar
                    </Boton>
                  </div>
                </section>
              )}
            </>
          )}
        </div>

        {/* Pie con acciones */}
        <div className="flex flex-wrap items-center justify-end gap-2 px-5 py-3 border-t border-zinc-200 bg-zinc-50 rounded-b-xl">
          {enStaging && !puedeAprobarLotes && (
            <p className="mr-auto text-xs text-zinc-500">Tu rol ({etiquetaRol}) solo puede consultar el lote; aprobar o rechazar lo hace un operador o un administrador.</p>
          )}
          <Boton variante="secundario" onClick={onClose} disabled={procesando}>
            Cerrar
          </Boton>
          {enStaging && accion === null && puedeAprobarLotes && (
            <>
              <Boton
                variante="secundario"
                onClick={() => { setAviso(null); setAccion('rechazar'); }}
                disabled={procesando}
                className="!text-red-700 hover:!bg-red-50"
                icono={<XCircle aria-hidden="true" className="h-4 w-4" />}
              >
                Rechazar
              </Boton>
              <Boton
                variante="primario"
                onClick={() => { setAviso(null); setErroresAprobacion([]); setAccion('aprobar'); }}
                disabled={procesando}
                icono={<CheckCircle aria-hidden="true" className="h-4 w-4" />}
              >
                Aprobar
              </Boton>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default DetalleLoteModal;
