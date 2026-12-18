import React, { useState, useEffect } from 'react';
import { InstalacionFormFields, type MaquinaConIP } from '@app/maquina_asignacion/components/AsignacionMaquinaDetailsFields';
import InstalacionFormAction from '@app/maquina_asignacion/components/AsignacionMaquinaFormAction';
import { type InstalacionFormData, type MaquinaSinInstalacion } from '@models/Instalacion/Instalacion.types';
import { type Client } from '@models/Cliente/cliente.types';
import { createInstalacion } from '@services/Instalaciones/instalaciones.service';
import { Tarjeta } from '@components/ui/Tarjeta';
import ModalConfirmacion from '@components/Shared/ModalConfirmacion';
import {
    datosDeFormulario,
    datosDeMaquina,
    detallesDeErrores,
    mensajeDeError,
    puedeEnviarInstalacion,
    validarFormularioInstalacion,
} from '@app/maquina_asignacion/utils/formularioInstalacion';
import { etiquetaMaquina, fechaCorta, hoyIso } from '@app/maquina_asignacion/utils/instalaciones';

type DetalleModal = Array<{ label: string, text: string }>;

// Crea una instalación por máquina, sin detenerse si alguna falla
const crearInstalaciones = async (
    maquinas: MaquinaConIP[],
    datos: InstalacionFormData,
    onProgreso: (actual: number) => void,
) => {
    const errores: Array<{ maquina: string; error: string }> = [];
    const instaladas: number[] = [];
    for (let i = 0; i < maquinas.length; i++) {
        const item = maquinas[i];
        try {
            await createInstalacion(datosDeMaquina(item, datos)); // NOSONAR: de a una, en orden, para mostrar el avance (n de total) sin cargar la API
            instaladas.push(item.maquina.id_maquina);
            onProgreso(i + 1);
        } catch (err: unknown) {
            errores.push({ maquina: item.maquina.serie, error: mensajeDeError(err, 'Error desconocido') });
        }
    }
    return { instaladas, errores };
};

// Un dato del resumen: rótulo pequeño y el valor debajo
const DatoResumen = ({ rotulo, valor, ancho = false }: { rotulo: string; valor: React.ReactNode; ancho?: boolean }) => (
    <div className={ancho ? 'md:col-span-2' : ''}>
        <dt className="text-xs text-zinc-500">{rotulo}</dt>
        <dd className="mt-0.5 font-medium text-zinc-900">{valor}</dd>
    </div>
);

const ResumenInstalacion = ({
    multipleSelection,
    maquinasConIP,
    formData,
    selectedNames,
}: {
    multipleSelection: boolean;
    maquinasConIP: MaquinaConIP[];
    formData: InstalacionFormData;
    selectedNames: { cliente: string; area: string; contrato: string; maquina: string };
}) => (
    <div className="mt-6 border-t border-zinc-200 pt-6">
        <h3 className="text-sm font-semibold text-zinc-900">
            {multipleSelection && maquinasConIP.length > 1 ? 'Resumen de las instalaciones' : 'Resumen de la instalación'}
        </h3>
        <p className="mt-0.5 text-xs text-zinc-500">Revisa los datos antes de crear.</p>
        <dl className="mt-4 grid grid-cols-1 gap-x-5 gap-y-3 rounded-md border border-zinc-200 bg-zinc-50/60 p-4 text-sm md:grid-cols-2">
            {multipleSelection ? (
                <DatoResumen ancho rotulo="Máquinas a instalar" valor={<><span className="tabular-nums">{maquinasConIP.length}</span> <span className="font-normal text-zinc-500">(cada una con su área)</span></>} />
            ) : (
                <>
                    <DatoResumen rotulo="Máquina" valor={selectedNames.maquina} />
                    <DatoResumen rotulo="Área" valor={selectedNames.area} />
                </>
            )}
            <DatoResumen ancho rotulo="Cliente" valor={selectedNames.cliente} />
            <DatoResumen ancho rotulo="Contrato" valor={selectedNames.contrato} />
            <DatoResumen ancho rotulo="Fecha de instalación" valor={<span className="tabular-nums">{fechaCorta(formData.fecha_instalacion)}</span>} />
        </dl>
    </div>
);

const etiquetaEnviar = (multiple: boolean, cantidad: number) => {
    if (!multiple || cantidad === 0) return 'Crear instalación';
    return `Crear ${cantidad} ${cantidad === 1 ? 'instalación' : 'instalaciones'}`;
};

interface InstalacionFormProps {
    onSuccess: (showSuccessModal?: boolean, count?: number) => void;
    onCancel: () => void;
    clientesDisponibles: Client[];
    multipleSelection?: boolean;
}

export const InstalacionForm: React.FC<InstalacionFormProps> = ({
    onSuccess,
    onCancel,
    clientesDisponibles,
    multipleSelection = false
}) => {
    const [formData, setFormData] = useState<InstalacionFormData>({
        maquina_id: 0,
        area_id: 0,
        contrato_id: 0,
        ip_address: '',
        observaciones: '',
        contador_acumulativo: true,
        contabilidad_por_usuario: false,
        costo_renta_mensual: 0,
        fecha_instalacion: hoyIso()
    });

    const [selectedClienteId, setSelectedClienteId] = useState<number | undefined>(undefined);
    const [maquinasConIP, setMaquinasConIP] = useState<MaquinaConIP[]>([]);
    const [submitting, setSubmitting] = useState(false);

    const [modalConfig, setModalConfig] = useState<{
        isOpen: boolean;
        title: string;
        message: React.ReactNode | string;
        type: 'warning' | 'activate' | 'delete' | 'info';
    }>({
        isOpen: false,
        title: '',
        message: '',
        type: 'warning'
    });

    const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});
    // Máquinas que ya se instalaron en un envío parcial: dejan de ofrecerse
    const [yaInstaladas, setYaInstaladas] = useState<number[]>([]);
    const [creationProgress, setCreationProgress] = useState({ current: 0, total: 0 });

    const [selectedNames, setSelectedNames] = useState({
        cliente: '',
        area: '',
        contrato: '',
        maquina: ''
    });

    const resetForm = () => {
        setFormData({
            maquina_id: 0,
            area_id: 0,
            contrato_id: 0,
            ip_address: '',
            observaciones: '',
            contador_acumulativo: true,
            contabilidad_por_usuario: false,
            costo_renta_mensual: 0,
            fecha_instalacion: hoyIso()
        });
        setSelectedClienteId(undefined);
        setMaquinasConIP([]);
        setSelectedNames({ cliente: '', area: '', contrato: '', maquina: '' });
        setValidationErrors({});
    };

    useEffect(() => {
        if (selectedClienteId) {
            setFormData(prev => ({
                ...prev,
                area_id: 0,
                contrato_id: 0,
                maquina_id: 0,
                ip_address: '',
                observaciones: '',
                contador_acumulativo: true,
                contabilidad_por_usuario: false,
                costo_renta_mensual: 0,
                fecha_instalacion: hoyIso()
            }));
            setMaquinasConIP([]);
            setSelectedNames(prev => ({ ...prev, area: '', contrato: '', maquina: '' }));
        }
    }, [selectedClienteId]);

    const mostrarModal = (
        title: string,
        message: string,
        type: 'warning' | 'activate' | 'delete' | 'info' = 'warning',
        details?: DetalleModal
    ) => {
        let modalContent: React.ReactNode = message;

        if (details && details.length > 0) {
            modalContent = (
                <div className="text-left">
                    <p className="mb-3">{message}</p>
                    <div className="rounded-md border border-zinc-200 bg-zinc-50/60 p-3.5">
                        <h4 className="mb-2 text-xs font-medium text-zinc-500">Detalles a corregir</h4>
                        <ul className="space-y-2">
                            {details.map((item, idx) => (
                                <li key={idx} className="flex flex-col gap-0.5 border-b border-zinc-200/70 pb-2 text-sm last:border-0 last:pb-0 sm:flex-row sm:items-baseline sm:gap-2">
                                    <span className="shrink-0 font-medium text-zinc-900">{item.label}:</span>
                                    <span className="text-zinc-600">{item.text}</span>
                                </li>
                            ))}
                        </ul>
                    </div>
                </div>
            );
        }

        setModalConfig({ isOpen: true, title, message: modalContent, type });
    };

    const handleCloseModal = () => setModalConfig(prev => ({ ...prev, isOpen: false }));

    const handleSelectCliente = (cliente: Client) => {
        setSelectedClienteId(cliente.id_cliente);
        setSelectedNames(prev => ({ ...prev, cliente: cliente.nombre }));
        setValidationErrors({});
    };

    const handleSelectArea = (areaId: number, areaName?: string) => {
        setFormData(prev => ({ ...prev, area_id: areaId }));
        if (areaName) setSelectedNames(prev => ({ ...prev, area: areaName }));
        setValidationErrors({});
    };

    const handleSelectContrato = (contratoId: number, contratoDesc?: string) => {
        setFormData(prev => ({ ...prev, contrato_id: contratoId }));
        if (contratoDesc) setSelectedNames(prev => ({ ...prev, contrato: contratoDesc }));
        setValidationErrors({});
    };

    const handleSelectMaquina = (maquina: MaquinaSinInstalacion) => {
        setFormData(prev => ({ ...prev, maquina_id: maquina.id_maquina }));
        setSelectedNames(prev => ({ ...prev, maquina: etiquetaMaquina(maquina) }));
        setValidationErrors({});
    };

    const handleAddMaquina = (maquina: MaquinaSinInstalacion) => {
        setMaquinasConIP(prev => [...prev, {
            maquina,
            ip_address: '',
            observaciones: '',
            fecha_instalacion: hoyIso(),
            costo_renta_mensual: 0,
            contador_acumulativo: true,
            contabilidad_por_usuario: false,
            area_id: 0
        }]);
        setValidationErrors({});
    };

    const handleRemoveMaquina = (maquinaId: number) => {
        setMaquinasConIP(prev => prev.filter(item => item.maquina.id_maquina !== maquinaId));
    };

    const handleUpdateMaquinaIP = (maquinaId: number, ip: string) => {
        setMaquinasConIP(prev => prev.map(item => item.maquina.id_maquina === maquinaId ? { ...item, ip_address: ip } : item));
    };

    const handleUpdateMaquinaObservaciones = (maquinaId: number, obs: string) => {
        setMaquinasConIP(prev => prev.map(item => item.maquina.id_maquina === maquinaId ? { ...item, observaciones: obs } : item));
    };

    const handleUpdateMaquinaRenta = (maquinaId: number, costo: number) => {
        setMaquinasConIP(prev => prev.map(item => item.maquina.id_maquina === maquinaId ? { ...item, costo_renta_mensual: costo } : item));
    };

    const handleUpdateMaquinaContador = (maquinaId: number, val: boolean) => {
        setMaquinasConIP(prev => prev.map(item => item.maquina.id_maquina === maquinaId ? { ...item, contador_acumulativo: val } : item));
    };

    const handleUpdateMaquinaContabilidad = (maquinaId: number, val: boolean) => {
        setMaquinasConIP(prev => prev.map(item => item.maquina.id_maquina === maquinaId ? { ...item, contabilidad_por_usuario: val } : item));
    };

    const handleUpdateMaquinaArea = (maquinaId: number, areaId: number) => {
        setMaquinasConIP(prev => prev.map(item => item.maquina.id_maquina === maquinaId ? { ...item, area_id: areaId } : item));
    };

    const handleChangeCostoRenta = (costo: number) => setFormData(prev => ({ ...prev, costo_renta_mensual: costo }));
    const handleChangeContadorAcumulativo = (val: boolean) => setFormData(prev => ({ ...prev, contador_acumulativo: val }));
    const handleChangeContabilidadUsuario = (val: boolean) => setFormData(prev => ({ ...prev, contabilidad_por_usuario: val }));
    const handleChangeObservaciones = (obs: string) => setFormData(prev => ({ ...prev, observaciones: obs }));

    const handleChangeIP = (ip: string) => {
        setFormData(prev => ({ ...prev, ip_address: ip }));
        if (validationErrors.ip_address) {
            setValidationErrors(prev => {
                const newErrors = { ...prev };
                delete newErrors.ip_address;
                return newErrors;
            });
        }
    };

    const validateForm = (): boolean => {
        const errors = validarFormularioInstalacion({
            clienteId: selectedClienteId,
            datos: formData,
            multiple: multipleSelection,
            maquinas: maquinasConIP,
            hoy: hoyIso(),
        });

        setValidationErrors(errors);

        if (Object.keys(errors).length > 0) {
            mostrarModal('Formulario incompleto', 'Revisa estos campos antes de guardar:', 'warning', detallesDeErrores(errors));
            return false;
        }
        return true;
    };

    const crearVarias = async () => {
        const total = maquinasConIP.length;
        setCreationProgress({ current: 0, total });
        const { instaladas, errores } = await crearInstalaciones(maquinasConIP, formData, (actual) =>
            setCreationProgress({ current: actual, total })
        );

        if (errores.length === 0) {
            resetForm();
            onSuccess(true, instaladas.length);
            return;
        }
        const details = errores.map(e => ({ label: `Serie ${e.maquina}`, text: e.error }));
        if (instaladas.length > 0) {
            // Antes se reiniciaba el formulario y el aviso se perdía. Ahora quedan solo las que
            // fallaron, con sus datos, para corregirlas y volver a enviar.
            setMaquinasConIP(prev => prev.filter(item => !instaladas.includes(item.maquina.id_maquina)));
            setYaInstaladas(prev => [...prev, ...instaladas]);
            const cuantas = instaladas.length === 1 ? 'Se instaló 1 máquina' : `Se instalaron ${instaladas.length} máquinas`;
            mostrarModal('Instalación parcial', `${cuantas}. Las que fallaron siguen en la lista para corregirlas:`, 'warning', details);
        } else {
            mostrarModal('Error de instalación', 'No se pudo completar la instalación. Revisa los errores:', 'warning', details);
        }
    };

    const handleSubmit = async () => {
        if (!validateForm()) return;

        try {
            setSubmitting(true);

            if (multipleSelection && maquinasConIP.length > 0) {
                await crearVarias();
            } else {
                await createInstalacion(datosDeFormulario(formData));
                resetForm();
                onSuccess(true);
            }

        } catch (err: unknown) {
            mostrarModal('Error inesperado', mensajeDeError(err, 'Ocurrió un error al procesar la solicitud.'), 'warning');
        } finally {
            setSubmitting(false);
            setCreationProgress({ current: 0, total: 0 });
        }
    };

    const canSubmit = !submitting && puedeEnviarInstalacion({
        clienteId: selectedClienteId,
        datos: formData,
        multiple: multipleSelection,
        maquinas: maquinasConIP,
    });
    const hayResumen = formData.contrato_id > 0 &&
        (multipleSelection ? maquinasConIP.length > 0 : formData.maquina_id > 0 && formData.area_id > 0);

    return (
        <Tarjeta
            titulo={`Nueva instalación${multipleSelection ? ' (múltiple)' : ''}`}
            descripcion={multipleSelection ? 'Agrega varias máquinas, cada una con su dirección IP y su área.' : 'Instala una máquina en el área de un cliente con un contrato específico.'}
            className="relative max-w-5xl"
        >
            <ModalConfirmacion
                isOpen={modalConfig.isOpen}
                onClose={handleCloseModal}
                onConfirm={handleCloseModal}
                title={modalConfig.title}
                message={modalConfig.message}
                type={modalConfig.type}
                confirmText="Entendido"
                showCancel={false}
            />

            {submitting && creationProgress.total > 0 && (
                <div role="status" className="mb-5 rounded-md border border-zinc-200 bg-zinc-50 px-4 py-3">
                    <div className="mb-2 flex items-center justify-between">
                        <p className="text-sm font-medium text-zinc-800">Creando instalaciones…</p>
                        <span className="text-sm font-medium tabular-nums text-zinc-600">{creationProgress.current} / {creationProgress.total}</span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-200">
                        <div className="h-full rounded-full bg-granate-700 transition-all duration-500 ease-out" style={{ width: `${(creationProgress.current / creationProgress.total) * 100}%` }} />
                    </div>
                </div>
            )}

            <div>
                <InstalacionFormFields
                    formData={formData}
                    onSelectCliente={handleSelectCliente}
                    onSelectArea={handleSelectArea}
                    onSelectContrato={handleSelectContrato}
                    onSelectMaquina={handleSelectMaquina}
                    onChangeIP={handleChangeIP}
                    onChangeFecha={(val) => setFormData(prev => ({ ...prev, fecha_instalacion: val }))}
                    onChangeObservaciones={handleChangeObservaciones}
                    onChangeCostoRenta={handleChangeCostoRenta}
                    onChangeContadorAcumulativo={handleChangeContadorAcumulativo}
                    onChangeContabilidadUsuario={handleChangeContabilidadUsuario}
                    allClients={clientesDisponibles}
                    multipleSelection={multipleSelection}
                    maquinasConIP={maquinasConIP}
                    onAddMaquina={handleAddMaquina}
                    onRemoveMaquina={handleRemoveMaquina}
                    onUpdateMaquinaIP={handleUpdateMaquinaIP}
                    onUpdateMaquinaObservaciones={handleUpdateMaquinaObservaciones}
                    onUpdateMaquinaRenta={handleUpdateMaquinaRenta}
                    onUpdateMaquinaContador={handleUpdateMaquinaContador}
                    onUpdateMaquinaContabilidad={handleUpdateMaquinaContabilidad}
                    onUpdateMaquinaArea={handleUpdateMaquinaArea}
                    excluirMaquinas={yaInstaladas}
                />
            </div>

            {hayResumen && (
                <ResumenInstalacion
                    multipleSelection={multipleSelection}
                    maquinasConIP={maquinasConIP}
                    formData={formData}
                    selectedNames={selectedNames}
                />
            )}

            <InstalacionFormAction
                onSave={handleSubmit}
                onCancel={onCancel}
                isSubmitting={submitting}
                isDisabled={!canSubmit}
                submitLabel={etiquetaEnviar(multipleSelection, maquinasConIP.length)}
                loadingLabel={creationProgress.total > 0 ? `Creando ${creationProgress.current}/${creationProgress.total}…` : 'Creando instalación…'}
            />
        </Tarjeta>
    );
};

export default InstalacionForm;