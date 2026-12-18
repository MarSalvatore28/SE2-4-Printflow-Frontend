import type { ReactNode } from 'react';

interface EncabezadoPaginaProps {
    titulo: string;
    descripcion?: ReactNode;
    /** Botones a la derecha (en celular bajan debajo del título) */
    acciones?: ReactNode;
    children?: ReactNode;
}

// Encabezado común de cada pantalla: título, una línea que explica para qué sirve y las acciones
export const EncabezadoPagina = ({ titulo, descripcion, acciones, children }: Readonly<EncabezadoPaginaProps>) => (
    <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
            <h1 className="text-xl font-semibold tracking-tight text-zinc-900">{titulo}</h1>
            {descripcion && <p className="mt-1 text-sm text-zinc-500 max-w-2xl">{descripcion}</p>}
            {children}
        </div>
        {acciones && <div className="flex flex-wrap items-center gap-2 sm:flex-shrink-0">{acciones}</div>}
    </header>
);
