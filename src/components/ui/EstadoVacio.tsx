import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';

interface EstadoVacioProps {
    icono?: LucideIcon;
    titulo: string;
    descripcion?: ReactNode;
    accion?: ReactNode;
    className?: string;
}

// Lo que se ve cuando una lista no tiene nada: qué pasa y qué se puede hacer
export const EstadoVacio = ({ icono: Icono, titulo, descripcion, accion, className = '' }: Readonly<EstadoVacioProps>) => (
    <div className={`flex flex-col items-center justify-center px-6 py-12 text-center ${className}`}>
        {Icono && (
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-400 shadow-tarjeta">
                <Icono aria-hidden="true" className="h-5 w-5" />
            </div>
        )}
        <p className="text-sm font-medium text-zinc-900">{titulo}</p>
        {descripcion && <p className="mt-1 max-w-sm text-sm text-zinc-500">{descripcion}</p>}
        {accion && <div className="mt-4">{accion}</div>}
    </div>
);
