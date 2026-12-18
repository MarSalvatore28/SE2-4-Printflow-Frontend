import React, { useRef, useState } from 'react';
import { formatNumber, formatMoney, formatFechaISO } from '@utils/formatUtils';
import { importeReferencial, NOTA_IMPORTE_REFERENCIAL } from '@utils/facturacionUtils';
import type { MaquinaConsolidada, CambioMaquina } from '@models/Reporte/reporte.types';
import { ArrowLeftRight, FileText, X } from 'lucide-react';
import { useDialogoAccesible } from '@hooks/useDialogoAccesible';
import { Boton } from '@components/ui/Boton';
import { Etiqueta } from '@components/ui/Etiqueta';
import { EstadoVacio } from '@components/ui/EstadoVacio';

// Rótulo pequeño sobre un dato (en el detalle del cambio de máquina)
const Rotulo = ({ children }: { children: React.ReactNode }) => (
    <p className="text-xs text-zinc-500">{children}</p>
);

// Fila «rótulo … valor» de los contadores
const FilaContador = ({ etiqueta, valor, destacado = false }: { etiqueta: string; valor: React.ReactNode; destacado?: boolean }) => (
    <div className={`flex items-center justify-between gap-4 text-sm ${destacado ? 'border-t border-zinc-200 pt-2 font-semibold text-zinc-900' : 'text-zinc-600'}`}>
        <span>{etiqueta}</span>
        <span className="tabular-nums text-zinc-900">{valor}</span>
    </div>
);

// Tarjeta de una de las dos máquinas del cambio (la que sale o la que entra)
const TarjetaMaquina = ({ titulo, tono, serie, modelo, fechas, dias, contadores, inicialEtiqueta }: {
    titulo: string;
    tono: 'peligro' | 'exito';
    serie?: string;
    modelo?: string;
    fechas: { etiqueta: string; valor: string }[];
    dias: number;
    contadores: CambioMaquina['maquina_saliente']['contadores'];
    inicialEtiqueta: string;
}) => (
    <div className="pf-tarjeta overflow-hidden">
        <div className="flex items-center justify-between gap-2 border-b border-zinc-200 px-4 py-3">
            <h3 className="text-sm font-semibold text-zinc-900">{titulo}</h3>
            <Etiqueta tono={tono} punto>{tono === 'peligro' ? 'Retirada' : 'Reemplazo'}</Etiqueta>
        </div>
        <div className="space-y-4 p-4">
            <div className="grid grid-cols-2 gap-3">
                <div><Rotulo>Serie</Rotulo><p className="text-sm font-medium text-zinc-900 tabular-nums">{serie || '—'}</p></div>
                <div><Rotulo>Modelo</Rotulo><p className="text-sm text-zinc-700">{modelo || '—'}</p></div>
                {fechas.map((f) => (
                    <div key={f.etiqueta}><Rotulo>{f.etiqueta}</Rotulo><p className="text-sm text-zinc-900 tabular-nums">{f.valor}</p></div>
                ))}
            </div>
            <div className="rounded-md bg-zinc-50 px-3 py-2">
                <Rotulo>Días operativos</Rotulo>
                <p className="text-lg font-semibold text-zinc-900 tabular-nums">{dias} días</p>
            </div>
            <div className="space-y-1.5">
                <p className="text-xs font-medium text-zinc-500">Contadores</p>
                <FilaContador etiqueta={inicialEtiqueta} valor={formatNumber(contadores.anterior.global)} />
                <FilaContador etiqueta="Final" valor={formatNumber(contadores.actual.global)} />
                <FilaContador etiqueta="Consumo parcial" valor={formatNumber(contadores.consumo.global)} destacado />
            </div>
            <div className="grid grid-cols-2 gap-3 border-t border-zinc-100 pt-3">
                <div><Rotulo>Desglose B/N</Rotulo><p className="text-sm font-medium text-zinc-900 tabular-nums">{formatNumber(contadores.consumo.total_bn)}</p></div>
                <div><Rotulo>Desglose color</Rotulo><p className="text-sm font-medium text-zinc-900 tabular-nums">{formatNumber(contadores.consumo.total_color)}</p></div>
            </div>
        </div>
    </div>
);

interface TablaDetalleConsolidadoProps {
    data: MaquinaConsolidada[];
}

export const TablaDetalleConsolidado: React.FC<TablaDetalleConsolidadoProps> = ({ data }) => {
    const [modalCambio, setModalCambio] = useState<CambioMaquina | null>(null);

    const maquinas = data;

    // Contadores y consumo de la fila: en un reemplazo, el contador inicial es el de la entrante
    // y el consumo ya suma el tramo de la saliente (hasta el daño) y el de la entrante.
    const contadoresDe = (maquina: MaquinaConsolidada) => {
        if (maquina.cambio) {
            return {
                anterior: maquina.cambio.maquina_entrante.contadores.anterior.global || 0,
                actual: (maquina.actual.total_contador_bn || 0) + (maquina.actual.total_contador_color || 0),
            };
        }
        // Se suman los contadores para evitar el 0 que manda el backend en total_servicio de no acumulativos
        return {
            anterior: ((maquina.anterior.total_contador_bn || 0) + (maquina.anterior.total_contador_color || 0)) || maquina.anterior.total_servicio || 0,
            actual: ((maquina.actual.total_contador_bn || 0) + (maquina.actual.total_contador_color || 0)) || maquina.actual.total_servicio || 0,
        };
    };

    const totalesGenerales = maquinas.reduce((acc, maquina) => {
        const { anterior, actual } = contadoresDe(maquina);
        return {
            anterior: acc.anterior + anterior,
            actual: acc.actual + actual,
            consumo: acc.consumo + (maquina.consumo.total_bn || 0) + (maquina.consumo.total_color || 0),
        };
    }, { anterior: 0, actual: 0, consumo: 0 });
    const totalesPorMaquina = maquinas.reduce((acc, maquina) => ({
        bn: acc.bn + (maquina.consumo.total_bn || 0),
        color: acc.color + (maquina.consumo.total_color || 0),
        importe: acc.importe + importeReferencial(maquina),
    }), { bn: 0, color: 0, importe: 0 });

    const abrirModalCambio = (cambio: CambioMaquina) => { setModalCambio(cambio); };
    const cerrarModal = () => setModalCambio(null);

    // Escape cierra el detalle del cambio, el foco queda dentro y vuelve al cerrar
    const dialogoCambioRef = useRef<HTMLDivElement>(null);
    useDialogoAccesible(modalCambio !== null, cerrarModal, dialogoCambioRef);

    return (
        <div className="space-y-6 mt-6">
            <div className="pf-tarjeta overflow-hidden">
                <div className="flex items-center justify-between gap-4 border-b border-zinc-200 px-5 py-4">
                    <h3 className="text-sm font-semibold text-zinc-900">Listado de impresoras</h3>
                    <span className="text-xs text-zinc-500 tabular-nums">{maquinas.length} dispositivos</span>
                </div>

                <div className="overflow-x-auto">
                    <table data-testid="tabla-consolidado" className="pf-tabla min-w-full">
                        <thead>
                            <tr>
                                <th>Impresora</th>
                                <th>IP</th>
                                <th>Área</th>
                                <th>Serie</th>
                                <th className="text-right">Contador inicial</th>
                                <th className="text-right">Contador final</th>
                                <th className="text-right">Páginas B/N</th>
                                <th className="text-right">Páginas color</th>
                                <th className="text-right">Consumo del mes</th>
                                <th className="text-right" title={NOTA_IMPORTE_REFERENCIAL}>Importe referencial*</th>
                                <th>Estado</th>
                            </tr>
                        </thead>
                        <tbody>
                            {maquinas.map((maquina, idx) => {
                                const { anterior: filaAnt, actual: filaAct } = contadoresDe(maquina);
                                // En un reemplazo: saliente hasta el daño + entrante desde su instalación
                                const filaConsumo = (maquina.consumo.total_bn || 0) + (maquina.consumo.total_color || 0);
                                return (
                                    <tr key={maquina.info.maquina_id || idx}>
                                        <td className="whitespace-nowrap">
                                            <span className="font-medium text-zinc-900">{maquina.info.modelo || maquina.info.serie || '—'}</span>
                                            <span className="ml-2 inline-flex gap-1 align-middle">
                                                {maquina.info.es_acumulativo === true && <Etiqueta>Acumulativo</Etiqueta>}
                                                {maquina.info.es_acumulativo === false && <Etiqueta>No acumulativo</Etiqueta>}
                                                {maquina.info.es_color ? <Etiqueta tono="info">BN/C</Etiqueta> : <Etiqueta>BN</Etiqueta>}
                                            </span>
                                        </td>
                                        <td className="text-zinc-500 tabular-nums">{maquina.info.ip || '—'}</td>
                                        <td>{maquina.info.area || '—'}</td>
                                        <td className="text-zinc-500 tabular-nums">{maquina.info.serie || '—'}</td>
                                        <td className="text-right tabular-nums">{formatNumber(filaAnt)}</td>
                                        <td className="text-right tabular-nums">{formatNumber(filaAct)}</td>
                                        <td className="text-right tabular-nums">{formatNumber(maquina.consumo.total_bn)}</td>
                                        <td className="text-right tabular-nums">{formatNumber(maquina.consumo.total_color)}</td>
                                        <td className="text-right font-medium text-zinc-900 tabular-nums">{formatNumber(filaConsumo)}</td>
                                        <td className="text-right tabular-nums">$ {formatMoney(importeReferencial(maquina))}</td>
                                        <td>
                                            {maquina.cambio ? (
                                                <button
                                                    type="button"
                                                    onClick={() => abrirModalCambio(maquina.cambio!)}
                                                    className="inline-flex items-center gap-1.5 rounded-md bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-800 ring-1 ring-inset ring-amber-200 transition-colors hover:bg-amber-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-granate-700/30"
                                                >
                                                    <ArrowLeftRight aria-hidden="true" className="h-3.5 w-3.5" />
                                                    Cambio
                                                </button>
                                            ) : (
                                                <Etiqueta tono="exito" punto>Sin cambios</Etiqueta>
                                            )}
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                        <tfoot className="border-t border-zinc-200 bg-zinc-50">
                            <tr className="font-semibold text-zinc-900">
                                <td colSpan={4} className="h-11 px-4 text-right text-sm">Totales generales</td>
                                <td className="h-11 px-4 text-right tabular-nums">{formatNumber(totalesGenerales.anterior)}</td>
                                <td className="h-11 px-4 text-right tabular-nums">{formatNumber(totalesGenerales.actual)}</td>
                                <td className="h-11 px-4 text-right tabular-nums">{formatNumber(totalesPorMaquina.bn)}</td>
                                <td className="h-11 px-4 text-right tabular-nums">{formatNumber(totalesPorMaquina.color)}</td>
                                <td className="h-11 px-4 text-right tabular-nums">{formatNumber(totalesGenerales.consumo)}</td>
                                <td className="h-11 px-4 text-right tabular-nums">$ {formatMoney(totalesPorMaquina.importe)}</td>
                                <td></td>
                            </tr>
                        </tfoot>
                    </table>
                </div>
                <p data-testid="nota-importe-referencial" className="border-t border-zinc-200 px-5 py-2.5 text-xs text-zinc-500">* {NOTA_IMPORTE_REFERENCIAL}</p>
            </div>

            {modalCambio && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/40 p-4"
                    onClick={(e) => { if (e.target === e.currentTarget) cerrarModal(); }}
                    role="presentation"
                >
                    <div
                        ref={dialogoCambioRef}
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="titulo-cambio-maquina"
                        tabIndex={-1}
                        className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-flotante focus:outline-none"
                    >
                        <div className="flex items-center justify-between gap-4 border-b border-zinc-200 px-6 py-4">
                            <h2 id="titulo-cambio-maquina" className="text-base font-semibold text-zinc-900">Detalle del cambio de máquina</h2>
                            <button type="button" onClick={cerrarModal} aria-label="Cerrar" className="pf-boton-icono -mr-2">
                                <X aria-hidden="true" className="h-4 w-4" />
                            </button>
                        </div>
                        <div className="overflow-y-auto custom-scrollbar">
                            <div className="border-b border-zinc-200 px-6 py-4">
                                <dl className="grid grid-cols-2 gap-4 md:grid-cols-4">
                                    <div><dt className="text-xs text-zinc-500">Tipo</dt><dd className="text-sm font-medium text-zinc-900">{modalCambio.tipo}</dd></div>
                                    <div><dt className="text-xs text-zinc-500">Área</dt><dd className="text-sm font-medium text-zinc-900">{modalCambio.area}</dd></div>
                                    <div><dt className="text-xs text-zinc-500">Periodo</dt><dd className="text-sm font-medium text-zinc-900">{modalCambio.periodo}</dd></div>
                                    <div><dt className="text-xs text-zinc-500">Total consolidado</dt><dd className="text-lg font-semibold text-zinc-900 tabular-nums">{formatNumber(modalCambio.totales.consumo_total)}</dd></div>
                                </dl>
                                {modalCambio.razon && (
                                    <div className="mt-4 rounded-md border border-amber-200 bg-amber-50 px-3 py-2.5">
                                        <p className="mb-0.5 text-xs font-medium text-amber-800">Razón del cambio</p>
                                        <p className="text-sm text-amber-900">{modalCambio.razon}</p>
                                    </div>
                                )}
                            </div>
                            <div className="grid gap-4 p-6 md:grid-cols-2">
                                <TarjetaMaquina
                                    titulo="Máquina saliente"
                                    tono="peligro"
                                    serie={modalCambio.maquina_saliente.serie}
                                    modelo={modalCambio.maquina_saliente.modelo}
                                    fechas={[
                                        { etiqueta: 'Desde (último corte)', valor: formatFechaISO(modalCambio.maquina_saliente.fecha_inicio_operacion) },
                                        { etiqueta: 'Retirada', valor: formatFechaISO(modalCambio.maquina_saliente.fecha_retiro) },
                                    ]}
                                    dias={modalCambio.totales.dias_saliente}
                                    contadores={modalCambio.maquina_saliente.contadores}
                                    inicialEtiqueta="Anterior"
                                />
                                <TarjetaMaquina
                                    titulo="Máquina entrante"
                                    tono="exito"
                                    serie={modalCambio.maquina_entrante.serie}
                                    modelo={modalCambio.maquina_entrante.modelo}
                                    fechas={[
                                        { etiqueta: 'Instalada', valor: formatFechaISO(modalCambio.maquina_entrante.fecha_instalacion) },
                                        { etiqueta: 'Fecha de corte', valor: formatFechaISO(modalCambio.maquina_entrante.fecha_fin_operacion) },
                                    ]}
                                    dias={modalCambio.totales.dias_entrante}
                                    contadores={modalCambio.maquina_entrante.contadores}
                                    inicialEtiqueta="Inicial"
                                />
                            </div>
                        </div>
                        <div className="flex justify-end border-t border-zinc-200 bg-zinc-50/60 px-6 py-4">
                            <Boton onClick={cerrarModal}>Cerrar</Boton>
                        </div>
                    </div>
                </div>
            )}

            {data.length === 0 && (
                <div className="pf-tarjeta">
                    <EstadoVacio icono={FileText} titulo="No hay datos disponibles para este periodo" />
                </div>
            )}
        </div>
    );
};
