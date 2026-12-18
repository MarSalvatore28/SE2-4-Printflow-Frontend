import React, { useState, useEffect } from 'react';
import BusquedaInteligenteClientes from '../../Clientes/components/BusquedaInteligenteClientes';
import { BuscadorInteligente } from '@components/Shared/BuscadorInteligente';
import {
    getAreasByCliente,
    getContratosByCliente,
    getMaquinasDisponibles
} from '@services/Instalaciones/instalaciones.service';
import {
    type InstalacionFormData,
    type Area,
    type Contrato,
    type MaquinaSinInstalacion
} from '@models/Instalacion/Instalacion.types';
import { type Client } from '@models/Cliente/cliente.types';
import { AlertTriangle, Loader2, Plus, Trash2 } from 'lucide-react';
import { Etiqueta } from '@components/ui/Etiqueta';
import { etiquetaContrato, hoyIso } from '@app/maquina_asignacion/utils/instalaciones';

export interface MaquinaConIP {
    maquina: MaquinaSinInstalacion;
    ip_address: string;
    observaciones?: string;
    fecha_instalacion?: string;
    costo_renta_mensual?: number;
    contador_acumulativo?: boolean;
    contabilidad_por_usuario?: boolean;
    area_id?: number;
}

interface InstalacionFormFieldsProps {
    formData: InstalacionFormData;
    onSelectCliente: (cliente: Client) => void;
    onSelectArea: (areaId: number, areaName?: string) => void;
    onSelectContrato: (contratoId: number, contratoDesc?: string) => void;
    onSelectMaquina: (maquina: MaquinaSinInstalacion) => void;
    onChangeIP: (ip: string) => void;
    onChangeFecha?: (fecha: string) => void;
    onChangeObservaciones: (obs: string) => void;
    onChangeCostoRenta?: (costo: number) => void;

    onChangeContadorAcumulativo?: (val: boolean) => void;
    onChangeContabilidadUsuario?: (val: boolean) => void;

    allClients?: Client[];
    modoEdicion?: boolean;
    multipleSelection?: boolean;
    maquinasConIP?: MaquinaConIP[];

    onAddMaquina?: (maquina: MaquinaSinInstalacion) => void;
    onRemoveMaquina?: (maquinaId: number) => void;
    onUpdateMaquinaIP?: (maquinaId: number, ip: string) => void;
    onUpdateMaquinaObservaciones?: (maquinaId: number, obs: string) => void;
    onUpdateMaquinaRenta?: (maquinaId: number, costo: number) => void;
    onUpdateMaquinaContador?: (maquinaId: number, val: boolean) => void;
    onUpdateMaquinaContabilidad?: (maquinaId: number, val: boolean) => void;
    onUpdateMaquinaArea?: (maquinaId: number, areaId: number) => void;
    /** Máquinas que ya se instalaron en este formulario: no se ofrecen otra vez */
    excluirMaquinas?: number[];
}

// Asterisco de campo obligatorio
const Obligatorio = () => <span className="text-granate-700" aria-hidden="true">*</span>;

// Bloque del formulario: subtítulo, una línea de ayuda y sus campos; separado del anterior por una línea
const Seccion = ({ titulo, ayuda, primera = false, acciones, children }: { titulo: string; ayuda: string; primera?: boolean; acciones?: React.ReactNode; children: React.ReactNode }) => (
    <section className={primera ? '' : 'border-t border-zinc-200 pt-6'}>
        <div className="mb-4 flex items-start justify-between gap-3">
            <div>
                <h3 className="text-sm font-semibold text-zinc-900">{titulo}</h3>
                <p className="mt-0.5 text-xs text-zinc-500">{ayuda}</p>
            </div>
            {acciones}
        </div>
        {children}
    </section>
);

// Mientras se lee una lista del cliente
const Cargando = ({ texto }: { texto: string }) => (
    <div role="status" className="flex h-9 items-center gap-2 text-sm text-zinc-500">
        <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
        {texto}
    </div>
);

// Aviso de que el cliente no tiene algo que se necesita
const AvisoFalta = ({ children }: { children: React.ReactNode }) => (
    <div className="flex items-center gap-2 rounded-md border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-sm text-amber-800">
        <AlertTriangle aria-hidden="true" className="h-4 w-4 shrink-0" />
        {children}
    </div>
);

// Campo de dinero con el signo de dólar dentro
const CLASE_DINERO = 'pf-input pl-7 tabular-nums';
const SignoDolar = () => (
    <span aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-zinc-400">$</span>
);

// id: va en el primer octeto, para asociarle un <label htmlFor>
const IpAddressInput = ({ value, onChange, required = false, id }: { value: string, onChange: (val: string) => void, required?: boolean, id?: string }) => {
    const parts = React.useMemo(() => {
        const p = value ? value.split('.') : [];
        return [
            p[0] || '',
            p[1] || '',
            p[2] || '',
            p[3] || ''
        ];
    }, [value]);

    const handlePartChange = (index: number, val: string) => {
        if (val === '') {
            const newParts = [...parts];
            newParts[index] = val;
            onChange(newParts.join('.'));
            return;
        }
        if (!/^\d+$/.test(val)) return;
        const num = Number.parseInt(val, 10);
        if (num < 0 || num > 255) return;
        const cleanVal = num.toString();
        const newParts = [...parts];
        newParts[index] = cleanVal;
        onChange(newParts.join('.'));
    };

    return (
        <div className="flex items-center gap-1 w-full max-w-xs">
            {[0, 1, 2, 3].map((index) => (
                <React.Fragment key={index}>
                    <input
                        id={index === 0 ? id : undefined}
                        type="text"
                        inputMode="numeric"
                        className="pf-input min-w-0 !px-1 text-center font-mono tabular-nums"
                        placeholder={["192", "168", "1", "100"][index]}
                        value={parts[index]}
                        onChange={(e) => handlePartChange(index, e.target.value)}
                        required={required}
                        maxLength={3}
                    />
                    {index < 3 && <span aria-hidden="true" className="shrink-0 text-zinc-400">.</span>}
                </React.Fragment>
            ))}
        </div>
    );
};

interface SeccionContratoProps {
    loadingContratos: boolean;
    contratos: Contrato[];
    formData: InstalacionFormData;
    handleSelectContrato: (contratoId: number) => void;
    selectedContrato: Contrato | null;
    tieneRenta: boolean;
}

const SeccionContrato = ({ loadingContratos, contratos, formData, handleSelectContrato, selectedContrato, tieneRenta }: SeccionContratoProps) => {
    // Selector: cargando, la lista de contratos o el aviso de que no hay
    const renderSelector = () => {
        if (loadingContratos) {
            return (
                <Cargando texto="Cargando contratos…" />
            );
        }
        if (contratos.length > 0) {
            return (
                <select
                    id="instalacion-contrato"
                    className="pf-select"
                    value={formData.contrato_id || ''}
                    onChange={(e) => handleSelectContrato(Number(e.target.value))}
                    required
                >
                    <option value="">Selecciona un contrato…</option>
                    {contratos.map((contrato) => (
                        <option key={contrato.id_contrato} value={contrato.id_contrato}>
                            {etiquetaContrato(contrato)}
                        </option>
                    ))}
                </select>
            );
        }
        return (
            <AvisoFalta>Este cliente no tiene contratos activos.</AvisoFalta>
        );
    };

    return (
        <Seccion titulo="Contrato" ayuda="Las tarifas con las que se cobrará lo que imprima la máquina.">
            <div className="max-w-xl">
                <label htmlFor="instalacion-contrato" className="pf-label">Contrato <Obligatorio /></label>
                {renderSelector()}
                {selectedContrato && (
                    <p className="mt-2 flex flex-wrap items-center gap-2 text-xs text-zinc-500">
                        <span>Elegiste: <span className="font-medium text-zinc-800">{etiquetaContrato(selectedContrato)}</span></span>
                        {tieneRenta && <Etiqueta tono="granate">Incluye renta</Etiqueta>}
                    </p>
                )}
            </div>
        </Seccion>
    );
};

interface SeccionAreaProps {
    loadingAreas: boolean;
    areas: Area[];
    formData: InstalacionFormData;
    handleSelectArea: (areaId: number) => void;
}

const SeccionArea = ({ loadingAreas, areas, formData, handleSelectArea }: SeccionAreaProps) => {
    // Selector: cargando, la lista de áreas o el aviso de que no hay
    const renderSelector = () => {
        if (loadingAreas) {
            return (
                <Cargando texto="Cargando áreas…" />
            );
        }
        if (areas.length > 0) {
            return (
                <select
                    id="instalacion-area"
                    className="pf-select"
                    value={formData.area_id || ''}
                    onChange={(e) => handleSelectArea(Number(e.target.value))}
                    required
                >
                    <option value="">Selecciona un área…</option>
                    {areas.map((area) => (
                        <option key={area.id_area} value={area.id_area}>
                            {area.area_nombre} {area.descripcion ? `- ${area.descripcion}` : ''}
                        </option>
                    ))}
                </select>
            );
        }
        return (
            <AvisoFalta>Este cliente no tiene áreas creadas.</AvisoFalta>
        );
    };

    return (
        <Seccion titulo="Ubicación" ayuda="El área del cliente donde queda la máquina.">
            <div className="max-w-xl">
                <label htmlFor="instalacion-area" className="pf-label">Área <Obligatorio /></label>
                {renderSelector()}
            </div>
        </Seccion>
    );
};

interface CamposMaquinaUnicaProps {
    formData: InstalacionFormData;
    tieneRenta: boolean;
    onChangeIP: (ip: string) => void;
    onChangeObservaciones: (obs: string) => void;
    onChangeCostoRenta?: (costo: number) => void;
    onChangeContadorAcumulativo?: (val: boolean) => void;
    onChangeContabilidadUsuario?: (val: boolean) => void;
}

// IP, renta, forma de contar y observaciones de la instalación de una sola máquina
const CamposMaquinaUnica = ({
    formData,
    tieneRenta,
    onChangeIP,
    onChangeObservaciones,
    onChangeCostoRenta,
    onChangeContadorAcumulativo,
    onChangeContabilidadUsuario,
}: CamposMaquinaUnicaProps) => (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-x-5 gap-y-5">
        <div>
            <label htmlFor="instalacion-ip" className="pf-label">Dirección IP <Obligatorio /></label>
            <IpAddressInput id="instalacion-ip" value={formData.ip_address} onChange={(val) => onChangeIP(val)} required />
        </div>

        {tieneRenta && (
            <div>
                <label htmlFor="instalacion-renta" className="pf-label">Costo de renta mensual <Obligatorio /></label>
                <div className="relative max-w-xs">
                    <SignoDolar />
                    <input
                        id="instalacion-renta"
                        type="number"
                        min="0"
                        step="0.01"
                        className={CLASE_DINERO}
                        placeholder="0.00"
                        value={formData.costo_renta_mensual || ''}
                        onChange={(e) => onChangeCostoRenta?.(Number.parseFloat(e.target.value) || 0)}
                    />
                </div>
            </div>
        )}

        <div>
            <label htmlFor="instalacion-contabilidad" className="pf-label">Contabilidad por usuario</label>
            <div>
                <select
                    id="instalacion-contabilidad"
                    className="pf-select"
                    value={formData.contabilidad_por_usuario ? 'true' : 'false'}
                    onChange={(e) => {
                        const val = e.target.value === 'true';
                        onChangeContabilidadUsuario?.(val);
                        // Si desactivan contabilidad por usuario, forzar acumulativo a true
                        if (!val) {
                            onChangeContadorAcumulativo?.(true);
                        }
                    }}
                >
                    <option value="false">No</option>
                    <option value="true">Sí</option>
                </select>
            </div>
        </div>

        <div>
            <label htmlFor="instalacion-contador" className="pf-label">
                Contador acumulativo
                {!formData.contabilidad_por_usuario && (
                    <span className="ml-1 text-xs font-normal text-zinc-400">(obligatorio)</span>
                )}
            </label>
            <div>
                <select
                    id="instalacion-contador"
                    className="pf-select"
                    value={formData.contador_acumulativo === false ? 'false' : 'true'}
                    onChange={(e) => onChangeContadorAcumulativo?.(e.target.value === 'true')}
                    disabled={!formData.contabilidad_por_usuario}
                >
                    <option value="true">Habilitado</option>
                    <option value="false">Deshabilitado</option>
                </select>
            </div>
        </div>

        <div className="md:col-span-2">
            <label htmlFor="instalacion-observaciones" className="pf-label">Observaciones <span className="font-normal text-zinc-400">(opcional)</span></label>
            <div>
                <textarea
                    id="instalacion-observaciones"
                    className="pf-input resize-none"
                    rows={3}
                    placeholder="Notas adicionales sobre esta instalación"
                    value={formData.observaciones || ''}
                    onChange={(e) => onChangeObservaciones(e.target.value)}
                />
            </div>
        </div>
    </div>
);

export const InstalacionFormFields: React.FC<InstalacionFormFieldsProps> = ({
    formData,
    onSelectCliente,
    onSelectArea,
    onSelectContrato,
    onSelectMaquina,
    onChangeIP,
    onChangeFecha,
    onChangeObservaciones,
    onChangeCostoRenta,
    onChangeContadorAcumulativo,
    onChangeContabilidadUsuario,
    allClients = [],
    modoEdicion = false,
    multipleSelection = false,
    maquinasConIP = [],
    onAddMaquina,
    onRemoveMaquina,
    onUpdateMaquinaIP,
    onUpdateMaquinaObservaciones,
    onUpdateMaquinaRenta,
    onUpdateMaquinaContador,
    onUpdateMaquinaContabilidad,
    onUpdateMaquinaArea,
    excluirMaquinas = []
}) => {
    const [areas, setAreas] = useState<Area[]>([]);
    const [contratos, setContratos] = useState<Contrato[]>([]);
    const [maquinasDisponibles, setMaquinasDisponibles] = useState<MaquinaSinInstalacion[]>([]);
    const [selectedCliente, setSelectedCliente] = useState<Client | null>(null);
    const [selectedContrato, setSelectedContrato] = useState<Contrato | null>(null);
    const [selectedMaquinaId, setSelectedMaquinaId] = useState<number>(0);
    const [loadingAreas, setLoadingAreas] = useState(false);
    const [loadingContratos, setLoadingContratos] = useState(false);

    useEffect(() => {
        const loadClienteData = async () => {
            if (!selectedCliente) {
                setAreas([]);
                setContratos([]);
                setSelectedContrato(null);
                return;
            }
            try {
                setLoadingAreas(true);
                setLoadingContratos(true);
                const [areasData, contratosData] = await Promise.all([
                    getAreasByCliente(selectedCliente.id_cliente),
                    getContratosByCliente(selectedCliente.id_cliente)
                ]);
                setAreas(areasData);
                setContratos(contratosData);
            } catch (error) {
                console.error('Error cargando datos del cliente:', error);
            } finally {
                setLoadingAreas(false);
                setLoadingContratos(false);
            }
        };
        void loadClienteData();
    }, [selectedCliente]);

    useEffect(() => {
        const loadMaquinas = async () => {
            try {
                const maquinas = await getMaquinasDisponibles();
                setMaquinasDisponibles(maquinas);
            } catch (error) {
                console.error('Error cargando máquinas disponibles:', error);
            }
        };
        void loadMaquinas();
    }, []);

    const handleSelectCliente = (cliente: Client) => {
        setSelectedCliente(cliente);
        setSelectedContrato(null);
        onSelectCliente(cliente);
    };

    const handleSelectArea = (areaId: number) => {
        const area = areas.find(a => a.id_area === areaId);
        onSelectArea(areaId, area?.area_nombre);
    };

    const handleSelectContrato = (contratoId: number) => {
        const contrato = contratos.find(c => c.id_contrato === contratoId);
        setSelectedContrato(contrato || null);
        onSelectContrato(contratoId, contrato ? etiquetaContrato(contrato) : undefined);
    };

    const handleSelectSingleMaquina = (maquina: MaquinaSinInstalacion) => {
        onSelectMaquina(maquina);
    };

    const handleAddMaquina = () => {
        if (selectedMaquinaId === 0) return;
        const maquina = maquinasDisponibles.find(m => m.id_maquina === selectedMaquinaId);
        if (maquina && onAddMaquina) {
            onAddMaquina(maquina);
            setSelectedMaquinaId(0);
        }
    };

    const maquinasNoAgregadas = maquinasDisponibles.filter(
        m => !maquinasConIP.some(mc => mc.maquina.id_maquina === m.id_maquina) && !excluirMaquinas.includes(m.id_maquina)
    );

    const tieneRenta = selectedContrato?.renta_equipo === true;
    const colSpanRow2 = tieneRenta ? "md:col-span-4" : "md:col-span-6";

    return (
        <div className="space-y-6">
            {/* Cliente */}
            <Seccion titulo="Cliente" ayuda="La empresa donde se instala la máquina." primera>
                <div className="max-w-xl">
                    <label htmlFor="instalacion-cliente" className="pf-label">Cliente <Obligatorio /></label>
                    <div>
                        <BusquedaInteligenteClientes
                            inputId="instalacion-cliente"
                            onSeleccionar={handleSelectCliente}
                            placeholder="Escribe para buscar un cliente"
                            itemsCompletos={allClients}
                            disabled={modoEdicion}
                        />
                    </div>
                    {selectedCliente && (
                        <p className="mt-2 text-xs text-zinc-500">
                            <span className="font-medium text-zinc-800">{selectedCliente.nombre}</span>
                            <span aria-hidden="true" className="mx-1.5 text-zinc-300">·</span>
                            RUC <span className="tabular-nums">{selectedCliente.ruc || '—'}</span>
                        </p>
                    )}
                </div>
            </Seccion>

            {selectedCliente && (
                <SeccionContrato
                    loadingContratos={loadingContratos}
                    contratos={contratos}
                    formData={formData}
                    handleSelectContrato={handleSelectContrato}
                    selectedContrato={selectedContrato}
                    tieneRenta={tieneRenta}
                />
            )}

            {selectedCliente && formData.contrato_id > 0 && (
                <Seccion titulo="Fecha de instalación" ayuda="El día en que la máquina quedó instalada. No puede ser una fecha futura.">
                    <div className="max-w-xs">
                        <label htmlFor="instalacion-fecha" className="pf-label">Fecha <Obligatorio /></label>
                        <div>
                            <input
                                id="instalacion-fecha"
                                type="date"
                                className="pf-input tabular-nums"
                                value={formData.fecha_instalacion || ''}
                                max={hoyIso()}
                                onChange={(e) => onChangeFecha?.(e.target.value)}
                                required
                            />
                        </div>
                    </div>
                </Seccion>
            )}

            {selectedCliente && !multipleSelection && formData.contrato_id > 0 && (
                <SeccionArea
                    loadingAreas={loadingAreas}
                    areas={areas}
                    formData={formData}
                    handleSelectArea={handleSelectArea}
                />
            )}

            {formData.contrato_id > 0 && (!multipleSelection ? formData.area_id > 0 : true) && (
                <Seccion
                    titulo={multipleSelection ? 'Máquinas' : 'Máquina'}
                    ayuda={multipleSelection
                        ? 'Busca cada máquina libre, agrégala y completa su área y su dirección IP.'
                        : 'Una máquina activa que hoy no esté instalada en ningún cliente.'}
                    acciones={multipleSelection && maquinasConIP.length > 0 ? (
                        <Etiqueta>
                            <span className="tabular-nums">{maquinasConIP.length}</span> agregada{maquinasConIP.length !== 1 ? 's' : ''}
                        </Etiqueta>
                    ) : undefined}
                >

                    {multipleSelection ? (
                        <div className="space-y-5">
                            <div className="max-w-2xl">
                                <label htmlFor="instalacion-agregar-maquina" className="pf-label">Agregar máquina</label>
                                <div className="flex gap-2">
                                    <div className="flex-1">
                                        <BuscadorInteligente<MaquinaSinInstalacion>
                                            inputId="instalacion-agregar-maquina"
                                            placeholder="Buscar máquina por serie o modelo"
                                            buscarFn={async (term) => {
                                                if (!term) return maquinasNoAgregadas;
                                                const lower = term.toLowerCase();
                                                return maquinasNoAgregadas.filter(m =>
                                                    m.serie?.toLowerCase().includes(lower) ||
                                                    m.modelo_nombre?.toLowerCase().includes(lower)
                                                );
                                            }}
                                            onSeleccionar={(maquina) => setSelectedMaquinaId(maquina.id_maquina)}
                                            onClear={() => setSelectedMaquinaId(0)}
                                            getItemKey={(m) => m.id_maquina}
                                            getItemLabel={(m) => `${m.serie} - ${m.modelo_nombre || 'Sin modelo'}`}
                                            itemsCompletos={maquinasNoAgregadas}
                                            initialValue={selectedMaquinaId ? maquinasNoAgregadas.find(m => m.id_maquina === selectedMaquinaId)?.serie || '' : ''}
                                            renderItem={(maquina) => (
                                                <div className="flex flex-col py-0.5">
                                                    <span className="font-mono text-[13px] font-medium tabular-nums text-zinc-900">{maquina.serie}</span>
                                                    <span className="text-xs text-zinc-500">{maquina.modelo_nombre || 'Sin modelo'}{maquina.tipo_impresion ? ` · ${maquina.tipo_impresion}` : ''}</span>
                                                </div>
                                            )}
                                        />
                                    </div>
                                    <button
                                        type="button"
                                        onClick={handleAddMaquina}
                                        disabled={selectedMaquinaId === 0}
                                        className="pf-boton-secundario shrink-0"
                                    >
                                        <Plus aria-hidden="true" className="h-4 w-4 text-zinc-500" /> Agregar
                                    </button>
                                </div>
                            </div>

                            {maquinasConIP.length > 0 && (
                                <div className="overflow-hidden rounded-md border border-zinc-200">
                                    <div className="border-b border-zinc-200 bg-zinc-50 px-4 py-2.5">
                                        <h4 className="text-xs font-medium text-zinc-500">Máquinas a instalar</h4>
                                    </div>
                                    <div className="divide-y divide-zinc-200">
                                        {maquinasConIP.map((item) => (
                                            <div key={item.maquina.id_maquina} className="bg-white p-4">
                                                <div className="mb-4 flex items-center justify-between gap-3">
                                                    <div className="min-w-0">
                                                        <p className="font-mono text-[13px] font-medium tabular-nums text-zinc-900">{item.maquina.serie}</p>
                                                        <p className="text-xs text-zinc-500">
                                                            {item.maquina.modelo_nombre || 'Sin modelo'}
                                                        </p>
                                                    </div>
                                                    <button
                                                        type="button"
                                                        onClick={() => onRemoveMaquina?.(item.maquina.id_maquina)}
                                                        aria-label={`Quitar ${item.maquina.serie} de la lista`}
                                                        title="Quitar de la lista"
                                                        className="pf-boton-icono hover:!bg-red-50 hover:!text-red-600"
                                                    >
                                                        <Trash2 aria-hidden="true" size={16} />
                                                    </button>
                                                </div>

                                                <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                                                    <div className="md:col-span-4">
                                                        <label htmlFor={`instalacion-${item.maquina.id_maquina}-area`} className="pf-label">Área de instalación <Obligatorio /></label>
                                                        <select
                                                            id={`instalacion-${item.maquina.id_maquina}-area`}
                                                            className="pf-select"
                                                            value={item.area_id || ''}
                                                            onChange={(e) => onUpdateMaquinaArea?.(item.maquina.id_maquina, Number(e.target.value))}
                                                            required
                                                        >
                                                            <option value="">Selecciona un área…</option>
                                                            {areas.map(a => (
                                                                <option key={a.id_area} value={a.id_area}>{a.area_nombre}</option>
                                                            ))}
                                                        </select>
                                                    </div>
                                                    <div className="md:col-span-4">
                                                        <label htmlFor={`instalacion-${item.maquina.id_maquina}-ip`} className="pf-label">Dirección IP <Obligatorio /></label>
                                                        <IpAddressInput
                                                            id={`instalacion-${item.maquina.id_maquina}-ip`}
                                                            value={item.ip_address}
                                                            onChange={(val) => onUpdateMaquinaIP?.(item.maquina.id_maquina, val)}
                                                            required
                                                        />
                                                    </div>
                                                    <div className="md:col-span-4">
                                                        <label htmlFor={`instalacion-${item.maquina.id_maquina}-observaciones`} className="pf-label">Observaciones</label>
                                                        <input
                                                            id={`instalacion-${item.maquina.id_maquina}-observaciones`}
                                                            type="text"
                                                            className="pf-input"
                                                            placeholder="Notas opcionales"
                                                            value={item.observaciones || ''}
                                                            onChange={(e) => onUpdateMaquinaObservaciones?.(item.maquina.id_maquina, e.target.value)}
                                                        />
                                                    </div>

                                                    <div className={colSpanRow2}>
                                                        <label htmlFor={`instalacion-${item.maquina.id_maquina}-contabilidad`} className="pf-label">Contabilidad por usuario</label>
                                                        <select
                                                            id={`instalacion-${item.maquina.id_maquina}-contabilidad`}
                                                            className="pf-select"
                                                            value={item.contabilidad_por_usuario ? 'true' : 'false'}
                                                            onChange={(e) => {
                                                                const val = e.target.value === 'true';
                                                                onUpdateMaquinaContabilidad?.(item.maquina.id_maquina, val);
                                                                // Si desactivan contabilidad por usuario, forzar acumulativo a true
                                                                if (!val) {
                                                                    onUpdateMaquinaContador?.(item.maquina.id_maquina, true);
                                                                }
                                                            }}
                                                        >
                                                            <option value="false">No</option>
                                                            <option value="true">Sí</option>
                                                        </select>
                                                    </div>
                                                    <div className={colSpanRow2}>
                                                        <label htmlFor={`instalacion-${item.maquina.id_maquina}-contador`} className="pf-label">
                                                            Contador acumulativo
                                                            {!item.contabilidad_por_usuario && (
                                                                <span className="ml-1 text-xs font-normal text-zinc-400">(obligatorio sin contabilidad por usuario)</span>
                                                            )}
                                                        </label>
                                                        <select
                                                            id={`instalacion-${item.maquina.id_maquina}-contador`}
                                                            className="pf-select"
                                                            value={item.contador_acumulativo === false ? 'false' : 'true'}
                                                            onChange={(e) => onUpdateMaquinaContador?.(item.maquina.id_maquina, e.target.value === 'true')}
                                                            disabled={!item.contabilidad_por_usuario}
                                                        >
                                                            <option value="true">Habilitado</option>
                                                            <option value="false">Deshabilitado</option>
                                                        </select>
                                                    </div>
                                                    {tieneRenta && (
                                                        <div className={colSpanRow2}>
                                                            <label htmlFor={`instalacion-${item.maquina.id_maquina}-renta`} className="pf-label">Costo de renta <Obligatorio /></label>
                                                            <div className="relative">
                                                                <SignoDolar />
                                                                <input
                                                                    id={`instalacion-${item.maquina.id_maquina}-renta`}
                                                                    type="number"
                                                                    min="0"
                                                                    step="0.01"
                                                                    className={CLASE_DINERO}
                                                                    placeholder="0.00"
                                                                    value={item.costo_renta_mensual || ''}
                                                                    onChange={(e) => onUpdateMaquinaRenta?.(item.maquina.id_maquina, Number.parseFloat(e.target.value) || 0)}
                                                                />
                                                            </div>
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    ) : (
                        <div className="space-y-5">
                            <div className="max-w-xl">
                                <label htmlFor="instalacion-maquina" className="pf-label">Máquina <Obligatorio /></label>
                                <div>
                                    <BuscadorInteligente<MaquinaSinInstalacion>
                                        inputId="instalacion-maquina"
                                        placeholder="Buscar máquina por serie o modelo"
                                        buscarFn={async (term) => {
                                            if (!term) return maquinasDisponibles;
                                            const lower = term.toLowerCase();
                                            return maquinasDisponibles.filter(m =>
                                                m.serie?.toLowerCase().includes(lower) ||
                                                m.modelo_nombre?.toLowerCase().includes(lower)
                                            );
                                        }}
                                        onSeleccionar={(maquina) => handleSelectSingleMaquina(maquina)}
                                        onClear={() => {
                                            // Creamos un dummy object con id 0 para limpiar el form
                                            const emptyMaquina = { id_maquina: 0 } as MaquinaSinInstalacion;
                                            handleSelectSingleMaquina(emptyMaquina);
                                        }}
                                        getItemKey={(m) => m.id_maquina}
                                        getItemLabel={(m) => `${m.serie} - ${m.modelo_nombre || 'Sin modelo'}`}
                                        itemsCompletos={maquinasDisponibles}
                                        initialValue={formData.maquina_id ? maquinasDisponibles.find(m => m.id_maquina === formData.maquina_id)?.serie || '' : ''}
                                        renderItem={(maquina) => (
                                            <div className="flex flex-col py-0.5">
                                                <span className="font-mono text-[13px] font-medium tabular-nums text-zinc-900">{maquina.serie}</span>
                                                <span className="text-xs text-zinc-500">{maquina.modelo_nombre || 'Sin modelo'}</span>
                                            </div>
                                        )}
                                    />
                                </div>
                            </div>

                            {formData.maquina_id > 0 && (
                                <CamposMaquinaUnica
                                    formData={formData}
                                    tieneRenta={tieneRenta}
                                    onChangeIP={onChangeIP}
                                    onChangeObservaciones={onChangeObservaciones}
                                    onChangeCostoRenta={onChangeCostoRenta}
                                    onChangeContadorAcumulativo={onChangeContadorAcumulativo}
                                    onChangeContabilidadUsuario={onChangeContabilidadUsuario}
                                />
                            )}
                        </div>
                    )}
                </Seccion>
            )}
        </div>
    );
};

export default InstalacionFormFields;