import React, { useState, useEffect, useMemo, useRef } from 'react';
import { BuscadorInteligente } from '@components/Shared/BuscadorInteligente';
import type { Maquina } from '@models/Maquina/maquina.types';
import type { Cliente } from '@models/Cliente/cliente.types';
import type { Area } from '@models/Area/area.types';
import { getAreasByCliente } from '@services/Area/area.service';
import { RotateCcw, Search } from 'lucide-react';

interface FiltrosBusquedaProps {
    clientes: Cliente[];
    selectedCliente: number | null;
    onClienteChange: (value: number | null) => void;
    meses: Array<{ value: string; label: string }>;
    selectedMes: string;
    onMesChange: (value: string) => void;
    años: Array<{ value: string; label: string }>;
    selectedAño: string;
    onAñoChange: (value: string) => void;
    maquinas: Maquina[];
    selectedMaquina: number | null;
    onMaquinaChange: (value: number | null) => void;
    selectedArea?: number | null;
    onAreaChange?: (value: number | null) => void;
    onAplicarFiltros?: () => void;
    onGenerarConsolidado?: () => void;
    onLimpiarFiltros: () => void;

    autoLoad?: boolean;
}

export const FiltrosBusqueda: React.FC<FiltrosBusquedaProps> = ({
    clientes,
    selectedCliente,
    onClienteChange,
    meses,
    selectedMes,
    onMesChange,
    años,
    selectedAño,
    onAñoChange,
    maquinas,
    selectedMaquina,
    onMaquinaChange,
    selectedArea = null,
    onAreaChange,
    onAplicarFiltros,
    onGenerarConsolidado,
    onLimpiarFiltros,

    autoLoad = false
}) => {
    const [areasDisponibles, setAreasDisponibles] = useState<Area[]>([]);
    const [loadingAreas, setLoadingAreas] = useState(false);
    const [selectedMaquinaObj, setSelectedMaquinaObj] = useState<Maquina | null>(null);
    // Campos obligatorios que el usuario ya tocó: el aviso en rojo sale solo después de actuar
    const [tocados, setTocados] = useState<{ cliente?: boolean; mes?: boolean; anio?: boolean }>({});
    const tocar = (campo: 'cliente' | 'mes' | 'anio') => setTocados((t) => (t[campo] ? t : { ...t, [campo]: true }));

    // Última versión de onAreaChange sin volver a cargar las áreas cuando cambia
    const onAreaChangeRef = useRef(onAreaChange);
    useEffect(() => {
        onAreaChangeRef.current = onAreaChange;
    }, [onAreaChange]);

    useEffect(() => {
        if (!selectedMaquina) {
            setSelectedMaquinaObj(null);
        }
    }, [selectedMaquina]);

    const clientesUnicos = useMemo(() => {
        const mapa = new Map();
        if (Array.isArray(clientes)) {
            clientes.forEach(c => {
                if (c?.id_cliente && !mapa.has(c.id_cliente)) {
                    mapa.set(c.id_cliente, c);
                }
            });
        }
        return Array.from(mapa.values());
    }, [clientes]);

    const maquinasUnicas = useMemo(() => {
        const mapa = new Map();
        if (Array.isArray(maquinas)) {
            maquinas.forEach(m => {
                const id = m.id_maquina ?? m.idMaquina;
                if (m && id && !mapa.has(id)) {
                    mapa.set(id, m);
                }
            });
        }
        return Array.from(mapa.values());
    }, [maquinas]);

    useEffect(() => {
        const loadAreas = async () => {
            if (selectedCliente) {
                setLoadingAreas(true);
                try {
                    const areas = await getAreasByCliente(Number(selectedCliente));
                    setAreasDisponibles(areas);
                } catch (error) {
                    console.error('Error loading areas:', error);
                    setAreasDisponibles([]);
                    onAreaChangeRef.current?.(null);
                } finally {
                    setLoadingAreas(false);
                }
            } else {
                setAreasDisponibles([]);
                onAreaChangeRef.current?.(null);
            }
        };

        void loadAreas();
    }, [selectedCliente]);

    const handleSeleccionarMaquina = (maquina: Maquina) => {
        setSelectedMaquinaObj(maquina);
        const id = maquina.id_maquina ?? maquina.idMaquina;
        if (id) onMaquinaChange(id);
    };

    const handleLimpiarMaquina = () => {
        setSelectedMaquinaObj(null);
        onMaquinaChange(null);
    };

    const handleSeleccionarCliente = (cliente: Cliente) => {
        onClienteChange(cliente.id_cliente);
        if (onAreaChange) onAreaChange(null);
        onMaquinaChange(null);
        setSelectedMaquinaObj(null);
    };

    const handleLimpiarCliente = () => {
        onClienteChange(null);
        if (onAreaChange) onAreaChange(null);
        onMaquinaChange(null);
        setSelectedMaquinaObj(null);
    };

    const hayFiltrosActivos = selectedCliente || selectedMes || selectedAño || selectedMaquina || selectedArea;
    const consolidadoListo = selectedCliente && selectedMes && selectedAño;
    // Máquina que muestra el buscador: la elegida en él o, si no, la que llega en selectedMaquina
    const maquinaInicial = selectedMaquinaObj
        ?? (selectedMaquina ? maquinasUnicas.find(m => (m.id_maquina ?? m.idMaquina) === selectedMaquina) : undefined);

    const limpiarFiltros = () => {
        setTocados({});
        onLimpiarFiltros();
    };

    const claseSelect = (valido: boolean, tocado?: boolean) =>
        `pf-select ${!valido && tocado ? '!border-red-500 focus:!ring-red-500/15' : ''}`;

    return (
        <section aria-label="Filtros de búsqueda" className="mb-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-3">
                <div onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) tocar('cliente'); }}>
                    <label htmlFor="informe-cliente" className="pf-label">Cliente <span aria-hidden="true" className="text-zinc-400">*</span></label>
                    <BuscadorInteligente<Cliente>
                        inputId="informe-cliente"
                        placeholder="Buscar cliente..."
                        buscarFn={async (term) => {
                            if (!term) return clientesUnicos;
                            const lower = term.toLowerCase();
                            return clientesUnicos.filter(c =>
                                c.nombre.toLowerCase().includes(lower) ||
                                c.ruc?.toLowerCase().includes(lower) ||
                                c.razon_social?.toLowerCase().includes(lower)
                            );
                        }}
                        onSeleccionar={handleSeleccionarCliente}
                        onClear={() => { tocar('cliente'); handleLimpiarCliente(); }}
                        getItemKey={(c) => c.id_cliente}
                        getItemLabel={(c) => c.nombre}
                        itemsCompletos={clientesUnicos}
                        initialValue={clientesUnicos.find(c => c.id_cliente === selectedCliente)?.nombre || ''}
                        renderItem={(cliente) => (
                            <div className="flex flex-col py-1">
                                <span className="font-medium text-zinc-900 text-sm">{cliente.nombre}</span>
                                {cliente.ruc && <span className="text-xs text-zinc-500 tabular-nums">{cliente.ruc}</span>}
                            </div>
                        )}
                    />
                    {!selectedCliente && tocados.cliente && <p className="pf-error">Selecciona un cliente</p>}
                </div>

                <div>
                    <label htmlFor="informe-mes" className="pf-label">Mes <span aria-hidden="true" className="text-zinc-400">*</span></label>
                    <select
                        id="informe-mes"
                        value={selectedMes}
                        onChange={(e) => { tocar('mes'); onMesChange(e.target.value); }}
                        onBlur={() => tocar('mes')}
                        className={claseSelect(Boolean(selectedMes), tocados.mes)}
                    >
                        <option value="">Selecciona el mes</option>
                        {meses.map((mes) => (
                            <option key={mes.value} value={mes.value}>
                                {mes.label}
                            </option>
                        ))}
                    </select>
                    {!selectedMes && tocados.mes && <p className="pf-error">Selecciona el mes</p>}
                </div>

                <div>
                    <label htmlFor="informe-anio" className="pf-label">Año <span aria-hidden="true" className="text-zinc-400">*</span></label>
                    <select
                        id="informe-anio"
                        value={selectedAño}
                        onChange={(e) => { tocar('anio'); onAñoChange(e.target.value); }}
                        onBlur={() => tocar('anio')}
                        className={claseSelect(Boolean(selectedAño), tocados.anio)}
                    >
                        <option value="">Selecciona el año</option>
                        {años.map((año) => (
                            <option key={año.value} value={año.value}>{año.label}</option>
                        ))}
                    </select>
                    {!selectedAño && tocados.anio && <p className="pf-error">Selecciona el año</p>}
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                    <label htmlFor="informe-area" className="pf-label">Área <span className="font-normal text-zinc-500">(opcional)</span></label>
                    <select
                        id="informe-area"
                        value={selectedArea ?? ''}
                        onChange={(e) => onAreaChange?.(e.target.value === '' ? null : Number(e.target.value))}
                        disabled={!selectedCliente || loadingAreas}
                        className="pf-select"
                    >
                        <option value="">Todas las áreas</option>
                        {areasDisponibles.map((area) => (
                            <option key={area.id_area} value={area.id_area}>{area.nombre}</option>
                        ))}
                    </select>
                </div>

                <div>
                    <label htmlFor="informe-maquina" className="pf-label">Máquina <span className="font-normal text-zinc-500">(opcional)</span></label>
                    <BuscadorInteligente<Maquina>
                        inputId="informe-maquina"
                        disabled={!selectedCliente}
                        placeholder={selectedCliente ? "Todas las máquinas (buscar por serie, modelo o IP)" : "Selecciona primero un cliente"}
                        buscarFn={async (term) => {
                            if (!selectedCliente) return [];
                            const maquinasCliente = maquinasUnicas.filter(m =>
                                m.cliente_id === selectedCliente || m.clienteId === selectedCliente ||
                                m.clienteIdcliente === selectedCliente || m.id_cliente === selectedCliente ||
                                m.idCliente === selectedCliente
                            );
                            if (!term) return maquinasCliente;
                            const lower = term.toLowerCase();
                            return maquinasCliente.filter(m =>
                                m.modelo?.toLowerCase().includes(lower) ||
                                m.serie?.toLowerCase().includes(lower) ||
                                m.ip?.toLowerCase().includes(lower)
                            );
                        }}
                        onSeleccionar={handleSeleccionarMaquina}
                        onClear={handleLimpiarMaquina}
                        getItemKey={(m) => m.id_maquina ?? m.idMaquina ?? 0}
                        getItemLabel={(m) => `${m.modelo} - ${m.serie}`}
                        itemsCompletos={selectedCliente
                            ? maquinasUnicas.filter(m =>
                                m.cliente_id === selectedCliente || m.clienteId === selectedCliente ||
                                m.clienteIdcliente === selectedCliente || m.id_cliente === selectedCliente ||
                                m.idCliente === selectedCliente
                              )
                            : []
                        }
                        initialValue={maquinaInicial ? `${maquinaInicial.modelo} - ${maquinaInicial.serie}` : ''}
                        renderItem={(maquina) => (
                            <div className="flex flex-col py-1">
                                <span className="font-medium text-zinc-900 text-sm">{maquina.modelo}</span>
                                <span className="text-xs text-zinc-500 tabular-nums">{maquina.serie} - {maquina.ip}</span>
                            </div>
                        )}
                    />
                </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 mt-3">
                <button
                    type="button"
                    onClick={limpiarFiltros}
                    className="pf-boton-fantasma"
                >
                    <RotateCcw aria-hidden="true" className="h-4 w-4" />
                    Limpiar filtros
                </button>
                {hayFiltrosActivos && !consolidadoListo && (
                    <span className="text-xs text-zinc-500">Elige cliente, mes y año para ver el consolidado.</span>
                )}

                {!autoLoad && onAplicarFiltros && (
                    <button
                        type="button"
                        onClick={onAplicarFiltros}
                        disabled={!hayFiltrosActivos}
                        className="pf-boton-primario"
                    >
                        <Search aria-hidden="true" className="h-4 w-4" />
                        Buscar
                    </button>
                )}
                {!autoLoad && onGenerarConsolidado && (
                    <button
                        type="button"
                        onClick={onGenerarConsolidado}
                        disabled={!consolidadoListo}
                        className="pf-boton-secundario"
                    >
                        Generar consolidado
                    </button>
                )}

            </div>
        </section>
    );
};
