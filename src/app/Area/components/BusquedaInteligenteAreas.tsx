import React from 'react';
import { BuscadorInteligente } from '@components/Shared/BuscadorInteligente';
import { type Area } from '../types';

interface BusquedaInteligenteAreasProps {
    onSeleccionar: (area: Area) => void;
    placeholder?: string;
    className?: string;
    itemsCompletos?: Area[];
    onEnter?: (termino: string) => void;
    onClear?: () => void;
    onInputChange?: (value: string) => void;
    onSearchClick?: (termino: string) => void;
    inputId?: string;
}

export const BusquedaInteligenteAreas: React.FC<BusquedaInteligenteAreasProps> = ({
    onSeleccionar,
    placeholder = "Buscar área por nombre, descripción o cliente…",
    className = "",
    itemsCompletos = [],
    onEnter,
    onClear,
    onInputChange,
    onSearchClick,
    inputId
}) => {
    const buscarLocalmente = (termino: string): Promise<Area[]> => {
        if (!termino) return Promise.resolve(itemsCompletos);
        const term = termino.toLowerCase();
        return Promise.resolve(itemsCompletos.filter(area =>
            area.nombre.toLowerCase().includes(term) ||
            area.cliente_nombre?.toLowerCase().includes(term) ||
            area.descripcion?.toLowerCase().includes(term)
        ));
    };

    return (
        <BuscadorInteligente<Area>
            placeholder={placeholder}
            buscarFn={buscarLocalmente}
            onSeleccionar={onSeleccionar}
            onEnter={onEnter}
            onClear={onClear}
            onInputChange={onInputChange}
            onSearchClick={onSearchClick}
            inputId={inputId}
            getItemKey={(a) => a.id_area}
            getItemLabel={(a) => a.nombre}
            itemsCompletos={itemsCompletos}
            className={className}
            renderItem={(area) => (
                <div className="flex min-w-0 flex-col">
                    <div className="flex items-center justify-between gap-3">
                        <span className="truncate text-sm font-medium text-zinc-900">
                            {area.nombre}
                        </span>
                        {area.cliente_nombre && (
                            <span className="flex-shrink-0 truncate text-xs text-zinc-500">
                                {area.cliente_nombre}
                            </span>
                        )}
                    </div>
                    {area.descripcion && (
                        <span className="mt-0.5 truncate text-xs text-zinc-500">
                            {area.descripcion}
                        </span>
                    )}
                </div>
            )}
            minCaracteres={1}
            debounceTime={300}
        />
    );
};

export default BusquedaInteligenteAreas;