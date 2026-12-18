import type { FC } from 'react';
import { Power, CheckCircle } from 'lucide-react';
import DataTable from '@components/Shared/DataTable';
import { Etiqueta } from '@components/ui/Etiqueta';
import type { Maquina } from '@models/Maquina/maquina.types';

interface MaquinaListProps {
    maquinas: Maquina[];
    // Sin onEdit ni onToggleActive (rol de solo consulta) no hay columna de acciones
    onEdit?: (maquina: Maquina) => void;
    onToggleActive?: (maquina: Maquina) => void;
}

const POR_PAGINA = 10;

// Tipo de impresión: Color, B/N o un guion si no tiene
const etiquetaTipo = (m: Maquina) => {
    if (m.tipo_impresion === 'Color') {
        return <Etiqueta tono="info">Color</Etiqueta>;
    }
    if (m.tipo_impresion) {
        return <Etiqueta>B/N</Etiqueta>;
    }
    return <span className="text-zinc-400">—</span>;
};

const columns = [
    {
        key: 'serie',
        label: 'Serie',
        render: (m: Maquina) => (
            <span className="font-mono text-[13px] font-medium tabular-nums text-zinc-900">{m.serie}</span>
        )
    },
    {
        key: 'modelo',
        label: 'Modelo',
        render: (m: Maquina) => (
            m.modelo
                ? <span className="text-zinc-700">{m.modelo}</span>
                : <span className="text-zinc-400">Sin modelo</span>
        )
    },
    {
        key: 'tipo_impresion',
        label: 'Tipo',
        render: (m: Maquina) => etiquetaTipo(m)
    },
    {
        key: 'asignacion',
        label: 'Asignación vigente',
        render: (m: Maquina) => (
            m.asignada ? (
                <div className="flex flex-col py-1.5">
                    <span className="font-medium text-zinc-900">{m.cliente_nombre}</span>
                    <span className="text-xs text-zinc-500">{m.area_nombre}</span>
                </div>
            ) : (
                <span className="text-zinc-400">Sin asignar</span>
            )
        )
    },
    {
        key: 'ip',
        label: 'IP',
        render: (m: Maquina) => (
            m.ip
                ? <span className="font-mono text-xs tabular-nums text-zinc-600">{m.ip}</span>
                : <span className="text-zinc-400">—</span>
        )
    },
    {
        key: 'activo',
        label: 'Estado',
        render: (m: Maquina) => (
            m.activo
                ? <Etiqueta tono="exito" punto>Activa</Etiqueta>
                : <Etiqueta punto>Inactiva</Etiqueta>
        )
    }
];

export const MaquinaList: FC<MaquinaListProps> = ({ maquinas, onEdit, onToggleActive }) => (
    // La tabla compartida pagina (10 por página) y pone la paginación al pie de la tarjeta
    <DataTable<Maquina>
        title="Máquinas"
        columns={columns}
        data={maquinas}
        rowsPerPage={POR_PAGINA}
        getItemId={(m) => m.id_maquina}
        emptyMessage="No se encontraron máquinas"
        onEdit={onEdit}
        showActions={Boolean(onEdit || onToggleActive)}
        renderAdditionalActions={onToggleActive && ((m) => (
            m.activo ? (
                <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); onToggleActive(m); }}
                    className="pf-boton-icono hover:!bg-red-50 hover:!text-red-600"
                    title="Desactivar"
                    aria-label={`Desactivar ${m.serie}`}
                >
                    <Power aria-hidden="true" size={16} />
                </button>
            ) : (
                <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); onToggleActive(m); }}
                    className="pf-boton-icono hover:!bg-emerald-50 hover:!text-emerald-700"
                    title="Activar"
                    aria-label={`Activar ${m.serie}`}
                >
                    <CheckCircle aria-hidden="true" size={16} />
                </button>
            )
        ))}
    />
);

export default MaquinaList;
