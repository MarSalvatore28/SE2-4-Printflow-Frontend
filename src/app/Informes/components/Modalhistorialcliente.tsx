import { X, History, Calendar, ArrowRight, Loader2 } from 'lucide-react';
import { EstadoVacio } from '@components/ui/EstadoVacio';
import { useEffect, useState } from 'react';
import { getHistorialCliente } from '@services/Clientes/clientes.service';
import type {
    HistorialData,
    CambioDetalle,
    ModalHistorialClienteProps
} from '@models/Cliente/Historialcliente.types';

export const ModalHistorialCliente: React.FC<ModalHistorialClienteProps> = ({
    clienteId,
    isOpen,
    onClose,
    clienteNombre
}) => {
    const [historial, setHistorial] = useState<HistorialData[]>([]);
    const [loading, setLoading] = useState<boolean>(false);

    useEffect(() => {
        if (!isOpen || !clienteId) return;

        const cargarHistorialCompleto = async () => {
            setLoading(true);
            try {
                const data = await getHistorialCliente(clienteId);
                setHistorial(data);
            } catch (error) {
                console.error('Error al cargar historial completo:', error);
            } finally {
                setLoading(false);
            }
        };

        void cargarHistorialCompleto();
    }, [isOpen, clienteId]);

    const formatearFecha = (fecha: string): string => {
        return new Date(fecha).toLocaleString('es-EC', { timeZone: 'America/Guayaquil',
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    const renderCambio = (cambio: HistorialData, index: number) => {
        const cambios: CambioDetalle[] = [];

        if (cambio.cambio_nombre) {
            cambios.push({
                campo: 'Nombre',
                anterior: cambio.nombre_anterior,
                actual: cambio.nombre_actual
            });
        }

        if (cambio.cambio_razon_social) {
            cambios.push({
                campo: 'Razón social',
                anterior: cambio.razon_social_anterior || 'Sin especificar',
                actual: cambio.razon_social_actual || 'Sin especificar'
            });
        }

        if (cambio.cambio_ruc) {
            cambios.push({
                campo: 'RUC',
                anterior: cambio.ruc_anterior,
                actual: cambio.ruc_actual
            });
        }

        return (
            <li key={index} className="relative pl-6">
                <span aria-hidden="true" className="absolute left-0 top-1.5 h-2 w-2 rounded-full bg-zinc-300 ring-4 ring-white" />
                <div className="mb-2 flex items-center gap-1.5 text-xs text-zinc-500 tabular-nums">
                    <Calendar aria-hidden="true" className="h-3.5 w-3.5" />
                    {formatearFecha(cambio.fecha_cambio)}
                </div>

                <dl className="divide-y divide-zinc-100 rounded-md border border-zinc-200">
                    {cambios.map((c) => (
                        <div key={c.campo} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2.5 text-sm">
                            <dt className="w-28 flex-shrink-0 text-xs font-medium text-zinc-500">
                                {c.campo}
                            </dt>
                            <dd className="flex min-w-0 flex-1 items-center gap-2">
                                <span className="text-zinc-500 line-through">
                                    {c.anterior}
                                </span>
                                <ArrowRight aria-hidden="true" className="h-3.5 w-3.5 flex-shrink-0 text-zinc-400" />
                                <span className="font-medium text-zinc-900">
                                    {c.actual}
                                </span>
                            </dd>
                        </div>
                    ))}
                </dl>
            </li>
        );
    };

    if (!isOpen) return null;

    // Contenido: cargando, sin cambios o la lista del historial
    const renderContenido = () => {
        if (loading) {
            return (
                <div role="status" className="flex items-center justify-center gap-2 py-12 text-sm text-zinc-500">
                    <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
                    Cargando historial…
                </div>
            );
        }
        if (historial.length === 0) {
            return <EstadoVacio icono={History} titulo="No hay cambios registrados" />;
        }
        return (
            <ol className="relative space-y-5 before:absolute before:left-[3px] before:top-2 before:bottom-2 before:w-px before:bg-zinc-200">
                {historial.map((cambio, index) => renderCambio(cambio, index))}
            </ol>
        );
    };

    return (
        <div className="fixed inset-0 bg-zinc-950/40 flex items-center justify-center z-50 p-4">
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="titulo-historial-cliente"
                className="bg-white rounded-xl border border-zinc-200 shadow-flotante max-w-3xl w-full max-h-[90vh] flex flex-col"
            >
                {/* Encabezado */}
                <div className="flex items-start justify-between gap-4 px-5 py-4 border-b border-zinc-200">
                    <div className="min-w-0">
                        <h2 id="titulo-historial-cliente" className="text-base font-semibold text-zinc-900">
                            Historial de cambios
                        </h2>
                        <p className="text-sm text-zinc-500 mt-0.5">
                            Cliente: <span className="font-medium text-zinc-800">{clienteNombre}</span>
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="pf-boton-icono -mr-1.5"
                        aria-label="Cerrar"
                    >
                        <X aria-hidden="true" className="h-4 w-4" />
                    </button>
                </div>

                {/* Contenido */}
                <div className="flex-1 overflow-y-auto px-5 py-5">
                    {renderContenido()}
                </div>

                {/* Pie */}
                <div className="flex items-center justify-between gap-4 border-t border-zinc-200 bg-zinc-50 px-5 py-3 rounded-b-xl">
                    <span className="text-xs text-zinc-500 tabular-nums">
                        Total de cambios: <span className="font-medium text-zinc-800">{historial.length}</span>
                    </span>
                    <button
                        type="button"
                        onClick={onClose}
                        className="pf-boton-secundario"
                    >
                        Cerrar
                    </button>
                </div>
            </div>
        </div>
    );
};
