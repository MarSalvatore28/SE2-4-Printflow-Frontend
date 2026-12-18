import { useState, useEffect, useCallback, useRef } from 'react';
import { InstalacionesList } from '../components/AsignacionMaquinaList';
import { InstalacionForm } from '../pages/AsignacionMaquinaForm';
import ModalConfirmacion from '@components/Shared/ModalConfirmacion';
import BusquedaInteligenteClientes from '@app/Clientes/components/BusquedaInteligenteClientes';
import { type InstalacionActivaCliente, type RetirarInstalacionFormData } from '@models/Instalacion/Instalacion.types';
import { type ClienteParaTabla as Client } from '@models/Cliente/cliente.types';
import { fetchAllClientes } from '@services/Clientes/clientes.service';
import {
    getInstalacionesActivasByCliente,
    getTodasInstalacionesActivas,
    retirarInstalacion,
    updateInstalacion
} from '@services/Instalaciones/instalaciones.service';
import { Loader2, Plus, RotateCcw, X } from 'lucide-react';
import { Boton } from '@components/ui/Boton';
import { EncabezadoPagina } from '@components/ui/EncabezadoPagina';
import { AvisoSoloLectura } from '@components/auth/AvisoSoloLectura';
import { usePermisos } from '@hooks/usePermisos';
import { ModalEditarInstalacion } from '@app/maquina_asignacion/components/ModalEditarInstalacion';
import {
    datosEdicionDe,
    datosEdicionVacios,
    filtrarInstalaciones,
    type DatosEdicionInstalacion,
} from '@app/maquina_asignacion/utils/instalaciones';
import { CLASE_BARRA_PESTANAS, clasePestana } from '@utils/pestanas';

// Instalaciones activas de un cliente, o de todos los clientes si no se indica
// (todas en una sola consulta, en lugar de una por cliente)
const cargarInstalaciones = async (clienteId?: number): Promise<InstalacionActivaCliente[]> =>
    clienteId ? getInstalacionesActivasByCliente(clienteId) : getTodasInstalacionesActivas();

const InstalacionesPage = () => {
    // Nueva instalación, editar IP y retirar: solo admin (el operador y el auditor consultan)
    const { puedeEditarCatalogos } = usePermisos();
    const [activeTab, setActiveTab] = useState<'agregar' | 'listar'>('listar');

    const [instalaciones, setInstalaciones] = useState<InstalacionActivaCliente[]>([]);
    const [clientsList, setClientsList] = useState<Client[]>([]);
    const [formKey, setFormKey] = useState(0);

    const [filterClientId, setFilterClientId] = useState<number | null>(null);
    const [filterTerm, setFilterTerm] = useState<string>('');

    const [loading, setLoading] = useState<boolean>(false);
    // Guardar o retirar no muestra el «cargando» de la lista: así no se cierran los paneles abiertos
    const [guardando, setGuardando] = useState(false);
    // errorCarga: no se pudo leer la lista (la reemplaza); error: falló una acción (aviso arriba, la lista sigue)
    const [errorCarga, setErrorCarga] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [errorEdicion, setErrorEdicion] = useState<string | null>(null);
    const [successModal, setSuccessModal] = useState<{ isOpen: boolean; message: string }>({
        isOpen: false,
        message: ''
    });

    const [lastActionWasEdit, setLastActionWasEdit] = useState(false);

    const [modalRetirar, setModalRetirar] = useState<{
        isOpen: boolean;
        instalacion: InstalacionActivaCliente | null;
        observaciones: string;
    }>({
        isOpen: false,
        instalacion: null,
        observaciones: ''
    });

    // Fecha de retiro (por defecto hoy, en hora local)
    const hoy = () => new Date().toLocaleDateString('en-CA');
    const [fechaRetiro, setFechaRetiro] = useState<string>(hoy());

    const [modalEdit, setModalEdit] = useState<{
        isOpen: boolean;
        instalacion: InstalacionActivaCliente | null;
        editData: DatosEdicionInstalacion;
    }>({
        isOpen: false,
        instalacion: null,
        editData: datosEdicionVacios()
    });

    const fetchInstalaciones = useCallback(async (clienteId?: number) => {
        setLoading(true);
        setErrorCarga(null);
        try {
            setInstalaciones(await cargarInstalaciones(clienteId));
        } catch (err) {
            console.error('Error fetching instalaciones:', err);
            setErrorCarga('Error al cargar las instalaciones. Intenta de nuevo.');
        } finally {
            setLoading(false);
        }
    }, []);

    const fetchAllData = useCallback(async () => {
        setLoading(true);
        setErrorCarga(null);
        try {
            const clientsData = await fetchAllClientes();
            setClientsList(clientsData);
            await fetchInstalaciones();
        } catch (err) {
            console.error('Error fetching data:', err);
            setErrorCarga('Error al cargar los datos. Intenta de nuevo.');
        } finally {
            setLoading(false);
        }
    }, [fetchInstalaciones]);

    useEffect(() => {
        void fetchAllData();
    }, [fetchAllData]);

    // Cliente filtrado al volver a la lista, sin recargar cada vez que cambia el filtro
    const filtroClienteRef = useRef(filterClientId);
    useEffect(() => {
        filtroClienteRef.current = filterClientId;
    }, [filterClientId]);

    useEffect(() => {
        if (activeTab === 'listar') {
            void fetchInstalaciones(filtroClienteRef.current ?? undefined);
        }
    }, [activeTab, fetchInstalaciones]);

    const handleInstalacionSuccess = async (showSuccessModal: boolean = true, count: number = 1) => {
        setFormKey(prev => prev + 1); // Fuerza remontaje del form para limpiar estado visual
        if (showSuccessModal) {
            setSuccessModal({
                isOpen: true,
                message: count > 1
                    ? `Se crearon ${count} instalaciones exitosamente.`
                    : 'Instalación creada exitosamente.'
            });
        }
        await fetchAllData();
    };

    const handleCloseSuccessModal = async () => {
        setSuccessModal(prev => ({ ...prev, isOpen: false }));
        // Solo recargar si fue una creación, no una edición (para no colapsar los paneles)
        if (!lastActionWasEdit) {
            await fetchAllData();
        }
        setLastActionWasEdit(false);
    };

    const handleCancel = () => {
        setActiveTab('listar');
    };

    const handleEditInstalacion = (instalacion: InstalacionActivaCliente) => {
        setErrorEdicion(null);
        setModalEdit({
            isOpen: true,
            instalacion: instalacion,
            editData: datosEdicionDe(instalacion)
        });
    };

    const handleConfirmEdit = async () => {
        const { instalacion, editData } = modalEdit;

        if (!instalacion || !editData.ip_address.trim()) {
            setErrorEdicion('Ingresa una dirección IP válida.');
            return;
        }

        try {
            setGuardando(true);
            setErrorEdicion(null);

            const guardada = await updateInstalacion(instalacion.id_instalacion, editData);

            // Actualizar solo ese registro en el estado local para no colapsar los paneles
            setInstalaciones(prev => prev.map(inst =>
                inst.id_instalacion === instalacion.id_instalacion
                    ? {
                        ...inst,
                        // La IP como la guardó la API (sin ceros a la izquierda)
                        ip_address: guardada.ip_address || editData.ip_address,
                        costo_renta_mensual: editData.costo_renta_mensual,
                        contador_acumulativo: editData.contador_acumulativo,
                        contabilidad_por_usuario: editData.contabilidad_por_usuario,
                        fecha_instalacion: editData.fecha_instalacion
                    }
                    : inst
            ));

            setLastActionWasEdit(true);
            setSuccessModal({
                isOpen: true,
                message: `Instalación actualizada exitosamente`
            });

            handleCloseModalEdit();

        } catch (err: unknown) {
            const error = err as { message?: string };
            // El modal sigue abierto: el motivo se muestra dentro de él
            setErrorEdicion(error.message || 'No se pudo actualizar la instalación.');
        } finally {
            setGuardando(false);
        }
    };

    const handleCloseModalEdit = () => {
        setModalEdit(prev => ({ ...prev, isOpen: false, instalacion: null }));
    };

    const handleRetirarInstalacion = (instalacion: InstalacionActivaCliente) => {
        setFechaRetiro(hoy());
        setModalRetirar({
            isOpen: true,
            instalacion: instalacion,
            observaciones: ''
        });
    };

    const handleConfirmRetirar = async () => {
        const { instalacion, observaciones } = modalRetirar;

        if (!instalacion) return;

        try {
            setGuardando(true);
            const formData: RetirarInstalacionFormData = {
                observaciones_retiro: observaciones || undefined,
                fecha_retiro: fechaRetiro
            };

            await retirarInstalacion(instalacion.id_instalacion, formData);

            // Eliminar el registro del estado local para no colapsar los paneles
            setInstalaciones(prev =>
                prev.filter(inst => inst.id_instalacion !== instalacion.id_instalacion)
            );

            setLastActionWasEdit(true);
            setSuccessModal({
                isOpen: true,
                message: `Instalación de la máquina ${instalacion.serie} retirada exitosamente`
            });

            setModalRetirar({
                isOpen: false,
                instalacion: null,
                observaciones: ''
            });

        } catch (err: unknown) {
            const error = err as { message?: string };
            setError(error.message || 'No se pudo retirar la instalación.');
        } finally {
            setGuardando(false);
        }
    };

    const handleCloseModalRetirar = () => {
        setModalRetirar({
            isOpen: false,
            instalacion: null,
            observaciones: ''
        });
    };

    const handleSelectCliente = (cliente: Client) => {
        setFilterClientId(cliente.id_cliente);
        setFilterTerm('');
        void fetchInstalaciones(cliente.id_cliente);
    };

    const handleRefresh = () => {
        setFilterClientId(null);
        setFilterTerm('');
        void fetchInstalaciones();
    };

    const displayedInstalaciones = filtrarInstalaciones(instalaciones, filterTerm);

    // Lista: cargando, el error o las instalaciones
    const renderLista = () => {
        if (loading) {
            return (
                <div role="status" className="pf-tarjeta flex items-center justify-center gap-2 py-16 text-sm text-zinc-500">
                    <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
                    Cargando instalaciones…
                </div>
            );
        }
        if (errorCarga) {
            return (
                <div role="alert" className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
                    {errorCarga}
                </div>
            );
        }
        return (
            <InstalacionesList
                instalaciones={displayedInstalaciones}
                onEdit={puedeEditarCatalogos ? handleEditInstalacion : undefined}
                onRetirar={puedeEditarCatalogos ? handleRetirarInstalacion : undefined}
                loading={loading}
            />
        );
    };

    return (
        <div>
            <EncabezadoPagina
                titulo="Asignaciones"
                descripcion="Qué máquina está instalada en qué cliente y área, con su IP y su contrato."
                acciones={puedeEditarCatalogos && activeTab === 'listar' ? (
                    <Boton variante="primario" icono={<Plus aria-hidden="true" className="h-4 w-4" />} onClick={() => setActiveTab('agregar')}>
                        Nueva instalación
                    </Boton>
                ) : undefined}
            />
            {!puedeEditarCatalogos && <AvisoSoloLectura acciones="crear, editar o retirar instalaciones" />}

            {/* Pestañas */}
            <div className={CLASE_BARRA_PESTANAS}>
                <button
                    type="button"
                    onClick={() => setActiveTab('listar')}
                    className={clasePestana(activeTab === 'listar')}
                >
                    Listado
                </button>
                {puedeEditarCatalogos && (
                <button
                    type="button"
                    onClick={() => setActiveTab('agregar')}
                    className={clasePestana(activeTab === 'agregar')}
                >
                    Nueva instalación
                </button>
                )}
            </div>

            {/* Error de una acción: la lista sigue debajo */}
            {error && (
                <div role="alert" className="mb-4 flex items-start gap-3 rounded-md border border-red-200 bg-red-50 px-4 py-3">
                    <div className="flex-1 text-sm">
                        <p className="font-medium text-red-800">No se pudo completar la acción</p>
                        <p className="mt-0.5 text-red-700">{error}</p>
                    </div>
                    <button
                        type="button"
                        onClick={() => setError(null)}
                        aria-label="Cerrar aviso"
                        className="pf-boton-icono !h-7 !w-7 text-red-600 hover:!bg-red-100 hover:!text-red-800"
                    >
                        <X aria-hidden="true" className="h-4 w-4" />
                    </button>
                </div>
            )}

            {activeTab === 'agregar' ? (
                <InstalacionForm
                    key={formKey}
                    onSuccess={handleInstalacionSuccess}
                    onCancel={handleCancel}
                    clientesDisponibles={clientsList}
                    multipleSelection={true}
                />
            ) : (
                <div className="flex flex-col gap-4">
                    {/* Filtros */}
                    <div className="flex flex-col gap-3 md:flex-row md:items-end">
                        <div className="flex-1 w-full">
                            <label htmlFor="filtro-instalaciones-cliente" className="pf-label">
                                Filtrar por cliente
                            </label>
                            <BusquedaInteligenteClientes
                                inputId="filtro-instalaciones-cliente"
                                onSeleccionar={handleSelectCliente}
                                placeholder="Buscar por cliente"
                                itemsCompletos={clientsList}
                                onClear={() => {
                                    setFilterClientId(null);
                                    void fetchInstalaciones();
                                }}
                            />
                        </div>

                        <div className="flex-1 w-full">
                            <label htmlFor="filtro-instalaciones-texto" className="pf-label">
                                Búsqueda general
                            </label>
                            <input
                                id="filtro-instalaciones-texto"
                                type="text"
                                placeholder="Serie, modelo, área o IP"
                                value={filterTerm}
                                onChange={(e) => setFilterTerm(e.target.value)}
                                className="pf-input"
                            />
                        </div>

                        <button
                            type="button"
                            onClick={handleRefresh}
                            className="pf-boton-fantasma"
                        >
                            <RotateCcw aria-hidden="true" className="h-4 w-4" />
                            Quitar filtros
                        </button>
                    </div>

                    {/* Lista */}
                    {renderLista()}
                </div>
            )}

            {/* Modal Retirar Instalación */}
            <ModalConfirmacion
                isOpen={modalRetirar.isOpen}
                onClose={handleCloseModalRetirar}
                onConfirm={handleConfirmRetirar}
                type="delete"
                title="¿Retirar instalación?"
                message={
                    <>
                        <p>
                            ¿Seguro que quieres retirar la instalación de la máquina{' '}
                            <strong className="font-mono font-medium text-zinc-900">{modalRetirar.instalacion?.serie}</strong>?
                        </p>
                        <p className="mt-1 text-sm text-zinc-500">
                            Área: <span className="font-medium text-zinc-800">{modalRetirar.instalacion?.area_nombre}</span>
                        </p>
                        <div className="mt-4">
                            <label htmlFor="fecha_retiro" className="pf-label">
                                Fecha de retiro
                            </label>
                            <input
                                id="fecha_retiro"
                                type="date"
                                max={hoy()}
                                className="pf-input tabular-nums"
                                value={fechaRetiro}
                                onChange={(e) => setFechaRetiro(e.target.value)}
                            />
                        </div>
                        <div className="mt-4">
                            <label htmlFor="retiro-observaciones" className="pf-label">
                                Observaciones del retiro <span className="font-normal text-zinc-400">(opcional)</span>
                            </label>
                            <textarea
                                id="retiro-observaciones"
                                className="pf-input resize-none"
                                rows={3}
                                placeholder="Motivo del retiro, estado de la máquina, etc."
                                value={modalRetirar.observaciones}
                                onChange={(e) =>
                                    setModalRetirar({ ...modalRetirar, observaciones: e.target.value })
                                }
                            />
                        </div>
                    </>
                }
                confirmText="Retirar instalación"
                cancelText="Cancelar"
            />

            {modalEdit.isOpen && modalEdit.instalacion && (
                <ModalEditarInstalacion
                    instalacion={modalEdit.instalacion}
                    datos={modalEdit.editData}
                    onCambiar={(editData) => setModalEdit(prev => ({ ...prev, editData }))}
                    onCerrar={handleCloseModalEdit}
                    onGuardar={handleConfirmEdit}
                    guardando={guardando}
                    error={errorEdicion}
                />
            )}

            <ModalConfirmacion
                isOpen={successModal.isOpen}
                onClose={handleCloseSuccessModal}
                onConfirm={handleCloseSuccessModal}
                title="Éxito"
                message={successModal.message}
                type="activate"
                confirmText="Aceptar"
                showCancel={false}
            />
        </div>
    );
};

export default InstalacionesPage;