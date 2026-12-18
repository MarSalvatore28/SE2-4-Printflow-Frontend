import React, { useMemo, useCallback } from 'react';
import { BuscadorInteligente } from '@components/Shared/BuscadorInteligente';
import { type ClienteParaTabla } from '../types';
interface BusquedaInteligenteClientesProps {
    onSeleccionar: (cliente: ClienteParaTabla) => void;
    placeholder?: string;
    className?: string;
    itemsCompletos?: ClienteParaTabla[];
    onEnter?: (termino: string) => void;
    onClear?: () => void;
    onInputChange?: (value: string) => void;
    onSearchClick?: (termino: string) => void;
    defaultValue?: string;
    disabled?: boolean;
    inputId?: string;
}

export const BusquedaInteligenteClientes: React.FC<BusquedaInteligenteClientesProps> = ({
    onSeleccionar,
    placeholder = "Buscar cliente por nombre o RUC…",
    className = "",
    itemsCompletos = [],
    onEnter,
    onClear,
    onInputChange,
    onSearchClick,
    defaultValue,
    disabled = false,
    inputId
}) => {
    const itemsUnicos = useMemo(() => {
        const mapa = new Map();
        if (Array.isArray(itemsCompletos)) {
            itemsCompletos.forEach(item => {
                if (item && item.id_cliente && !mapa.has(item.id_cliente)) {
                    mapa.set(item.id_cliente, item);
                }
            });
        }
        return Array.from(mapa.values());
    }, [itemsCompletos]);

    const buscarLocalmente = useCallback((term: string): Promise<ClienteParaTabla[]> => {
        if (!term) return Promise.resolve(itemsUnicos);
        const termLower = term.toLowerCase();
        return Promise.resolve(itemsUnicos.filter(c =>
            c.nombre.toLowerCase().includes(termLower) ||
            c.ruc?.toLowerCase().includes(termLower) ||
            c.razon_social?.toLowerCase().includes(termLower)
        ));
    }, [itemsUnicos]);

    return (
        <BuscadorInteligente<ClienteParaTabla>
            placeholder={placeholder}
            buscarFn={buscarLocalmente}
            onSeleccionar={onSeleccionar}
            onEnter={onEnter}
            onClear={onClear}
            onInputChange={onInputChange}
            onSearchClick={onSearchClick}
            initialValue={defaultValue}
            inputId={inputId}

            getItemKey={(c) => c.id_cliente}
            getItemLabel={(c) => c.nombre}

            itemsCompletos={itemsUnicos}

            className={className}
            disabled={disabled}
            renderItem={(cliente) => (
                <div className="flex min-w-0 flex-col">
                    <div className="flex items-center justify-between gap-3">
                        <span className="truncate text-sm font-medium text-zinc-900">
                            {cliente.nombre}
                        </span>
                        {cliente.ruc && (
                            <span className="flex-shrink-0 text-xs text-zinc-500 tabular-nums">
                                RUC {cliente.ruc}
                            </span>
                        )}
                    </div>
                    {(cliente.razon_social && cliente.razon_social !== cliente.nombre) && (
                        <span className="mt-0.5 truncate text-xs text-zinc-500">
                            {cliente.razon_social}
                        </span>
                    )}
                </div>
            )}
            minCaracteres={1}
            debounceTime={300}
        />
    );
};

export default BusquedaInteligenteClientes;