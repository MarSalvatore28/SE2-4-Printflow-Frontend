import React from 'react';
import { formatNumber, formatMoney } from '@utils/formatUtils';
import { aMonto, hayFacturacion } from '@utils/facturacionUtils';
import type { ResumenConsolidado } from '@models/Reporte/reporte.types';
import { Indicador } from '@components/ui/Indicador';

interface ResumenConsolidadoProps {
    periodoLabel: string;
    resumen: ResumenConsolidado;
    generadoEn: Date;
}

const formatoGeneracion = new Intl.DateTimeFormat('es-EC', { timeZone: 'America/Guayaquil',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
});

// Totales del período tal como los devuelve el consolidado del backend.
export const ResumenConsolidadoCard: React.FC<ResumenConsolidadoProps> = ({
    periodoLabel,
    resumen,
    generadoEn
}) => {
    const importePendiente = !hayFacturacion(resumen);
    const tarjetas = [
        { titulo: 'Páginas B/N', valor: formatNumber(resumen.total_bn) },
        { titulo: 'Páginas color', valor: formatNumber(resumen.total_color) },
        { titulo: 'Total de páginas', valor: formatNumber(resumen.total_impresiones) },
        { titulo: 'Importe del período', valor: importePendiente ? 'Pendiente' : `$ ${formatMoney(aMonto(resumen.monto_total_general))}`, tono: importePendiente ? 'atencion' as const : 'normal' as const },
        { titulo: 'Máquinas', valor: String(resumen.total_maquinas || 0) }
    ];

    return (
        <section data-testid="resumen-periodo" className="mb-6">
            <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1 mb-3">
                <h2 className="text-sm font-semibold text-zinc-900">
                    Totales del período · {periodoLabel}
                </h2>
                <p className="text-xs text-zinc-500 tabular-nums">
                    Generado el {formatoGeneracion.format(generadoEn)}
                </p>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3">
                {tarjetas.map(t => (
                    <Indicador key={t.titulo} etiqueta={t.titulo} valor={t.valor} tono={t.tono} />
                ))}
            </div>
        </section>
    );
};
