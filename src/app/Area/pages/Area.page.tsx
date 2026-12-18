import { useState, useEffect, useCallback } from 'react';
import AreaList from '@app/Area/components/AreaList';
import BusquedaInteligenteAreas from '@app/Area/components/BusquedaInteligenteAreas';
import ModalConfirmacion from '@components/Shared/ModalConfirmacion';
import ModalAdvertencia from '@components/Shared/ModalAdvertencia';
import { AvisoSoloLectura } from '@components/auth/AvisoSoloLectura';
import { usePermisos } from '@hooks/usePermisos';
import AreasFormPage from './AreasForm.page';
import { fetchAllClientes } from '@services/Clientes/clientes.service';
import { type Client } from '../../Clientes/types';
import { filtrarAreas } from '@app/Area/utils/filtrarAreas';
import { CLASE_BARRA_PESTANAS, clasePestana } from '@utils/pestanas';
import { Loader2, Plus, RotateCcw } from 'lucide-react';
import { Boton } from '@components/ui/Boton';
import { EncabezadoPagina } from '@components/ui/EncabezadoPagina';
import { Tarjeta } from '@components/ui/Tarjeta';

import {
    type Area,
    type AreaFormData,
    fetchAllAreas,
    updateArea,
    deleteArea,
    createArea,
    activarArea
} from '../types';

const INITIAL_FORM_STATE: Partial<Area> = {
    nombre: '',
    descripcion: '',
    cliente_id: undefined,
    activo: 1
};

type AccionModal = 'delete' | 'activate';

// Título, mensaje y botón del modal de desactivar o activar un área
const TEXTOS_MODAL: Record<AccionModal, { titulo: string; mensaje: (nombre?: string) => string; boton: string }> = {
    delete: {
        titulo: '¿Desactivar área?',
        mensaje: (nombre) => `¿Estás seguro de que deseas desactivar el área "${nombre}"? Podrás reactivarla después si lo necesitas; reactivar al cliente no la reactiva.`,
        boton: 'Desactivar',
    },
    activate: {
        titulo: '¿Activar área?',
        mensaje: (nombre) => `¿Deseas activar el área "${nombre}"?`,
        boton: 'Activar',
    },
};

const AreaPage = () => {
    // Crear, editar y desactivar áreas: solo admin (el operador y el auditor consultan)
    const { puedeEditarCatalogos } = usePermisos();
    const [activeTab, setActiveTab] = useState<'agregar' | 'listar'>('listar');
    const [allAreas, setAllAreas] = useState<Area[]>([]);
    const [clientsList, setClientsList] = useState<Client[]>([]);

    const [filterClientId, setFilterClientId] = useState<number | null>(null);
    const [filterAreaId, setFilterAreaId] = useState<number | null>(null);
    const [filterTerm, setFilterTerm] = useState<string>('');
    const [showInactive, setShowInactive] = useState<boolean>(false);

    const [loading, setLoading] = useState<boolean>(false);
    const [submitting, setSubmitting] = useState<boolean>(false);
    const [error, setError] = useState<string | null>(null);

    const [editingArea, setEditingArea] = useState<Area | null>(null);
    const [formData, setFormData] = useState(INITIAL_FORM_STATE);
    const [formKey, setFormKey] = useState(0);

    const [successModal, setSuccessModal] = useState<{ isOpen: boolean; message: string }>({
        isOpen: false,
        message: ''
    });

    const [warningModal, setWarningModal] = useState<{ isOpen: boolean; message: string; title?: string }>({
        isOpen: false,
        message: ''
    });

    const fetchAreas = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const data = await fetchAllAreas();
            setAllAreas(data);
        } catch (err) {
            console.error('Error fetching areas:', err);
            setError('Error al cargar la lista de áreas. Inténtalo de nuevo.');
        } finally {
            setLoading(false);
        }
    }, []);

    const fetchAreasAndClients = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const [areasData, clientsData] = await Promise.all([
                fetchAllAreas(),
                fetchAllClientes()
            ]);

            setAllAreas(areasData);
            setClientsList(clientsData);

        } catch (err) {
            console.error('Error fetching data:', err);
            setError('Error al cargar los datos. Inténtalo de nuevo.');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        void fetchAreasAndClients();
    }, [fetchAreasAndClients]);

    useEffect(() => {
        if (activeTab === 'listar') {
            void fetchAreas();
        }
    }, [activeTab, fetchAreas]);

    const handleFormChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        const esNumerico = name === 'activo' || name === 'cliente_id';
        const numero = value === '' ? undefined : Number(value);
        setFormData(prev => ({
            ...prev,
            [name]: esNumerico ? numero : value
        }));
    };

    const handleSelectCliente = (client: Client) => {
        setFormData(prev => ({
            ...prev,
            cliente_id: client.id_cliente,
            cliente_nombre: client.nombre
        }));
    };

    const handleCloseSuccessModal = () => {
        setSuccessModal(prev => ({ ...prev, isOpen: false }));

        if (editingArea) {
            setFormData(INITIAL_FORM_STATE);
            setFormKey(prev => prev + 1);
            setActiveTab('listar');
        } else {
            setFormData(prev => ({
                ...INITIAL_FORM_STATE,
                cliente_id: prev.cliente_id,
                cliente_nombre: prev.cliente_nombre
            }));
        }
        setEditingArea(null);
    };

    const handleSave = async () => {
        if (!formData.nombre?.trim() || !formData.cliente_id) {
            setWarningModal({
                isOpen: true,
                message: 'El nombre y el cliente son campos obligatorios para poder guardar el área.'
            });
            return;
        }

        setSubmitting(true);
        setError(null);

        try {
            // El estado se cambia con Activar/Desactivar en la lista (el backend valida las máquinas asignadas)
            const payload: AreaFormData = {
                nombre: formData.nombre.trim(),
                descripcion: formData.descripcion?.trim() || null,
                cliente_id: Number(formData.cliente_id)
            };

            if (editingArea?.id_area) {
                await updateArea(editingArea.id_area, payload);
            } else {
                await createArea(payload);
            }

            setSuccessModal({
                isOpen: true,
                message: editingArea ? 'Área actualizada correctamente' : 'Área agregada correctamente'
            });

        } catch (err) {
            console.error('Error saving area:', err);
            setWarningModal({
                isOpen: true,
                title: 'No se pudo guardar el área',
                message: (err instanceof Error && err.message) || 'No se pudo guardar el área.'
            });
        } finally {
            setSubmitting(false);
        }
    };

    const handleCancel = () => {
        setFormData(INITIAL_FORM_STATE);
        setFormKey(prev => prev + 1); // Limpia también el estado visual al cancelar
        setEditingArea(null);
        setActiveTab('listar');
    };

    const handleEdit = (area: Area) => {
        setEditingArea(area);
        setFormData({
            nombre: area.nombre,
            descripcion: area.descripcion || '',
            cliente_id: area.cliente_id,
            cliente_nombre: area.cliente_nombre,
            activo: area.activo
        });
        setFormKey(prev => prev + 1);
        setActiveTab('agregar');
    };

    const [modalConfig, setModalConfig] = useState<{
        isOpen: boolean;
        type: AccionModal;
        area: Area | null;
    }>({
        isOpen: false,
        type: 'delete',
        area: null
    });

    const handleToggleActive = (area: Area) => {
        const actionType = area.activo === 1 ? 'delete' : 'activate';
        setModalConfig({
            isOpen: true,
            type: actionType,
            area: area
        });
    };

    const handleDelete = (area: Area) => {
        setModalConfig({
            isOpen: true,
            type: 'delete',
            area: area
        });
    };

    const handleConfirmModal = async () => {
        const { type, area } = modalConfig;

        if (!area) return;

        try {
            if (type === 'delete') {
                await deleteArea(area.id_area);
            } else {
                await activarArea(area.id_area);
            }
            void fetchAreas();
        } catch (err) {
            console.error('Error toggling area status:', err);
            // El motivo del backend (por ejemplo, el área tiene máquinas asignadas), sin tapar la lista
            setWarningModal({
                isOpen: true,
                title: 'No se pudo cambiar el estado',
                message: (err instanceof Error && err.message) || 'No se pudo cambiar el estado del área.'
            });
        } finally {
            handleCloseModal();
        }
    };

    const handleCloseModal = () => {
        setModalConfig({
            isOpen: false,
            type: 'delete',
            area: null
        });
    };

    const handleRefresh = () => {
        setFilterClientId(null);
        setFilterAreaId(null);
        setFilterTerm('');
        void fetchAreas();
    };

    const handleEnterSearch = (termino: string) => {
        setFilterClientId(null);
        setFilterAreaId(null);
        setFilterTerm(termino.toLowerCase().trim());
    };

    const displayedAreas = filtrarAreas(allAreas, {
        mostrarInactivas: showInactive,
        areaId: filterAreaId,
        clienteId: filterClientId,
        termino: filterTerm,
    });
    const textosModal = TEXTOS_MODAL[modalConfig.type];
    // Sin permiso de edición la lista no muestra acciones
    const accionesLista = puedeEditarCatalogos
        ? { onEdit: handleEdit, onDelete: handleDelete, onToggleActive: handleToggleActive }
        : {};

    // Lista: cargando, el error o las áreas
    const renderLista = () => {
        if (loading) {
            return (
                <div role="status" className="pf-tarjeta flex items-center justify-center gap-2 py-16 text-sm text-zinc-500">
                    <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
                    Cargando áreas…
                </div>
            );
        }
        if (error) {
            return (
                <div role="alert" className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
                    {error}
                </div>
            );
        }
        return (
            <AreaList
                areas={displayedAreas}
                {...accionesLista}
            />
        );
    };

    const abrirNuevaArea = () => {
        setEditingArea(null);
        setFormData(INITIAL_FORM_STATE);
        setActiveTab('agregar');
    };

    return (
        <div>
            <EncabezadoPagina
                titulo="Áreas"
                descripcion="Los departamentos de cada cliente donde se instalan las impresoras."
                acciones={puedeEditarCatalogos && activeTab === 'listar' ? (
                    <Boton variante="primario" icono={<Plus aria-hidden="true" className="h-4 w-4" />} onClick={abrirNuevaArea}>
                        Nueva área
                    </Boton>
                ) : undefined}
            />
            {!puedeEditarCatalogos && <AvisoSoloLectura acciones="crear, editar o desactivar áreas" />}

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
                    onClick={abrirNuevaArea}
                    className={clasePestana(activeTab === 'agregar')}
                >
                    {editingArea ? 'Editar área' : 'Nueva área'}
                </button>
                )}
            </div>

            {activeTab === 'agregar' ? (
                <Tarjeta
                    titulo={editingArea ? 'Editar área' : 'Nueva área'}
                    descripcion={editingArea
                        ? 'Modifica la información del área seleccionada.'
                        : 'Ingresa los datos para registrar una nueva área y vincúlala a un cliente.'}
                    className="max-w-4xl"
                >
                    <AreasFormPage
                        key={formKey}
                        formData={formData}
                        onChange={handleFormChange}
                        onSelectCliente={handleSelectCliente}
                        onSave={handleSave}
                        onCancel={handleCancel}
                        clientesDisponibles={clientsList}
                        isSubmitting={submitting}
                        isEditing={!!editingArea}
                    />
                </Tarjeta>
            ) : (
                <div className="flex flex-col gap-4">
                    <div className="flex flex-col md:flex-row gap-3 md:items-center">
                        <div className="flex-1 w-full">
                            <label htmlFor="buscar-area" className="sr-only">
                                Buscar área
                            </label>
                            <BusquedaInteligenteAreas
                                inputId="buscar-area"
                                onSeleccionar={(a) => {
                                    setFilterAreaId(a.id_area);
                                    setFilterClientId(null);
                                    setFilterTerm('');
                                }}
                                onEnter={handleEnterSearch}
                                onSearchClick={handleEnterSearch}
                                onClear={() => {
                                    setFilterAreaId(null);
                                    setFilterClientId(null);
                                    setFilterTerm('');
                                }}
                                onInputChange={() => {
                                    if (filterAreaId || filterClientId) {
                                        setFilterAreaId(null);
                                        setFilterClientId(null);
                                    }
                                }}
                                itemsCompletos={allAreas}
                            />
                        </div>

                        <div className="flex items-center h-9 px-3 bg-white rounded-md border border-zinc-300 shadow-sm">
                            <input
                                id="showInactive"
                                type="checkbox"
                                checked={showInactive}
                                onChange={(e) => setShowInactive(e.target.checked)}
                                className="h-4 w-4 rounded border-zinc-300 accent-granate-700"
                            />
                            <label htmlFor="showInactive" className="ml-2 text-sm text-zinc-700 cursor-pointer select-none whitespace-nowrap">
                                Mostrar inactivas
                            </label>
                        </div>

                        <button
                            onClick={handleRefresh}
                            type="button"
                            className="pf-boton-fantasma"
                        >
                            <RotateCcw aria-hidden="true" className="h-4 w-4" />
                            Quitar filtros
                        </button>
                    </div>

                    {renderLista()}
                </div>
            )}

            <ModalConfirmacion
                isOpen={modalConfig.isOpen}
                onClose={handleCloseModal}
                onConfirm={handleConfirmModal}
                type={modalConfig.type}
                title={textosModal.titulo}
                message={textosModal.mensaje(modalConfig.area?.nombre)}
                confirmText={textosModal.boton}
                cancelText="Cancelar"
            />

            <ModalConfirmacion
                isOpen={successModal.isOpen}
                onClose={handleCloseSuccessModal}
                onConfirm={() => { handleCloseSuccessModal() }}
                title="Éxito"
                message={successModal.message}
                type="activate"
                confirmText="Aceptar"
                showCancel={false}
            />

            <ModalAdvertencia
                isOpen={warningModal.isOpen}
                onClose={() => setWarningModal({ isOpen: false, message: '' })}
                title={warningModal.title}
                message={warningModal.message}
            />
        </div>
    );
};

export default AreaPage;