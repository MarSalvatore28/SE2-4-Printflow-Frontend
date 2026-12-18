import React, { useState } from 'react';
import { Building2, ChevronRight, ChevronsDownUp, ChevronsUpDown, Loader2, MapPin, Pencil, Printer, Trash2 } from 'lucide-react';
import { Paginacion } from '@components/Shared/Paginacion';
import { EstadoVacio } from '@components/ui/EstadoVacio';
import { Etiqueta } from '@components/ui/Etiqueta';
import { type InstalacionActivaCliente } from '@models/Instalacion/Instalacion.types';
import { etiquetaContrato, fechaCorta } from '@app/maquina_asignacion/utils/instalaciones';

// Tarifa por página del contrato: «$0.0200», o un guion si no tiene
const tarifa = (valor?: string | number | null) =>
    valor === undefined || valor === null || valor === '' ? '—' : `$${Number(valor).toFixed(4)}`;
interface InstalacionesListProps {
    instalaciones: InstalacionActivaCliente[];
    onEdit?: (instalacion: InstalacionActivaCliente) => void;
    onRetirar?: (instalacion: InstalacionActivaCliente) => void;
    loading?: boolean;
}

interface AreaAgrupada {
    area_id: number;
    area_nombre: string;
    area_descripcion?: string | null;
    instalaciones: InstalacionActivaCliente[];
}

interface ClienteAgrupado {
    cliente_id: number;
    cliente_nombre: string;
    areas: Record<number, AreaAgrupada>;
}

export const InstalacionesList: React.FC<InstalacionesListProps> = ({
    instalaciones,
    onEdit,
    onRetirar,
    loading = false
}) => {
    const [expandedClientes, setExpandedClientes] = useState<Set<number>>(new Set());
    const [expandedAreas, setExpandedAreas] = useState<Set<string>>(new Set());
    const [paginaActual, setPaginaActual] = useState(1);
    const itemsPorPagina = 10;
    // Sin acciones (rol de solo consulta) no se muestra la columna
    const conAcciones = Boolean(onEdit || onRetirar);

    const instalacionesPorCliente = instalaciones.reduce((acc, instalacion) => {
        const clienteId = instalacion.id_cliente;
        const clienteNombre = instalacion.cliente_nombre;

        if (!acc[clienteId]) {
            acc[clienteId] = {
                cliente_id: clienteId,
                cliente_nombre: clienteNombre,
                areas: {}
            };
        }

        const areaId = instalacion.id_area;
        const areaNombre = instalacion.area_nombre;

        if (!acc[clienteId].areas[areaId]) {
            acc[clienteId].areas[areaId] = {
                area_id: areaId,
                area_nombre: areaNombre,
                area_descripcion: instalacion.area_descripcion,
                instalaciones: []
            };
        }

        acc[clienteId].areas[areaId].instalaciones.push(instalacion);
        return acc;
    }, {} as Record<number, ClienteAgrupado>);

    const clientesConInstalaciones = Object.values(instalacionesPorCliente).sort((a, b) =>
        a.cliente_nombre.localeCompare(b.cliente_nombre)
    );

    const totalClientes = clientesConInstalaciones.length;
    const totalPaginas = Math.ceil(totalClientes / itemsPorPagina);
    const indiceInicio = (paginaActual - 1) * itemsPorPagina;
    const indiceFin = indiceInicio + itemsPorPagina;
    const clientesPaginados = clientesConInstalaciones.slice(indiceInicio, indiceFin);

    const toggleCliente = (clienteId: number) => {
        setExpandedClientes(prev => {
            const newSet = new Set(prev);
            if (newSet.has(clienteId)) {
                newSet.delete(clienteId);
                setExpandedAreas(prevAreas => {
                    const newAreas = new Set(prevAreas);
                    const cliente = instalacionesPorCliente[clienteId];
                    if (cliente) {
                        Object.keys(cliente.areas).forEach(areaId => {
                            newAreas.delete(`${clienteId}-${areaId}`);
                        });
                    }
                    return newAreas;
                });
            } else {
                newSet.add(clienteId);
            }
            return newSet;
        });
    };

    const toggleArea = (clienteId: number, areaId: number) => {
        const key = `${clienteId}-${areaId}`;
        setExpandedAreas(prev => {
            const newSet = new Set(prev);
            if (newSet.has(key)) {
                newSet.delete(key);
            } else {
                newSet.add(key);
            }
            return newSet;
        });
    };

    const expandirTodos = () => {
        const todosClientes = new Set(clientesPaginados.map(c => c.cliente_id));
        const todasAreas = new Set<string>();

        clientesPaginados.forEach(cliente => {
            Object.keys(cliente.areas).forEach(areaId => {
                todasAreas.add(`${cliente.cliente_id}-${areaId}`);
            });
        });

        setExpandedClientes(todosClientes);
        setExpandedAreas(todasAreas);
    };

    const contraerTodos = () => {
        setExpandedClientes(new Set());
        setExpandedAreas(new Set());
    };

    const handleCambiarPagina = (nuevaPagina: number) => {
        setPaginaActual(nuevaPagina);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    if (loading) {
        return (
            <div role="status" className="pf-tarjeta flex items-center justify-center gap-2 py-16 text-sm text-zinc-500">
                <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
                Cargando instalaciones…
            </div>
        );
    }

    if (instalaciones.length === 0) {
        return (
            <div className="pf-tarjeta">
                <EstadoVacio
                    icono={Printer}
                    titulo="No hay instalaciones activas"
                    descripcion="Comienza instalando máquinas en las áreas de tus clientes."
                />
            </div>
        );
    }

    return (
        <div className="pf-tarjeta max-w-full min-w-0 overflow-hidden">
            {/* Encabezado: totales y controles */}
            <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2 min-h-12 border-b border-zinc-200">
                <p className="text-[13px] text-zinc-500 tabular-nums">
                    <span className="font-medium text-zinc-900">{totalClientes}</span> cliente{totalClientes !== 1 ? 's' : ''}
                    <span aria-hidden="true" className="mx-1.5 text-zinc-300">·</span>
                    <span className="font-medium text-zinc-900">{instalaciones.length}</span> {instalaciones.length === 1 ? 'instalación' : 'instalaciones'}
                </p>
                <div className="flex gap-1">
                    <button
                        type="button"
                        onClick={expandirTodos}
                        className="pf-boton-fantasma !h-8 !px-2.5 text-[13px]"
                    >
                        <ChevronsUpDown aria-hidden="true" className="w-3.5 h-3.5 text-zinc-500" />
                        Expandir todos
                    </button>
                    <button
                        type="button"
                        onClick={contraerTodos}
                        className="pf-boton-fantasma !h-8 !px-2.5 text-[13px]"
                    >
                        <ChevronsDownUp aria-hidden="true" className="w-3.5 h-3.5 text-zinc-500" />
                        Contraer todos
                    </button>
                </div>
            </div>

            {/* Lista de clientes */}
            <ul className="divide-y divide-zinc-200">
                {clientesPaginados.map((cliente) => {
                    const isClienteExpanded = expandedClientes.has(cliente.cliente_id);
                    const areas = Object.values(cliente.areas);
                    const totalInstalaciones = areas.reduce((sum, area) => sum + area.instalaciones.length, 0);

                    return (
                        <li key={cliente.cliente_id}>
                            {/* Encabezado del cliente */}
                            <button
                                type="button"
                                onClick={() => toggleCliente(cliente.cliente_id)}
                                aria-expanded={isClienteExpanded}
                                className="w-full text-left flex flex-wrap items-center justify-between gap-3 px-4 py-3 hover:bg-zinc-50/70 transition-colors"
                                data-expanded={isClienteExpanded}
                            >
                                <div className="flex min-w-0 items-center gap-3">
                                    <ChevronRight
                                        aria-hidden="true"
                                        className={`w-4 h-4 shrink-0 text-zinc-400 transition-transform ${isClienteExpanded ? 'rotate-90' : ''}`}
                                    />
                                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-zinc-200 bg-white text-zinc-500">
                                        <Building2 aria-hidden="true" className="w-4 h-4" />
                                    </span>
                                    <h3 className="truncate text-sm font-medium text-zinc-900">
                                        {cliente.cliente_nombre}
                                    </h3>
                                </div>

                                <div className="flex flex-wrap items-center gap-1.5 pl-7 sm:pl-0">
                                    <Etiqueta>
                                        <span className="tabular-nums">{areas.length}</span> área{areas.length !== 1 ? 's' : ''}
                                    </Etiqueta>
                                    <Etiqueta>
                                        <span className="tabular-nums">{totalInstalaciones}</span> {totalInstalaciones !== 1 ? 'instalaciones' : 'instalación'}
                                    </Etiqueta>
                                </div>
                            </button>

                            {/* Contenido expandido del cliente: áreas */}
                            {isClienteExpanded && (
                                <div className="border-t border-zinc-100 bg-zinc-50/50">
                                    {areas.map((area) => {
                                        const isAreaExpanded = expandedAreas.has(`${cliente.cliente_id}-${area.area_id}`);

                                        return (
                                            <div
                                                key={area.area_id}
                                                className="border-b border-zinc-100 last:border-b-0"
                                            >
                                                {/* Encabezado del área */}
                                                <button
                                                    type="button"
                                                    onClick={() => toggleArea(cliente.cliente_id, area.area_id)}
                                                    aria-expanded={isAreaExpanded}
                                                    className="w-full text-left flex items-center justify-between gap-3 py-2.5 pl-11 pr-4 hover:bg-zinc-100/60 transition-colors"
                                                >
                                                    <div className="flex min-w-0 items-center gap-2.5">
                                                        <ChevronRight
                                                            aria-hidden="true"
                                                            className={`w-4 h-4 shrink-0 text-zinc-400 transition-transform ${isAreaExpanded ? 'rotate-90' : ''}`}
                                                        />
                                                        <MapPin aria-hidden="true" className="w-4 h-4 shrink-0 text-zinc-400" />
                                                        <div className="min-w-0">
                                                            <span className="block text-sm font-medium text-zinc-800">
                                                                {area.area_nombre}
                                                            </span>
                                                            {area.area_descripcion && (
                                                                <span className="block max-w-xs truncate text-xs text-zinc-500" title={area.area_descripcion}>
                                                                    {area.area_descripcion}
                                                                </span>
                                                            )}
                                                        </div>
                                                    </div>

                                                    <span className="shrink-0 text-xs text-zinc-500 tabular-nums">
                                                        {area.instalaciones.length} máquina{area.instalaciones.length !== 1 ? 's' : ''}
                                                    </span>
                                                </button>

                                                {/* Contenido expandido del área: tabla de instalaciones */}
                                                {isAreaExpanded && (
                                                    <div className="border-t border-zinc-100 bg-white">
                                                        <div className="overflow-x-auto">
                                                            <table className="pf-tabla">
                                                                <thead>
                                                                    <tr>
                                                                        <th scope="col">Serie / Modelo</th>
                                                                        <th scope="col">Dirección IP</th>
                                                                        <th scope="col">Fecha de instalación</th>
                                                                        <th scope="col">Contrato y tarifas</th>
                                                                        <th scope="col">Contador</th>
                                                                        {conAcciones && (
                                                                        <th scope="col" className="text-right">
                                                                            <span className="sr-only">Acciones</span>
                                                                        </th>
                                                                        )}
                                                                    </tr>
                                                                </thead>
                                                                <tbody>
                                                                    {area.instalaciones.map((instalacion) => (
                                                                        <tr key={instalacion.id_instalacion}>
                                                                            {/* Serie / Modelo */}
                                                                            <td className="!py-2.5">
                                                                                <span className="block font-mono text-[13px] font-medium tabular-nums text-zinc-900">
                                                                                    {instalacion.serie}
                                                                                </span>
                                                                                <span className="block text-xs text-zinc-500">
                                                                                    {instalacion.modelo_nombre || 'Sin modelo'}
                                                                                    {instalacion.formato_impresion && (
                                                                                        <> · {instalacion.formato_impresion} · {instalacion.tipo_impresion}</>
                                                                                    )}
                                                                                </span>
                                                                            </td>

                                                                            {/* IP */}
                                                                            <td>
                                                                                {instalacion.ip_address
                                                                                    ? <span className="font-mono text-xs tabular-nums text-zinc-700">{instalacion.ip_address}</span>
                                                                                    : <span className="text-zinc-400">—</span>}
                                                                            </td>

                                                                            {/* Fecha de instalación */}
                                                                            <td className="whitespace-nowrap tabular-nums text-zinc-700">
                                                                                {fechaCorta(instalacion.fecha_instalacion) || <span className="text-zinc-400">—</span>}
                                                                            </td>

                                                                            {/* Contrato y tarifas */}
                                                                            <td className="!py-2.5">
                                                                                <div className="flex flex-col gap-0.5 text-xs text-zinc-500">
                                                                                    {instalacion.contrato_fecha_inicio && (
                                                                                        <span className="text-zinc-700">
                                                                                            {etiquetaContrato({ fecha_inicio: instalacion.contrato_fecha_inicio, fecha_fin: instalacion.contrato_fecha_fin })}
                                                                                        </span>
                                                                                    )}
                                                                                    <span className="whitespace-nowrap">
                                                                                        B/N <span className="tabular-nums text-zinc-700">{tarifa(instalacion.costo_impresion_bn)}</span>
                                                                                        <span aria-hidden="true" className="mx-1 text-zinc-300">·</span>
                                                                                        Color <span className="tabular-nums text-zinc-700">{tarifa(instalacion.costo_impresion_color)}</span>
                                                                                        <span className="text-zinc-400"> por página</span>
                                                                                    </span>
                                                                                    <span className="whitespace-nowrap">
                                                                                        Renta{' '}
                                                                                        {instalacion.costo_renta_mensual && Number(instalacion.costo_renta_mensual) > 0 ? (
                                                                                            <span className="tabular-nums text-zinc-700">
                                                                                                ${Number(instalacion.costo_renta_mensual).toFixed(2)}
                                                                                            </span>
                                                                                        ) : (
                                                                                            <span className="text-zinc-400">sin renta</span>
                                                                                        )}
                                                                                    </span>
                                                                                </div>
                                                                            </td>

                                                                            {/* Contador */}
                                                                            <td>
                                                                                <div className="flex flex-wrap gap-1">
                                                                                    <Etiqueta tono={instalacion.contador_acumulativo ? 'neutro' : 'aviso'}>
                                                                                        {instalacion.contador_acumulativo ? 'Acumulativo' : 'No acumulativo'}
                                                                                    </Etiqueta>
                                                                                    <Etiqueta tono={instalacion.contabilidad_por_usuario ? 'info' : 'neutro'}>
                                                                                        {instalacion.contabilidad_por_usuario ? 'Por usuario' : 'Global'}
                                                                                    </Etiqueta>
                                                                                </div>
                                                                            </td>

                                                                            {/* Acciones */}
                                                                            {conAcciones && (
                                                                            <td className="text-right">
                                                                                <div className="flex items-center justify-end gap-1">
                                                                                    {onEdit && (
                                                                                        <button
                                                                                            type="button"
                                                                                            onClick={(e) => {
                                                                                                e.stopPropagation();
                                                                                                onEdit(instalacion);
                                                                                            }}
                                                                                            className="pf-boton-icono"
                                                                                            title="Editar instalación"
                                                                                            aria-label={`Editar la instalación de ${instalacion.serie}`}
                                                                                        >
                                                                                            <Pencil aria-hidden="true" size={16} />
                                                                                        </button>
                                                                                    )}

                                                                                    {onRetirar && (
                                                                                        <button
                                                                                            type="button"
                                                                                            onClick={(e) => {
                                                                                                e.stopPropagation();
                                                                                                onRetirar(instalacion);
                                                                                            }}
                                                                                            className="pf-boton-icono hover:!bg-red-50 hover:!text-red-600"
                                                                                            title="Retirar instalación"
                                                                                            aria-label={`Retirar la instalación de ${instalacion.serie}`}
                                                                                        >
                                                                                            <Trash2 aria-hidden="true" size={16} />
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

                                                        {/* Observaciones (si existen) */}
                                                        {area.instalaciones.some(i => i.observaciones) && (
                                                            <div className="border-t border-zinc-100 px-4 py-3">
                                                                <p className="mb-1.5 text-xs font-medium text-zinc-700">Observaciones</p>
                                                                {area.instalaciones
                                                                    .filter(i => i.observaciones)
                                                                    .map(i => (
                                                                        <p key={i.id_instalacion} className="mb-1 text-xs text-zinc-600 last:mb-0">
                                                                            <span className="font-mono font-medium text-zinc-800">{i.serie}:</span> {i.observaciones}
                                                                        </p>
                                                                    ))}
                                                            </div>
                                                        )}

                                                        {/* Pie del área */}
                                                        <div className="border-t border-zinc-100 px-4 py-2.5 text-xs text-zinc-500">
                                                            Total de máquinas en esta área: <span className="font-medium tabular-nums text-zinc-900">{area.instalaciones.length}</span>
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </li>
                    );
                })}
            </ul>

            {/* Paginación */}
            {totalPaginas > 1 && (
                <div className="border-t border-zinc-200 px-4 py-3">
                    <Paginacion
                        paginaActual={paginaActual}
                        totalPaginas={totalPaginas}
                        indiceInicio={indiceInicio}
                        indiceFin={indiceFin}
                        totalItems={totalClientes}
                        onCambiarPagina={handleCambiarPagina}
                        nombreEntidad="clientes"
                    />
                </div>
            )}
        </div>
    );
};

export default InstalacionesList;