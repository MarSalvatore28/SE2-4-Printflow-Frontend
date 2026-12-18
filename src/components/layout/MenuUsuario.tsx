import { useEffect, useRef, useState } from 'react';
import { ChevronDown, LogOut } from 'lucide-react';
import { useAuth } from '@context/AuthContext';
import { usePermisos } from '@hooks/usePermisos';
import { iniciales } from './iniciales';

// Menú de la cuenta en la barra superior: quién es, su rol y cerrar sesión
export const MenuUsuario = () => {
    const { user, logout } = useAuth();
    const { etiquetaRol } = usePermisos();
    const [abierto, setAbierto] = useState(false);
    const contenedor = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!abierto) return;
        const alClicFuera = (e: MouseEvent) => {
            if (contenedor.current && !contenedor.current.contains(e.target as Node)) setAbierto(false);
        };
        const alEscape = (e: KeyboardEvent) => {
            if (e.key === 'Escape') setAbierto(false);
        };
        document.addEventListener('mousedown', alClicFuera);
        document.addEventListener('keydown', alEscape);
        return () => {
            document.removeEventListener('mousedown', alClicFuera);
            document.removeEventListener('keydown', alEscape);
        };
    }, [abierto]);

    if (!user) return null;

    return (
        <div className="relative" ref={contenedor}>
            <button
                type="button"
                onClick={() => setAbierto((v) => !v)}
                aria-haspopup="menu"
                aria-expanded={abierto}
                aria-label={`Cuenta de ${user.nombre} ${user.apellido}`}
                className="flex items-center gap-2 h-9 pl-1 pr-2 rounded-md hover:bg-zinc-100 transition-colors"
            >
                <span aria-hidden="true" className="h-7 w-7 rounded-full bg-granate-700 text-white text-[11px] font-semibold flex items-center justify-center">
                    {iniciales(user.nombre, user.apellido)}
                </span>
                <ChevronDown aria-hidden="true" className="h-3.5 w-3.5 text-zinc-400" />
            </button>

            {abierto && (
                <div role="menu" className="absolute right-0 mt-1.5 w-64 rounded-lg border border-zinc-200 bg-white shadow-flotante z-50 overflow-hidden animate-fade-in-down">
                    <div className="px-4 py-3 border-b border-zinc-100">
                        <p className="text-sm font-medium text-zinc-900 truncate">{user.nombre} {user.apellido}</p>
                        <p className="text-xs text-zinc-500 truncate">{user.email}</p>
                        <p className="mt-2 inline-flex rounded bg-zinc-100 px-1.5 py-0.5 text-2xs font-medium text-zinc-600">{etiquetaRol}</p>
                    </div>
                    <div className="p-1">
                        <button
                            type="button"
                            role="menuitem"
                            onClick={logout}
                            className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm text-zinc-700 hover:bg-zinc-100"
                        >
                            <LogOut aria-hidden="true" className="h-4 w-4 text-zinc-400" />
                            Cerrar sesión
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
};
