import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertTriangle, ArrowRight, BellDot, CheckCircle2, Clock, Inbox } from 'lucide-react';
import { useAuth } from '@context/AuthContext';
import { useNotification } from '@context/NotificationContext';
import { usePermisos } from '@hooks/usePermisos';
import { modulos, SECCIONES } from '@data/modulos.data';
import { fetchLotes } from '@services/Notificaciones/Lotes.service';
import type { EstadoLote, Lote } from '@app/Notificaciones/types/notificaciones';
import { ETIQUETA_ESTADO_LOTE } from '@app/Notificaciones/types/notificaciones';
import { EncabezadoPagina } from '@components/ui/EncabezadoPagina';
import { Indicador } from '@components/ui/Indicador';
import { Tarjeta } from '@components/ui/Tarjeta';
import { Etiqueta, type TonoEtiqueta } from '@components/ui/Etiqueta';
import { EstadoVacio } from '@components/ui/EstadoVacio';

const ZONA = 'America/Guayaquil';

const DESCRIPCIONES: Record<string, string> = {
    '/notificaciones': 'Lotes de lecturas recibidos, errores por revisar y avisos.',
    '/informes': 'Consumo y facturación por cliente, área y período.',
    '/lecturas': 'Registrar a mano el contador de una máquina.',
    '/clientes': 'Datos de los clientes y sus contratos de tarifas.',
    '/area': 'Áreas o departamentos de cada cliente.',
    '/maquinas': 'Impresoras, sus series y los reemplazos.',
    '/asignaciones': 'Qué máquina está instalada en qué cliente y área.',
    '/usuarios': 'Cuentas de acceso y sus roles.',
};

const TONO_LOTE: Record<EstadoLote, TonoEtiqueta> = {
    PENDIENTE: 'aviso',
    ERROR: 'peligro',
    PROCESADO: 'exito',
    DESCARTADO: 'neutro',
};

// «2026-12» en la hora de Ecuador
const mesDe = (fecha: Date) => new Intl.DateTimeFormat('en-CA', { timeZone: ZONA, year: 'numeric', month: '2-digit' }).format(fecha).slice(0, 7);

const saludo = () => {
    const hora = Number(new Intl.DateTimeFormat('en-US', { timeZone: ZONA, hour: 'numeric', hourCycle: 'h23' }).format(new Date()));
    if (hora < 12) return 'Buenos días';
    if (hora < 19) return 'Buenas tardes';
    return 'Buenas noches';
};

const fechaCorta = (iso: string) =>
    new Date(iso).toLocaleString('es-EC', { timeZone: ZONA, day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

const nombreMes = () => new Date().toLocaleDateString('es-EC', { timeZone: ZONA, month: 'long' });

const InicioPage = () => {
    const { user } = useAuth();
    const { unreadCount, version } = useNotification();
    const { puedeVer } = usePermisos();
    const navigate = useNavigate();
    const visibles = modulos.filter((m) => puedeVer(m.roles));

    const [lotes, setLotes] = useState<Lote[] | null>(null);
    const [error, setError] = useState<string | null>(null);

    // Se vuelve a leer cuando llega un aviso nuevo por el socket (version cambia)
    useEffect(() => {
        let vigente = true;
        fetchLotes()
            .then((datos) => { if (vigente) { setLotes(datos); setError(null); } })
            .catch((e: unknown) => { if (vigente) setError(e instanceof Error ? e.message : 'No se pudieron cargar los lotes.'); });
        return () => { vigente = false; };
    }, [version]);

    const cargando = lotes === null && !error;
    const lista = lotes ?? [];
    const mesActual = mesDe(new Date());
    const pendientes = lista.filter((l) => l.estado === 'PENDIENTE').length;
    const conError = lista.filter((l) => l.estado === 'ERROR').length;
    const procesadosMes = lista.filter((l) => l.estado === 'PROCESADO' && l.fecha_aprobacion && mesDe(new Date(l.fecha_aprobacion)) === mesActual).length;
    const recientes = lista.slice(0, 6);
    const irANotificaciones = () => void navigate('/notificaciones');
    const valor = (n: number) => (error ? '—' : n);

    return (
        <div>
            <EncabezadoPagina
                titulo={`${saludo()}${user?.nombre ? `, ${user.nombre}` : ''}`}
                descripcion="Así están las lecturas de las impresoras hoy."
            />

            {error && (
                <div role="alert" className="mb-5 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
                    {error}
                </div>
            )}

            <section aria-label="Resumen" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                <Indicador
                    testId="indicador-pendientes"
                    etiqueta="Lotes por revisar"
                    valor={valor(pendientes)}
                    detalle={pendientes > 0 ? 'Esperan aprobación para facturarse.' : 'Nada esperando aprobación.'}
                    icono={Clock}
                    tono={pendientes > 0 ? 'atencion' : 'normal'}
                    cargando={cargando}
                    onClick={irANotificaciones}
                />
                <Indicador
                    testId="indicador-errores"
                    etiqueta="Lotes con error"
                    valor={valor(conError)}
                    detalle={conError > 0 ? 'Tienen lecturas que no cuadran.' : 'Sin lecturas con problemas.'}
                    icono={AlertTriangle}
                    tono={conError > 0 ? 'peligro' : 'normal'}
                    cargando={cargando}
                    onClick={irANotificaciones}
                />
                <Indicador
                    testId="indicador-procesados"
                    etiqueta={`Procesados en ${nombreMes()}`}
                    valor={valor(procesadosMes)}
                    detalle="Lotes aprobados este mes."
                    icono={CheckCircle2}
                    cargando={cargando}
                />
                <Indicador
                    testId="indicador-avisos"
                    etiqueta="Avisos sin leer"
                    valor={unreadCount}
                    detalle={unreadCount > 0 ? 'En la campana de arriba.' : 'Estás al día.'}
                    icono={BellDot}
                    onClick={irANotificaciones}
                />
            </section>

            <div className="mt-6 grid gap-6 2xl:grid-cols-[minmax(0,1fr)_20rem]">
                <Tarjeta
                    titulo="Últimos lotes recibidos"
                    descripcion="Las lecturas llegan en lotes; cada uno se aprueba antes de facturarse."
                    acciones={
                        <Link to="/notificaciones" className="inline-flex items-center gap-1 text-[13px] font-medium text-zinc-600 hover:text-zinc-900">
                            Ver todos <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
                        </Link>
                    }
                    sinRelleno
                >
                    {cargando && (
                        <div role="status" className="space-y-2 p-5">
                            {[0, 1, 2].map((i) => <div key={i} className="h-9 animate-pulse rounded bg-zinc-100" />)}
                            <span className="sr-only">Cargando lotes…</span>
                        </div>
                    )}
                    {!cargando && recientes.length === 0 && (
                        <EstadoVacio
                            icono={Inbox}
                            titulo={error ? 'No se pudieron mostrar los lotes' : 'Todavía no llegan lotes'}
                            descripcion={error ? undefined : 'Cuando las impresoras envíen sus contadores aparecerán aquí.'}
                        />
                    )}
                    {!cargando && recientes.length > 0 && (
                        <div className="overflow-x-auto">
                            <table className="pf-tabla" data-testid="tabla-ultimos-lotes">
                                <thead>
                                    <tr>
                                        <th scope="col">Lote</th>
                                        <th scope="col">Clientes</th>
                                        <th scope="col">Período</th>
                                        <th scope="col">Estado</th>
                                        <th scope="col" className="text-right">Recibido</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {recientes.map((l) => (
                                        <tr key={l.id_lote}>
                                            <td className="font-medium text-zinc-900 whitespace-nowrap">{l.codigo_referencia}</td>
                                            <td className="max-w-[16rem] truncate" title={l.clientes.map((c) => c.nombre).join(', ')}>
                                                {l.clientes.length ? l.clientes.map((c) => c.nombre).join(', ') : <span className="text-zinc-400">—</span>}
                                            </td>
                                            <td className="tabular-nums whitespace-nowrap">{l.periodo ?? <span className="text-zinc-400">—</span>}</td>
                                            <td><Etiqueta tono={TONO_LOTE[l.estado]} punto>{ETIQUETA_ESTADO_LOTE[l.estado]}</Etiqueta></td>
                                            <td className="text-right tabular-nums whitespace-nowrap text-zinc-500">{fechaCorta(l.fecha_carga)}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </Tarjeta>

                <nav aria-label="Accesos directos" className="pf-tarjeta p-2 self-start grid sm:grid-cols-3 2xl:block">
                    {SECCIONES.map((seccion) => {
                        const items = visibles.filter((m) => m.seccion === seccion);
                        if (items.length === 0) return null;
                        return (
                            <div key={seccion} className="py-1">
                                <p className="px-3 pb-1 pt-2 text-2xs font-medium uppercase tracking-wider text-zinc-400">{seccion}</p>
                                <ul>
                                    {items.map((m) => (
                                        <li key={m.path}>
                                            <Link to={m.path} className="group flex items-start gap-3 rounded-md px-3 py-2 hover:bg-zinc-50">
                                                <m.icon aria-hidden="true" className="mt-0.5 h-4 w-4 flex-shrink-0 text-zinc-400 group-hover:text-granate-700" />
                                                <span className="min-w-0">
                                                    <span className="block text-[13px] font-medium text-zinc-900">{m.name}</span>
                                                    <span className="block text-xs text-zinc-500">{DESCRIPCIONES[m.path]}</span>
                                                </span>
                                            </Link>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        );
                    })}
                </nav>
            </div>
        </div>
    );
};

export default InicioPage;
