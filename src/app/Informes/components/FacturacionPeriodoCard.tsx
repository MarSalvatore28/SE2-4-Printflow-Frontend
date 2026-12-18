import React from 'react';
import { formatNumber, formatMoney } from '@utils/formatUtils';
import { aMonto, MENSAJE_IMPORTE_PENDIENTE, nombreContrato, NOTA_FACTURACION_FILTRADA } from '@utils/facturacionUtils';
import type { FacturacionContrato, FacturacionTramo } from '@models/Reporte/reporte.types';
import { Etiqueta } from '@components/ui/Etiqueta';

interface FacturacionPeriodoCardProps {
    /** `resumen.facturacion` del consolidado: un elemento por contrato. */
    facturacion?: FacturacionContrato[];
    /** `resumen.monto_total_general`: suma de los totales de los contratos. */
    montoTotalGeneral: number | string;
}

const dinero = (valor: string | number | undefined) => `$ ${formatMoney(aMonto(valor))}`;

const FilaTramo: React.FC<{ tipo: string; tramo: FacturacionTramo }> = ({ tipo, tramo }) => (
    <tr>
        <td className="!text-zinc-900">{tipo}</td>
        <td className="text-right tabular-nums">{formatNumber(tramo.consumo)}</td>
        <td className="text-right tabular-nums">{formatNumber(tramo.incluidas)}</td>
        <td className="text-right tabular-nums">{formatNumber(tramo.excedente)}</td>
        <td className="text-right tabular-nums">{dinero(tramo.cuota_fija)}</td>
        <td className="text-right tabular-nums">{dinero(tramo.monto_excedente)}</td>
    </tr>
);

// Importe del período tal como lo calcula el backend: cuota fija + excedente por contrato, más la renta.
export const FacturacionPeriodoCard: React.FC<FacturacionPeriodoCardProps> = ({ facturacion, montoTotalGeneral }) => {
    const contratos = facturacion ?? [];

    if (contratos.length === 0) {
        return (
            <div data-testid="facturacion-pendiente" className="pf-tarjeta mb-6 px-5 py-4">
                <h2 className="text-sm font-semibold text-zinc-900">Facturación del período</h2>
                <p className="mt-1 text-sm text-zinc-500">{MENSAJE_IMPORTE_PENDIENTE}.</p>
            </div>
        );
    }

    return (
        <div data-testid="facturacion-periodo" className="pf-tarjeta mb-6 overflow-hidden">
            <div className="border-b border-zinc-200 px-5 py-4">
                <h2 className="text-sm font-semibold text-zinc-900">Facturación del período</h2>
                <p className="mt-0.5 text-xs text-zinc-500">Cuota fija de las páginas incluidas más el excedente, por contrato.</p>
            </div>

            {contratos.map((c) => (
                <div key={c.contrato_id} data-testid={`facturacion-contrato-${c.contrato_id}`} className="border-b border-zinc-200 last:border-b-0">
                    <div className="flex flex-wrap items-center justify-between gap-2 px-5 pt-4 pb-3">
                        <p className="text-sm font-medium text-zinc-900">{nombreContrato(c)}</p>
                        <Etiqueta className="!whitespace-normal">
                            {c.modo === 'TODO_COLOR' ? 'Todo como color: las páginas B/N cuentan como color' : 'B/N y color por separado'}
                        </Etiqueta>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="pf-tabla">
                            <thead>
                                <tr>
                                    <th className="text-left">Páginas</th>
                                    <th className="text-right">Consumo</th>
                                    <th className="text-right">Incluidas</th>
                                    <th className="text-right">Excedente</th>
                                    <th className="text-right">Cuota fija</th>
                                    <th className="text-right">Monto del excedente</th>
                                </tr>
                            </thead>
                            <tbody>
                                <FilaTramo tipo="B/N" tramo={c.bn} />
                                <FilaTramo tipo="Color" tramo={c.color} />
                            </tbody>
                            <tfoot className="border-t border-zinc-200 bg-zinc-50">
                                <tr>
                                    <td colSpan={5} className="h-10 px-4 text-right text-zinc-500">Renta de equipos</td>
                                    <td className="h-10 px-4 text-right tabular-nums text-zinc-700">{dinero(c.renta)}</td>
                                </tr>
                                <tr className="border-t border-zinc-200 font-medium text-zinc-900">
                                    <td colSpan={5} className="h-11 px-4 text-right">Total del contrato</td>
                                    <td data-testid="facturacion-total-contrato" className="h-11 px-4 text-right tabular-nums">{dinero(c.total)}</td>
                                </tr>
                            </tfoot>
                        </table>
                    </div>
                </div>
            ))}

            {contratos.length > 1 && (
                <div className="flex justify-end gap-6 border-t border-zinc-200 bg-zinc-50 px-5 py-3 font-medium text-zinc-900">
                    <span>Total del período</span>
                    <span data-testid="facturacion-total-periodo" className="tabular-nums">{dinero(montoTotalGeneral)}</span>
                </div>
            )}

            {contratos.some((c) => c.filtrado) && (
                <p data-testid="facturacion-filtrada" className="border-t border-zinc-200 px-5 py-2.5 text-xs text-zinc-500">
                    {NOTA_FACTURACION_FILTRADA}.
                </p>
            )}
        </div>
    );
};
