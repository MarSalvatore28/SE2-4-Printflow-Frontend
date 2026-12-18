import { useEffect, useRef } from 'react';
import { NavLink } from 'react-router-dom';
import { LayoutDashboard, X } from 'lucide-react';
import { modulos, SECCIONES } from '@data/modulos.data';
import { useAuth } from '@context/AuthContext';
import { usePermisos } from '@hooks/usePermisos';
import { Logo } from '@components/ui/Logo';
import { iniciales } from './iniciales';

interface SidebarProps {
    /** Solo en celular: el menú está abierto encima del contenido. En escritorio siempre se ve. */
    abierto?: boolean;
    onCerrar?: () => void;
}

const claseEnlace = ({ isActive }: { isActive: boolean }) =>
    `group flex items-center gap-2.5 h-8 px-2.5 rounded-md text-[13px] transition-colors ${isActive
        ? 'bg-granate-50 text-granate-800 font-medium'
        : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900'
    }`;

const claseIcono = (activo: boolean) =>
    `h-4 w-4 flex-shrink-0 ${activo ? 'text-granate-700' : 'text-zinc-400 group-hover:text-zinc-600'}`;

export const Sidebar = ({ abierto = false, onCerrar }: Readonly<SidebarProps>) => {
    const { user } = useAuth();
    const { puedeVer, etiquetaRol } = usePermisos();
    const cerrarRef = useRef<HTMLButtonElement>(null);
    // Cada rol ve solo los módulos que puede usar (roles en modulos.data.ts)
    const modulosVisibles = modulos.filter((item) => puedeVer(item.roles));

    // Al abrirlo en el celular, el foco entra al menú
    useEffect(() => {
        if (abierto) cerrarRef.current?.focus();
    }, [abierto]);

    // En celular: fuera de la pantalla (e invisible para el teclado) hasta que se abre
    const posicionMovil = abierto ? 'translate-x-0 visible shadow-flotante' : '-translate-x-full invisible';

    return (
        <aside
            id="menu-lateral"
            aria-label="Menú principal"
            className={`fixed inset-y-0 left-0 z-40 lg:relative lg:translate-x-0 lg:visible lg:shadow-none ${posicionMovil} w-60 h-full bg-white border-r border-zinc-200 flex flex-col flex-shrink-0 transition-[transform,visibility] duration-200`}
        >
            <div className="h-14 px-4 flex items-center justify-between border-b border-zinc-200 flex-shrink-0">
                <NavLink to="/" onClick={onCerrar} className="rounded-md" aria-label="PrintFlow, ir al inicio">
                    <Logo />
                </NavLink>
                <button
                    ref={cerrarRef}
                    type="button"
                    onClick={onCerrar}
                    aria-label="Cerrar menú"
                    className="pf-boton-icono lg:hidden"
                >
                    <X aria-hidden="true" className="w-4 h-4" />
                </button>
            </div>

            <nav className="flex-1 px-3 py-4 overflow-y-auto custom-scrollbar">
                <NavLink to="/" end onClick={onCerrar} className={claseEnlace}>
                    {({ isActive }) => (
                        <>
                            <LayoutDashboard aria-hidden="true" className={claseIcono(isActive)} />
                            <span>Inicio</span>
                        </>
                    )}
                </NavLink>

                {SECCIONES.map((seccion) => {
                    const items = modulosVisibles.filter((m) => m.seccion === seccion);
                    if (items.length === 0) return null;
                    return (
                        <div key={seccion} className="mt-5">
                            <p className="px-2.5 mb-1 text-2xs font-medium uppercase tracking-wider text-zinc-400">{seccion}</p>
                            <ul className="space-y-0.5">
                                {items.map((item) => (
                                    <li key={item.path}>
                                        <NavLink to={item.path} onClick={onCerrar} className={claseEnlace}>
                                            {({ isActive }) => (
                                                <>
                                                    <item.icon aria-hidden="true" className={claseIcono(isActive)} />
                                                    <span>{item.name}</span>
                                                </>
                                            )}
                                        </NavLink>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    );
                })}
            </nav>

            {user && (
                <div className="p-3 border-t border-zinc-200 flex-shrink-0">
                    <div className="flex items-center gap-2.5 px-1.5 py-1">
                        <span aria-hidden="true" className="h-8 w-8 flex-shrink-0 rounded-full bg-zinc-100 text-zinc-700 text-xs font-semibold flex items-center justify-center ring-1 ring-zinc-200">
                            {iniciales(user.nombre, user.apellido)}
                        </span>
                        <div className="min-w-0 flex-1">
                            <p className="text-[13px] font-medium text-zinc-900 truncate">{user.nombre} {user.apellido}</p>
                            <p className="text-2xs text-zinc-500 truncate">
                                <span data-testid="rol-usuario">{etiquetaRol}</span>
                            </p>
                        </div>
                    </div>
                </div>
            )}
        </aside>
    );
};
