import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, CheckCheck } from 'lucide-react';
import { useNotification } from '@context/NotificationContext';
import type { Notificacion } from '@app/Notificaciones/types/notificaciones';

const EN_DESPLEGABLE = 8;

// "hace 5 min", "hace 2 h", o la fecha si es más antigua
const haceCuanto = (fecha: string) => {
    const minutos = Math.floor((Date.now() - new Date(fecha).getTime()) / 60000);
    if (minutos < 1) return 'ahora';
    if (minutos < 60) return `hace ${minutos} min`;
    const horas = Math.floor(minutos / 60);
    if (horas < 24) return `hace ${horas} h`;
    return new Date(fecha).toLocaleDateString('es-EC', { timeZone: 'America/Guayaquil', day: 'numeric', month: 'short' });
};

interface NotificationBellProps {
    /** Borde del panel alineado con la campana: 'izquierda' lo abre hacia la derecha (menú lateral), 'derecha' hacia la izquierda (barra del celular) */
    alinear?: 'izquierda' | 'derecha';
}

// Campana de notificaciones (menú lateral y barra superior del celular):
// contador de no leídas y las últimas notificaciones
export const NotificationBell = ({ alinear = 'izquierda' }: Readonly<NotificationBellProps>) => {
    const { notifications, unreadCount, loading, error, markAsRead, markAllAsRead } = useNotification();
    const [abierta, setAbierta] = useState(false);
    const contenedor = useRef<HTMLDivElement>(null);
    const navigate = useNavigate();

    // Se cierra al hacer clic afuera o con Escape
    useEffect(() => {
        if (!abierta) return;
        const alClicFuera = (e: MouseEvent) => {
            if (contenedor.current && !contenedor.current.contains(e.target as Node)) setAbierta(false);
        };
        const alEscape = (e: KeyboardEvent) => {
            if (e.key === 'Escape') setAbierta(false);
        };
        document.addEventListener('mousedown', alClicFuera);
        document.addEventListener('keydown', alEscape);
        return () => {
            document.removeEventListener('mousedown', alClicFuera);
            document.removeEventListener('keydown', alEscape);
        };
    }, [abierta]);

    const irANotificaciones = () => {
        setAbierta(false);
        void navigate('/notificaciones');
    };

    const abrirNotificacion = (n: Notificacion) => {
        if (!n.leida) markAsRead(n.id_notificacion).catch(() => undefined);
        irANotificaciones();
    };

    const textoContador = unreadCount > 99 ? '99+' : String(unreadCount);
    const ultimas = notifications.slice(0, EN_DESPLEGABLE);

    return (
        <div className="relative" ref={contenedor}>
            <button
                type="button"
                onClick={() => setAbierta((v) => !v)}
                className="relative pf-boton-icono h-9 w-9"
                aria-label={unreadCount > 0 ? `Notificaciones: ${unreadCount} sin leer` : 'Notificaciones'}
                aria-haspopup="true"
                aria-expanded={abierta}
                title="Notificaciones"
                data-testid="campana"
            >
                <Bell aria-hidden="true" className="w-[18px] h-[18px]" />
                {unreadCount > 0 && (
                    <span
                        className="absolute top-0.5 right-0.5 min-w-[1.05rem] h-[1.05rem] px-1 rounded-full bg-granate-700 text-white text-[10px] font-semibold leading-none flex items-center justify-center ring-2 ring-white tabular-nums"
                        data-testid="contador-notificaciones"
                    >
                        {textoContador}
                    </span>
                )}
            </button>

            {abierta && (
                <div
                    className={`absolute ${alinear === 'derecha' ? 'right-0' : 'left-0'} mt-1.5 w-[22rem] max-w-[calc(100vw-2rem)] bg-white text-zinc-900 rounded-lg shadow-flotante border border-zinc-200 z-50 overflow-hidden animate-fade-in-down`}
                    role="menu"
                    data-testid="desplegable-notificaciones"
                >
                    <div className="flex items-center justify-between px-4 h-11 border-b border-zinc-200">
                        <span className="font-semibold text-sm">
                            Notificaciones{unreadCount > 0 && <span className="ml-1.5 font-normal text-zinc-500">{unreadCount} sin leer</span>}
                        </span>
                        {unreadCount > 0 && (
                            <button
                                type="button"
                                onClick={() => markAllAsRead().catch(() => undefined)}
                                className="flex items-center gap-1 text-xs font-medium text-zinc-600 hover:text-zinc-900"
                                title="Marcar todas como leídas"
                            >
                                <CheckCheck aria-hidden="true" className="w-3.5 h-3.5" />
                                Marcar todas
                            </button>
                        )}
                    </div>

                    <ul className="max-h-96 overflow-y-auto divide-y divide-zinc-100">
                        {loading && ultimas.length === 0 && (
                            <li className="px-4 py-6 text-sm text-zinc-500 text-center">Cargando…</li>
                        )}
                        {!loading && error && ultimas.length === 0 && (
                            <li className="px-4 py-6 text-sm text-red-600 text-center">{error}</li>
                        )}
                        {!loading && !error && ultimas.length === 0 && (
                            <li className="px-4 py-6 text-sm text-zinc-500 text-center">No hay notificaciones.</li>
                        )}
                        {ultimas.map((n) => (
                            <li key={n.id_notificacion}>
                                <button
                                    type="button"
                                    onClick={() => abrirNotificacion(n)}
                                    className={`w-full text-left px-4 py-3 hover:bg-zinc-50 flex gap-3 ${n.leida ? '' : 'bg-granate-50/40'}`}
                                    role="menuitem"
                                >
                                    <span
                                        className={`mt-1.5 w-2 h-2 rounded-full flex-shrink-0 ${n.leida ? 'bg-transparent' : 'bg-granate-600'}`}
                                        aria-hidden="true"
                                    />
                                    <span className="flex-1 min-w-0">
                                        <span className={`block text-sm truncate ${n.leida ? 'text-zinc-600' : 'font-semibold text-zinc-900'}`}>
                                            {n.titulo}
                                        </span>
                                        {n.mensaje && (
                                            <span className="block text-xs text-zinc-500 line-clamp-2">{n.mensaje}</span>
                                        )}
                                        <span className="block text-[11px] text-zinc-400 mt-0.5">{haceCuanto(n.fecha_creacion)}</span>
                                    </span>
                                </button>
                            </li>
                        ))}
                    </ul>

                    <button
                        type="button"
                        onClick={irANotificaciones}
                        className="w-full h-10 px-4 text-[13px] font-medium text-zinc-700 border-t border-zinc-200 hover:bg-zinc-50"
                    >
                        Ver todas las notificaciones
                    </button>
                </div>
            )}
        </div>
    );
};
