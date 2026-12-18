import React, { useState } from 'react';
import { ChevronDown, ChevronRight, ChevronsDownUp, ChevronsUpDown, Edit, Trash2, CheckCircle, Layers } from 'lucide-react';
import { Etiqueta } from '@components/ui/Etiqueta';
import { EstadoVacio } from '@components/ui/EstadoVacio';
import { Paginacion } from '@components/Shared/Paginacion';
import { type Area } from '../types';

interface AreaListProps {
    areas: Area[];
    onEdit?: (area: Area) => void;
    onDelete?: (area: Area) => void;
    onToggleActive?: (area: Area) => void;
}

export const AreaList: React.FC<AreaListProps> = ({
    areas,
    onEdit,
    onDelete,
    onToggleActive
}) => {
    const [expandedClientes, setExpandedClientes] = useState<Set<number>>(new Set());
    const [paginaActual, setPaginaActual] = useState(1);
    const itemsPorPagina = 10;
    // Sin acciones (rol de solo consulta) no se muestra la columna
    const conAcciones = Boolean(onEdit || onDelete || onToggleActive);

    const areasPorCliente = areas.reduce((acc, area) => {
        const clienteId = area.cliente_id;
        if (!acc[clienteId]) {
            acc[clienteId] = {
                cliente_id: clienteId,
                cliente_nombre: area.cliente_nombre || 'Sin cliente',
                areas: []
            };
        }
        acc[clienteId].areas.push(area);
        return acc;
    }, {} as Record<number, { cliente_id: number; cliente_nombre: string; areas: Area[] }>);

    const clientesConAreas = Object.values(areasPorCliente).sort((a, b) =>
        a.cliente_nombre.localeCompare(b.cliente_nombre)
    );

    const totalClientes = clientesConAreas.length;
    const totalPaginas = Math.ceil(totalClientes / itemsPorPagina);
    const indiceInicio = (paginaActual - 1) * itemsPorPagina;
    const indiceFin = indiceInicio + itemsPorPagina;
    const clientesPaginados = clientesConAreas.slice(indiceInicio, indiceFin);

    const toggleCliente = (clienteId: number) => {
        setExpandedClientes(prev => {
            const newSet = new Set(prev);
            if (newSet.has(clienteId)) {
                newSet.delete(clienteId);
            } else {
                newSet.add(clienteId);
            }
            return newSet;
        });
    };

    const expandirTodos = () => {
        setExpandedClientes(new Set(clientesPaginados.map(c => c.cliente_id)));
    };

    const contraerTodos = () => {
        setExpandedClientes(new Set());
    };

    const handleCambiarPagina = (nuevaPagina: number) => {
        setPaginaActual(nuevaPagina);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    if (areas.length === 0) {
        return (
            <div className="pf-tarjeta">
                <EstadoVacio
                    icono={Layers}
                    titulo="No se encontraron áreas"
                    descripcion="Prueba ajustando los filtros o agrega una nueva área."
                />
            </div>
        );
    }

    return (
        <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm text-zinc-500 tabular-nums">
                    <span className="font-medium text-zinc-900">{totalClientes}</span> cliente{totalClientes !== 1 ? 's' : ''}
                    <span aria-hidden="true" className="mx-2 text-zinc-300">·</span>
                    <span className="font-medium text-zinc-900">{areas.length}</span> área{areas.length !== 1 ? 's' : ''}
                </p>
                <div className="flex gap-1">
                    <button type="button" onClick={expandirTodos} className="pf-boton-fantasma !h-8 !px-2.5 text-[13px]">
                        <ChevronsUpDown aria-hidden="true" className="h-4 w-4" />
                        Expandir todos
                    </button>
                    <button type="button" onClick={contraerTodos} className="pf-boton-fantasma !h-8 !px-2.5 text-[13px]">
                        <ChevronsDownUp aria-hidden="true" className="h-4 w-4" />
                        Contraer todos
                    </button>
                </div>
            </div>

            <div className="pf-tarjeta divide-y divide-zinc-200 overflow-hidden">
                {clientesPaginados.map((cliente) => {
                    const isExpanded = expandedClientes.has(cliente.cliente_id);
                    const areasActivas = cliente.areas.filter(a => a.activo === 1).length;
                    const areasInactivas = cliente.areas.length - areasActivas;

                    return (
                        <div key={cliente.cliente_id}>
                            <button
                                type="button"
                                onClick={() => toggleCliente(cliente.cliente_id)}
                                aria-expanded={isExpanded}
                                className="flex w-full flex-wrap items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-zinc-50 focus:outline-none focus-visible:bg-zinc-50 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-granate-700/30"
                                data-expanded={isExpanded}
                            >
                                <div className="flex min-w-0 items-center gap-2">
                                    {isExpanded ? (
                                        <ChevronDown aria-hidden="true" className="h-4 w-4 flex-shrink-0 text-zinc-400" />
                                    ) : (
                                        <ChevronRight aria-hidden="true" className="h-4 w-4 flex-shrink-0 text-zinc-400" />
                                    )}
                                    <h3 className="truncate text-sm font-medium text-zinc-900">
                                        {cliente.cliente_nombre}
                                    </h3>
                                </div>

                                <div className="flex flex-wrap items-center gap-1.5">
                                    <Etiqueta>
                                        <span className="tabular-nums">{cliente.areas.length}</span> área{cliente.areas.length !== 1 ? 's' : ''}
                                    </Etiqueta>
                                    {areasActivas > 0 && (
                                        <Etiqueta tono="exito" punto>
                                            <span className="tabular-nums">{areasActivas}</span> activa{areasActivas !== 1 ? 's' : ''}
                                        </Etiqueta>
                                    )}
                                    {areasInactivas > 0 && (
                                        <Etiqueta punto>
                                            <span className="tabular-nums">{areasInactivas}</span> inactiva{areasInactivas !== 1 ? 's' : ''}
                                        </Etiqueta>
                                    )}
                                </div>
                            </button>

                            {isExpanded && (
                                <div className="overflow-x-auto border-t border-zinc-200">
                                    <table className="pf-tabla">
                                        <thead>
                                            <tr>
                                                <th scope="col">Nombre del área</th>
                                                <th scope="col">Descripción</th>
                                                <th scope="col">Estado</th>
                                                {conAcciones && (
                                                    <th scope="col" className="text-right">
                                                        <span className="sr-only">Acciones</span>
                                                    </th>
                                                )}
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {cliente.areas.map((area) => (
                                                <tr key={area.id_area} className={area.activo === 0 ? 'text-zinc-400' : ''}>
                                                    <td>
                                                        <span className={`font-medium ${area.activo === 0 ? 'text-zinc-500' : 'text-zinc-900'}`}>
                                                            {area.nombre}
                                                        </span>
                                                    </td>
                                                    <td>
                                                        <span className="block max-w-xs truncate" title={area.descripcion || undefined}>
                                                            {area.descripcion || <span className="text-zinc-400">—</span>}
                                                        </span>
                                                    </td>
                                                    <td>
                                                        {area.activo === 1
                                                            ? <Etiqueta tono="exito" punto>Activo</Etiqueta>
                                                            : <Etiqueta punto>Inactivo</Etiqueta>}
                                                    </td>
                                                    {conAcciones && (
                                                        <td className="text-right">
                                                            <div className="flex items-center justify-end gap-1">
                                                                {onEdit && (
                                                                    <button
                                                                        type="button"
                                                                        onClick={(e) => {
                                                                            e.stopPropagation();
                                                                            onEdit(area);
                                                                        }}
                                                                        className="pf-boton-icono"
                                                                        title="Editar"
                                                                        aria-label="Editar"
                                                                    >
                                                                        <Edit aria-hidden="true" size={16} />
                                                                    </button>
                                                                )}

                                                                {area.activo === 1 && onDelete && (
                                                                    <button
                                                                        type="button"
                                                                        onClick={(e) => {
                                                                            e.stopPropagation();
                                                                            onDelete(area);
                                                                        }}
                                                                        className="pf-boton-icono hover:!bg-red-50 hover:!text-red-600"
                                                                        title="Desactivar"
                                                                        aria-label="Desactivar"
                                                                    >
                                                                        <Trash2 aria-hidden="true" size={16} />
                                                                    </button>
                                                                )}

                                                                {area.activo === 0 && onToggleActive && (
                                                                    <button
                                                                        type="button"
                                                                        onClick={(e) => {
                                                                            e.stopPropagation();
                                                                            onToggleActive(area);
                                                                        }}
                                                                        className="pf-boton-icono hover:!bg-emerald-50 hover:!text-emerald-700"
                                                                        title="Activar"
                                                                        aria-label="Activar"
                                                                    >
                                                                        <CheckCircle aria-hidden="true" size={16} />
                                                                    </button>
                                                                )}
                                                            </div>
                                                        </td>
                                                    )}
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>

            {totalPaginas > 1 && (
                <Paginacion
                    paginaActual={paginaActual}
                    totalPaginas={totalPaginas}
                    indiceInicio={indiceInicio}
                    indiceFin={indiceFin}
                    totalItems={totalClientes}
                    onCambiarPagina={handleCambiarPagina}
                    nombreEntidad="clientes"
                />
            )}
        </div>
    );
};

export default AreaList;
