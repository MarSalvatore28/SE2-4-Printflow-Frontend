import { useEffect, useRef, useState } from 'react';
import { Menu } from 'lucide-react';
import { Sidebar } from './Sidebar';
import { Outlet, useLocation } from 'react-router-dom';
import { LimiteDeError } from '@components/Shared/LimiteDeError';
import { PermisoRuta } from '@components/auth/PermisoRuta';
import { LogoMarca } from '@components/ui/Logo';
import { modulos } from '@data/modulos.data';
import { NotificationBell } from './NotificationBell';
import { MenuUsuario } from './MenuUsuario';

export const Layout = () => {
    // Por debajo de 1024 px el menú lateral se abre encima del contenido
    const [menuAbierto, setMenuAbierto] = useState(false);
    // Cada pantalla con su propio límite de error; al cambiar de ruta se vuelve a intentar
    const { pathname } = useLocation();
    const botonMenuRef = useRef<HTMLButtonElement>(null);
    const moduloActual = modulos.find((m) => pathname === m.path || pathname.startsWith(`${m.path}/`));

    useEffect(() => {
        if (!menuAbierto) return;
        const alEscape = (e: KeyboardEvent) => {
            if (e.key !== 'Escape') return;
            setMenuAbierto(false);
            botonMenuRef.current?.focus();
        };
        document.addEventListener('keydown', alEscape);
        return () => document.removeEventListener('keydown', alEscape);
    }, [menuAbierto]);

    return (
        <div className="flex h-screen w-full overflow-hidden text-zinc-900 font-sans bg-zinc-50 relative">
            <a href="#contenido" className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-50 pf-boton-secundario">
                Saltar al contenido
            </a>
            <Sidebar abierto={menuAbierto} onCerrar={() => setMenuAbierto(false)} />
            {menuAbierto && (
                <div
                    role="presentation"
                    data-testid="fondo-menu"
                    className="fixed inset-0 z-30 bg-zinc-900/30 backdrop-blur-[1px] lg:hidden"
                    onClick={() => setMenuAbierto(false)}
                />
            )}
            <div className="flex-1 min-w-0 h-full flex flex-col">
                <header className="h-14 flex-shrink-0 flex items-center gap-3 px-4 lg:px-8 bg-white/80 backdrop-blur border-b border-zinc-200">
                    <button
                        ref={botonMenuRef}
                        type="button"
                        onClick={() => setMenuAbierto(true)}
                        aria-label="Abrir menú"
                        aria-expanded={menuAbierto}
                        aria-controls="menu-lateral"
                        className="pf-boton-icono -ml-1.5 lg:hidden"
                    >
                        <Menu aria-hidden="true" className="w-5 h-5" />
                    </button>
                    <span className="lg:hidden"><LogoMarca className="h-7 w-7" /></span>
                    <nav aria-label="Ubicación" className="min-w-0 flex items-center gap-1.5 text-[13px]">
                        <span className="hidden sm:inline text-zinc-400">PrintFlow</span>
                        <span className="hidden sm:inline text-zinc-300" aria-hidden="true">/</span>
                        <span className="font-medium text-zinc-900 truncate">{moduloActual?.name ?? 'Inicio'}</span>
                    </nav>
                    <div className="ml-auto flex items-center gap-1" data-testid="campana-movil">
                        <NotificationBell alinear="derecha" />
                        <span className="mx-1 h-5 w-px bg-zinc-200" aria-hidden="true" />
                        <MenuUsuario />
                    </div>
                </header>
                <main id="contenido" tabIndex={-1} className="flex-1 min-w-0 overflow-y-auto focus:outline-none">
                    <div className="mx-auto w-full max-w-[1400px] px-4 py-6 lg:px-8 lg:py-8">
                        <PermisoRuta>
                            <LimiteDeError key={pathname}>
                                <Outlet />
                            </LimiteDeError>
                        </PermisoRuta>
                    </div>
                </main>
            </div>
        </div>
    );
};
