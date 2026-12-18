import { useEffect, useState } from 'react';
import { ArrowRight, History, X } from 'lucide-react';
import { ModalHistorialCliente } from '@app/Informes/components/Modalhistorialcliente';
import { tieneHistorial, getUltimoCambio } from '@services/Clientes/clientes.service';
import type { 
    HistorialData, 
    CambioDetalle, 
    AlertaHistorialClienteProps
} from '@models/Cliente/Historialcliente.types';

export const AlertaHistorialCliente: React.FC<AlertaHistorialClienteProps> = ({ 
    clienteId, 
    periodo = null, 
    clienteNombre 
}) => {
    const [historial, setHistorial] = useState<HistorialData | null>(null);
    const [loading, setLoading] = useState<boolean>(false);
    const [mostrar, setMostrar] = useState<boolean>(true);
    const [modalAbierto, setModalAbierto] = useState<boolean>(false);

    useEffect(() => {
        if (!clienteId || !mostrar) return;

        const cargarHistorial = async () => {
            setLoading(true);
            try {
                const tiene = await tieneHistorial(clienteId);

                if (tiene) {
                    const ultimoCambio = await getUltimoCambio(clienteId);

                    if (ultimoCambio) {
                        setHistorial(ultimoCambio);
                    }
                } else {
                    setHistorial(null);
                }
            } catch (error) {
                console.error('Error al cargar historial:', error);
            } finally {
                setLoading(false);
            }
        };

        void cargarHistorial();
    }, [clienteId, mostrar]);

    const abrirModal = () => {
        setModalAbierto(true);
    };

    const formatearFecha = (fecha: string): string => {
        return new Date(fecha).toLocaleDateString('es-EC', { timeZone: 'America/Guayaquil',
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
    };

    const obtenerCambios = (): CambioDetalle[] => {
        if (!historial) return [];
        
        const cambios: CambioDetalle[] = [];
        
        if (historial.cambio_nombre) {
            cambios.push({
                campo: 'Nombre',
                anterior: historial.nombre_anterior,
                actual: historial.nombre_actual
            });
        }
        
        if (historial.cambio_razon_social) {
            cambios.push({
                campo: 'Razón social',
                anterior: historial.razon_social_anterior || 'Sin especificar',
                actual: historial.razon_social_actual || 'Sin especificar'
            });
        }
        
        if (historial.cambio_ruc) {
            cambios.push({
                campo: 'RUC',
                anterior: historial.ruc_anterior,
                actual: historial.ruc_actual
            });
        }
        
        return cambios;
    };

    if (loading) {
        return null;
    }

    if (!historial || !mostrar) return null;

    const cambios = obtenerCambios();

    return (
        <div className="mb-6 rounded-lg border border-amber-200 bg-amber-50/60 px-4 py-3 animate-fadeIn">
            <div className="flex items-start gap-3">
                <History aria-hidden="true" className="h-4 w-4 flex-shrink-0 text-amber-700 mt-0.5" />

                <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                        <div>
                            <h4 className="text-sm font-medium text-zinc-900">
                                Este cliente tiene cambios registrados
                            </h4>
                            <p className="mt-0.5 text-xs text-zinc-600">
                                Última actualización: <span className="font-medium text-zinc-800">{formatearFecha(historial.fecha_cambio)}</span>
                                {periodo && (
                                    <span className="block mt-0.5">
                                        Al momento de generar este reporte, el cliente podría haber tenido otro nombre.
                                    </span>
                                )}
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={() => setMostrar(false)}
                            className="pf-boton-icono -mr-1.5 -mt-1 h-7 w-7"
                            aria-label="Cerrar alerta"
                        >
                            <X aria-hidden="true" className="h-4 w-4" />
                        </button>
                    </div>

                    <dl className="mt-3 divide-y divide-amber-100 rounded-md border border-amber-200 bg-white">
                        {cambios.map((cambio) => (
                            <div
                                key={cambio.campo}
                                className="flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2 text-xs"
                            >
                                <dt className="w-24 flex-shrink-0 font-medium text-zinc-700">
                                    {cambio.campo}
                                </dt>
                                <dd className="flex min-w-0 items-center gap-2">
                                    <span className="text-zinc-500 line-through">
                                        {cambio.anterior}
                                    </span>
                                    <ArrowRight aria-hidden="true" className="h-3 w-3 flex-shrink-0 text-zinc-400" />
                                    <span className="font-medium text-zinc-900">
                                        {cambio.actual}
                                    </span>
                                </dd>
                            </div>
                        ))}
                    </dl>

                    <button
                        type="button"
                        onClick={abrirModal}
                        className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-zinc-700 hover:text-zinc-900 hover:underline"
                    >
                        Ver historial completo
                        <ArrowRight aria-hidden="true" className="h-3 w-3" />
                    </button>
                </div>
            </div>

            {/* Modal de historial completo */}
            <ModalHistorialCliente
                clienteId={clienteId}
                isOpen={modalAbierto}
                onClose={() => setModalAbierto(false)}
                clienteNombre={clienteNombre || historial?.nombre_actual}
            />
        </div>
    );
};