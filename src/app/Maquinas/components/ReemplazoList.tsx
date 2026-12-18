import type { FC } from 'react';
import { ArrowRight, Undo2 } from 'lucide-react';
import DataTable from '@components/Shared/DataTable';
import { Etiqueta } from '@components/ui/Etiqueta';
import type { Reemplazo } from '@models/Maquina/reemplazo.types';
import { formatNumber, formatFechaISO } from '@utils/formatUtils';

interface ReemplazoListProps {
    reemplazos: Reemplazo[];
    /** Solo para el administrador: sin esta función no se muestra «Anular» */
    onAnular?: (reemplazo: Reemplazo) => void;
    /** Reemplazo que se está anulando (su botón queda deshabilitado) */
    anulandoId?: number | null;
}

const contadores = (bn: number | null, color: number | null) => (
    <span className="text-xs text-zinc-500 whitespace-nowrap">
        B/N <span className="tabular-nums text-zinc-700">{formatNumber(bn)}</span> · color <span className="tabular-nums text-zinc-700">{formatNumber(color)}</span>
    </span>
);

const columns = [
    {
        key: 'periodo',
        label: 'Período',
        render: (r: Reemplazo) => <span className="font-medium tabular-nums text-zinc-900 whitespace-nowrap">{r.periodo_afectado}</span>
    },
    {
        key: 'ubicacion',
        label: 'Cliente · Área',
        render: (r: Reemplazo) => (
            <div className="flex flex-col py-1.5">
                <span className="font-medium text-zinc-900">{r.cliente_nombre}</span>
                <span className="text-xs text-zinc-500">{r.area_nombre}</span>
            </div>
        )
    },
    {
        key: 'maquinas',
        label: 'Sale → Entra',
        render: (r: Reemplazo) => (
            <div className="flex items-start gap-3 py-1.5">
                <div className="flex flex-col">
                    <span className="font-mono text-[13px] font-medium tabular-nums text-zinc-500 line-through decoration-zinc-300">{r.saliente_serie}</span>
                    <span className="mt-0.5">{contadores(r.saliente_contador_final_bn, r.saliente_contador_final_color)}</span>
                </div>
                <ArrowRight aria-hidden="true" className="w-3.5 h-3.5 mt-1 text-zinc-400 shrink-0" />
                <div className="flex flex-col">
                    <span className="font-mono text-[13px] font-medium tabular-nums text-zinc-900">{r.entrante_serie}</span>
                    <span className="mt-0.5">{contadores(r.entrante_contador_inicial_bn, r.entrante_contador_inicial_color)}</span>
                    {r.entrante_ip && <span className="text-xs text-zinc-500">IP <span className="font-mono tabular-nums text-zinc-700">{r.entrante_ip}</span></span>}
                </div>
            </div>
        )
    },
    {
        key: 'fechas',
        label: 'Daño / Instalación',
        render: (r: Reemplazo) => (
            <div className="flex flex-col text-[13px] tabular-nums whitespace-nowrap">
                <span className="text-zinc-700"><span className="text-xs text-zinc-400">Daño </span>{formatFechaISO(r.fecha_danio)}</span>
                <span className="text-zinc-700"><span className="text-xs text-zinc-400">Instalación </span>{formatFechaISO(r.fecha_instalacion_entrante)}</span>
            </div>
        )
    },
    {
        key: 'motivo',
        label: 'Tipo y razón',
        render: (r: Reemplazo) => (
            <div className="flex flex-col max-w-[14rem] py-1.5">
                <span className="font-medium text-zinc-900">{r.tipo_cambio}</span>
                <span className="text-xs text-zinc-500 truncate" title={r.razon_cambio}>{r.razon_cambio}</span>
            </div>
        )
    },
    {
        key: 'estado',
        label: 'Consolidado',
        render: (r: Reemplazo) => (
            r.periodo_aprobado ? (
                <Etiqueta tono="exito" punto>Aprobado</Etiqueta>
            ) : (
                <span title="Se enlaza al aprobar el lote del período">
                    <Etiqueta tono="aviso" punto>Pendiente</Etiqueta>
                </span>
            )
        )
    }
];

export const ReemplazoList: FC<ReemplazoListProps> = ({ reemplazos, onAnular, anulandoId = null }) => (
    <DataTable<Reemplazo>
        title="Reemplazos registrados"
        columns={columns}
        data={reemplazos}
        getItemId={(r) => r.id_maquina_cambio}
        emptyMessage="No hay reemplazos registrados"
        showActions={Boolean(onAnular)}
        renderAdditionalActions={onAnular ? (r) => {
            const enCurso = anulandoId === r.id_maquina_cambio;
            // Un período aprobado no se recalcula: no se ofrece anular
            const bloqueado = r.periodo_aprobado || anulandoId !== null;
            return (
                <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); onAnular(r); }}
                    disabled={bloqueado}
                    title={r.periodo_aprobado
                        ? `El período ${r.periodo_afectado} ya está aprobado: el reemplazo no se puede anular`
                        : `Anular el reemplazo de ${r.saliente_serie} por ${r.entrante_serie}`}
                    aria-label={`Anular el reemplazo de ${r.saliente_serie} por ${r.entrante_serie}`}
                    className="pf-boton-fantasma !h-8 !px-2.5 text-[13px] hover:!bg-red-50 hover:!text-red-700 disabled:hover:!bg-transparent disabled:hover:!text-zinc-700"
                >
                    <Undo2 aria-hidden="true" className="w-3.5 h-3.5" /> {enCurso ? 'Anulando…' : 'Anular'}
                </button>
            );
        } : undefined}
    />
);

export default ReemplazoList;
