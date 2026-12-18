import { useId, useRef } from 'react';
import { Loader2, X } from 'lucide-react';
import { type InstalacionActivaCliente } from '@models/Instalacion/Instalacion.types';
import { useDialogoAccesible } from '@hooks/useDialogoAccesible';
import { hoyIso, type DatosEdicionInstalacion } from '@app/maquina_asignacion/utils/instalaciones';

interface ModalEditarInstalacionProps {
    instalacion: InstalacionActivaCliente;
    datos: DatosEdicionInstalacion;
    onCambiar: (datos: DatosEdicionInstalacion) => void;
    onCerrar: () => void;
    onGuardar: () => void;
    guardando: boolean;
    /** Motivo de la API si no se pudo guardar: se muestra dentro del modal */
    error?: string | null;
}

// Editar IP, fecha, renta y forma de contar de una instalación activa
export const ModalEditarInstalacion = ({
    instalacion,
    datos,
    onCambiar,
    onCerrar,
    onGuardar,
    guardando,
    error = null,
}: ModalEditarInstalacionProps) => {
    const dialogoRef = useRef<HTMLDivElement>(null);
    const idTitulo = useId();
    useDialogoAccesible(true, onCerrar, dialogoRef);

    const cambiar = (cambios: Partial<DatosEdicionInstalacion>) => onCambiar({ ...datos, ...cambios });

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/40 p-4">
            <div
                ref={dialogoRef}
                role="dialog"
                aria-modal="true"
                aria-labelledby={idTitulo}
                tabIndex={-1}
                className="flex max-h-[calc(100vh-2rem)] w-full max-w-md flex-col overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-flotante focus:outline-none"
            >
                <div className="flex items-start justify-between gap-4 border-b border-zinc-200 px-5 py-4">
                    <div className="min-w-0">
                        <h3 id={idTitulo} className="text-base font-semibold text-zinc-900">Editar instalación</h3>
                        <p className="mt-0.5 text-xs text-zinc-500">
                            <span className="font-mono tabular-nums text-zinc-700">{instalacion.serie}</span>
                            {' · '}{instalacion.modelo_nombre || 'Sin modelo'}
                            {' · '}{instalacion.area_nombre}
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={onCerrar}
                        aria-label="Cerrar"
                        className="pf-boton-icono -mr-1.5 -mt-1 shrink-0"
                    >
                        <X aria-hidden="true" className="h-4 w-4" />
                    </button>
                </div>

                <div className="space-y-5 overflow-y-auto px-5 py-5">
                    {error && (
                        <div role="alert" className="rounded-md border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-800">
                            {error}
                        </div>
                    )}

                    <div>
                        <label htmlFor="editar-instalacion-ip" className="pf-label">
                            Dirección IP <span className="text-granate-700" aria-hidden="true">*</span>
                        </label>
                        <input
                            id="editar-instalacion-ip"
                            type="text"
                            value={datos.ip_address}
                            onChange={(e) => cambiar({ ip_address: e.target.value })}
                            placeholder="Ej.: 192.168.1.100"
                            className="pf-input font-mono tabular-nums"
                            pattern="^(?:[0-9]{1,3}\.){3}[0-9]{1,3}$"
                        />
                    </div>

                    <div>
                        <label htmlFor="editar-instalacion-fecha" className="pf-label">
                            Fecha de instalación
                        </label>
                        <input
                            id="editar-instalacion-fecha"
                            type="date"
                            value={datos.fecha_instalacion}
                            max={hoyIso()}
                            onChange={(e) => cambiar({ fecha_instalacion: e.target.value })}
                            className="pf-input tabular-nums"
                        />
                    </div>

                    {instalacion.renta_equipo ? (
                        <div>
                            <label htmlFor="editar-instalacion-renta" className="pf-label">
                                Costo de renta mensual ($)
                            </label>
                            <input
                                id="editar-instalacion-renta"
                                type="number"
                                min="0"
                                step="0.01"
                                value={datos.costo_renta_mensual}
                                onChange={(e) => cambiar({ costo_renta_mensual: Number(e.target.value) })}
                                className="pf-input tabular-nums"
                            />
                        </div>
                    ) : (
                        <div>
                            <p className="pf-label">Costo de renta mensual</p>
                            <p className="text-sm text-zinc-500">
                                El contrato asociado no incluye cobro por renta de equipo.
                            </p>
                        </div>
                    )}

                    <div className="flex flex-col gap-3 border-t border-zinc-200 pt-4">
                        <label className="flex items-center cursor-pointer">
                            <input
                                type="checkbox"
                                checked={datos.contabilidad_por_usuario}
                                onChange={(e) => cambiar(e.target.checked
                                    ? { contabilidad_por_usuario: true }
                                    // Sin contabilidad por usuario el contador es acumulativo, igual que al crear
                                    : { contabilidad_por_usuario: false, contador_acumulativo: true })}
                                className="h-4 w-4 rounded border-zinc-300 accent-granate-700 cursor-pointer"
                            />
                            <span className="ml-2.5 text-sm text-zinc-800">Contabilidad por usuario</span>
                        </label>

                        <label className={`flex items-center ${datos.contabilidad_por_usuario ? 'cursor-pointer' : 'cursor-not-allowed opacity-60'}`}>
                            <input
                                type="checkbox"
                                checked={datos.contador_acumulativo}
                                disabled={!datos.contabilidad_por_usuario}
                                onChange={(e) => cambiar({ contador_acumulativo: e.target.checked })}
                                className="h-4 w-4 rounded border-zinc-300 accent-granate-700 cursor-pointer disabled:cursor-not-allowed"
                            />
                            <span className="ml-2.5 text-sm text-zinc-800">
                                Contador acumulativo{!datos.contabilidad_por_usuario && <span className="text-zinc-500"> (obligatorio sin contabilidad por usuario)</span>}
                            </span>
                        </label>
                    </div>
                </div>

                <div className="flex flex-col-reverse gap-2 border-t border-zinc-200 bg-zinc-50/60 px-5 py-4 sm:flex-row sm:justify-end">
                    <button
                        type="button"
                        onClick={onCerrar}
                        className="pf-boton-secundario"
                    >
                        Cancelar
                    </button>
                    <button
                        type="button"
                        onClick={onGuardar}
                        className="pf-boton-primario"
                        disabled={guardando || !datos.ip_address.trim()}
                        aria-busy={guardando || undefined}
                    >
                        {guardando && <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />}
                        {guardando ? 'Guardando…' : 'Guardar cambios'}
                    </button>
                </div>
            </div>
        </div>
    );
};
