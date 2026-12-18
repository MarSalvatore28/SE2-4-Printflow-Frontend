import React, { useEffect, useRef, useState } from 'react';
import { Loader2, Printer, X } from 'lucide-react';
import type { ClienteParaTabla, ClienteCompleto } from '@models/Cliente/cliente.types';
import { getClienteCompleto, getContratosByCliente, getInstalacionesByCliente, getClienteById } from '@services/Clientes/clientes.service';
import { useDialogoAccesible } from '@hooks/useDialogoAccesible';
import { etiquetaFacturacion } from '@app/Clientes/utils/formularioCliente';
import { Boton } from '@components/ui/Boton';
import { Etiqueta } from '@components/ui/Etiqueta';

interface DetalleClienteModalProps {
    cliente: ClienteParaTabla;
    onClose: () => void;
}

type ContratoCliente = NonNullable<ClienteCompleto['contratos']>[number];
type InstalacionCliente = NonNullable<ClienteCompleto['instalaciones_activas']>[number];

// El contrato activo, o el primero si ninguno está activo
const contratoVigente = (contratos?: ContratoCliente[]) =>
    contratos?.find(c => c.activo) || contratos?.[0] || null;

const formatFecha = (fechaStr?: string) => {
    if (!fechaStr) return '—';
    const partes = fechaStr.split('T')[0].split('-');
    if (partes.length === 3) {
        return `${partes[2]}/${partes[1]}/${partes[0]}`;
    }
    return fechaStr;
};

// Un dato del resumen: rótulo a la izquierda, valor a la derecha
const Dato = ({ etiqueta, children }: { etiqueta: string; children: React.ReactNode }) => (
    <div className="flex items-center justify-between gap-4 py-2 text-sm">
        <dt className="text-zinc-500">{etiqueta}</dt>
        <dd className="text-right font-medium text-zinc-900">{children}</dd>
    </div>
);

// «Sí / No» del resumen (software de control y renta)
const SiNo = ({ activo }: { activo?: boolean }) => (
    <Etiqueta tono={activo ? 'exito' : 'neutro'} punto>{activo ? 'Sí' : 'No'}</Etiqueta>
);

const TituloSeccion = ({ children }: { children: React.ReactNode }) => (
    <h4 className="mb-2 text-sm font-semibold text-zinc-900">{children}</h4>
);

const TablaContrato = ({ contrato }: { contrato: ContratoCliente }) => (
    <div className="pf-tarjeta mb-6 overflow-hidden">
        <table className="pf-tabla">
            <thead>
                <tr>
                    <th scope="col">Concepto</th>
                    <th scope="col" className="text-right">B/N</th>
                    <th scope="col" className="text-right">Color</th>
                </tr>
            </thead>
            <tbody>
                <tr>
                    <th scope="row" className="h-11 border-b border-zinc-100 px-4 text-left font-medium text-zinc-900">Impresiones incluidas</th>
                    <td className="text-right tabular-nums">{contrato.impresiones_bn_incluidas?.toLocaleString() ?? '—'}</td>
                    <td className="text-right tabular-nums">{contrato.impresiones_color_incluidas?.toLocaleString() ?? '—'}</td>
                </tr>
                <tr>
                    <th scope="row" className="h-11 border-b border-zinc-100 px-4 text-left font-medium text-zinc-900">Costo por impresión</th>
                    <td className="text-right tabular-nums">${Number(contrato.costo_impresion_bn || 0).toFixed(4)}</td>
                    <td className="text-right tabular-nums">${Number(contrato.costo_impresion_color || 0).toFixed(4)}</td>
                </tr>
                <tr>
                    <th scope="row" className="h-11 px-4 text-left font-medium text-zinc-900">Costo excedente</th>
                    <td className="text-right tabular-nums">${Number(contrato.costo_excedente_impresion_bn || 0).toFixed(4)}</td>
                    <td className="text-right tabular-nums">${Number(contrato.costo_excedente_impresion_color || 0).toFixed(4)}</td>
                </tr>
            </tbody>
        </table>
    </div>
);

const ListaInstalaciones = ({ instalaciones }: { instalaciones?: InstalacionCliente[] }) => {
    if (!instalaciones || instalaciones.length === 0) {
        return <p className="rounded-lg border border-dashed border-zinc-200 px-4 py-6 text-center text-sm text-zinc-500">No hay máquinas instaladas actualmente.</p>;
    }
    return (
        <ul className="pf-tarjeta divide-y divide-zinc-100">
            {instalaciones.map((inst) => (
                <li key={inst.id_instalacion} className="flex items-center justify-between gap-4 px-4 py-3">
                    <div className="min-w-0">
                        <span className="block truncate text-sm font-medium text-zinc-900">
                            {inst.maquina_modelo} <span className="font-normal text-zinc-500 tabular-nums">· SN {inst.maquina_serie}</span>
                        </span>
                        <span className="text-xs text-zinc-500">
                            Área: {inst.area_nombre || 'General'} · IP: <span className="tabular-nums">{inst.ip_address || '—'}</span>
                        </span>
                    </div>
                    <Etiqueta tono="exito" punto>Activa</Etiqueta>
                </li>
            ))}
        </ul>
    );
};

export const DetalleClienteModal: React.FC<DetalleClienteModalProps> = ({ cliente, onClose }) => {
    const [fullData, setFullData] = useState<ClienteCompleto | null>(null);
    const [loading, setLoading] = useState<boolean>(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        let isMounted = true;
        const fetchData = async () => {
            if (!cliente.id_cliente) return;
            try {
                setLoading(true);
                setError(null);

                try {
                    const data = await getClienteCompleto(cliente.id_cliente);
                    if (isMounted) {
                        setFullData(data);
                        setLoading(false);
                        return;
                    }
                } catch (err) {
                    console.warn("getClienteCompleto falló, intentando fallback por partes...", err);
                }

                if (isMounted) {
                    const [basic, contracts, installations] = await Promise.all([
                        getClienteById(cliente.id_cliente),
                        getContratosByCliente(cliente.id_cliente).catch(() => []),
                        getInstalacionesByCliente(cliente.id_cliente).catch(() => [])
                    ]);

                    if (isMounted && basic) {
                        setFullData({
                            ...basic,
                            contratos: contracts,
                            instalaciones_activas: installations
                        });
                    } else if (isMounted) {
                        setError("No se pudieron cargar los detalles del cliente.");
                    }
                }
            } catch (err) {
                console.error("Error critico cargando detalles:", err);
                if (isMounted) setError("Error al conectar con el servidor.");
            } finally {
                if (isMounted) setLoading(false);
            }
        };
        void fetchData();
        return () => { isMounted = false; };
    }, [cliente.id_cliente]);

    const contrato = contratoVigente(fullData?.contratos);

    // Escape cierra, el foco queda dentro y vuelve al cerrar
    const dialogoRef = useRef<HTMLDivElement>(null);
    useDialogoAccesible(true, onClose, dialogoRef);

    // Contenido: cargando, el error o el detalle del cliente
    const renderContenido = () => {
        if (loading) {
            return (
                <div role="status" className="flex items-center justify-center gap-2 py-12 text-sm text-zinc-500">
                    <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
                    Cargando detalle…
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
            <>
                <div className="mb-6 grid grid-cols-1 gap-x-8 gap-y-6 sm:grid-cols-2">
                    <div>
                        <TituloSeccion>Información general</TituloSeccion>
                        <dl className="divide-y divide-zinc-100 border-y border-zinc-100">
                            <Dato etiqueta="RUC">
                                <span className="tabular-nums">{cliente.ruc || '—'}</span>
                            </Dato>
                            <Dato etiqueta="Estado">
                                <Etiqueta tono={cliente.activo ? 'exito' : 'neutro'} punto>
                                    {cliente.activo ? 'Activo' : 'Inactivo'}
                                </Etiqueta>
                            </Dato>
                            {contrato && (
                                <Dato etiqueta="Contabilización">
                                    {etiquetaFacturacion(contrato.printer_bill ?? contrato.facturacion_de_impresora)}
                                </Dato>
                            )}
                        </dl>
                    </div>

                    <div>
                        <TituloSeccion>Resumen de actividad</TituloSeccion>
                        <dl className="divide-y divide-zinc-100 border-y border-zinc-100">
                            <Dato etiqueta="Máquinas activas">
                                <span className="tabular-nums">{fullData?.total_instalaciones || cliente.total_instalaciones || 0}</span>
                            </Dato>
                            <Dato etiqueta="Inicio del contrato">
                                <span className="tabular-nums">{contrato ? formatFecha(contrato.fecha_inicio) : '—'}</span>
                            </Dato>
                            <Dato etiqueta="Software de control">
                                <SiNo activo={Boolean(contrato?.tiene_software_control ?? contrato?.software_control)} />
                            </Dato>
                            <Dato etiqueta="Renta de equipos">
                                <SiNo activo={Boolean(contrato?.tiene_renta ?? contrato?.renta_equipo)} />
                            </Dato>
                        </dl>
                    </div>
                </div>

                <TituloSeccion>Límites y costos del contrato</TituloSeccion>
                {contrato ? (
                    <TablaContrato contrato={contrato} />
                ) : (
                    <div className="mb-6 rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
                        Este cliente no tiene un contrato activo registrado.
                    </div>
                )}

                <TituloSeccion>Instalaciones activas</TituloSeccion>
                <ListaInstalaciones instalaciones={fullData?.instalaciones_activas} />
            </>
        );
    };

    return (
        <div ref={dialogoRef} tabIndex={-1} className="fixed inset-0 z-50 overflow-y-auto focus:outline-none" aria-labelledby="modal-title" role="dialog" aria-modal="true">
            <div
                className="fixed inset-0 bg-zinc-950/40 transition-opacity"
                aria-hidden="true"
                onClick={onClose}
            ></div>

            <div className="relative flex min-h-full items-end justify-center p-4 sm:items-center sm:p-6">
                <div className="relative w-full overflow-hidden rounded-xl border border-zinc-200 bg-white text-left shadow-flotante sm:max-w-3xl">

                    <div className="flex items-start justify-between gap-4 border-b border-zinc-200 px-6 py-4">
                        <div className="min-w-0">
                            <h3 className="truncate text-base font-semibold text-zinc-900" id="modal-title">
                                {cliente.nombre}
                            </h3>
                            <p className="mt-0.5 truncate text-sm text-zinc-500">
                                {cliente.razon_social || 'Sin razón social'}
                            </p>
                        </div>
                        <button
                            onClick={onClose}
                            type="button"
                            aria-label="Cerrar"
                            className="pf-boton-icono -mr-2 flex-shrink-0"
                        >
                            <X aria-hidden="true" className="h-4 w-4" />
                        </button>
                    </div>

                    <div className="max-h-[70vh] overflow-y-auto px-6 py-5 custom-scrollbar">
                        {renderContenido()}
                    </div>

                    <div className="flex flex-col-reverse gap-2 border-t border-zinc-200 bg-zinc-50/60 px-6 py-4 sm:flex-row sm:justify-end">
                        <Boton onClick={onClose}>
                            Cerrar
                        </Boton>
                        <Boton icono={<Printer aria-hidden="true" className="h-4 w-4" />} onClick={() => window.print()}>
                            Imprimir
                        </Boton>
                    </div>
                </div>
            </div>
        </div>
    );
};