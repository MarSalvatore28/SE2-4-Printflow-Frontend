import type { ReactNode } from 'react';

export type TonoEtiqueta = 'neutro' | 'exito' | 'aviso' | 'peligro' | 'info' | 'granate';

const TONOS: Record<TonoEtiqueta, { caja: string; punto: string }> = {
    neutro: { caja: 'bg-zinc-100 text-zinc-700 ring-zinc-200', punto: 'bg-zinc-400' },
    exito: { caja: 'bg-emerald-50 text-emerald-700 ring-emerald-200', punto: 'bg-emerald-500' },
    aviso: { caja: 'bg-amber-50 text-amber-800 ring-amber-200', punto: 'bg-amber-500' },
    peligro: { caja: 'bg-red-50 text-red-700 ring-red-200', punto: 'bg-red-500' },
    info: { caja: 'bg-sky-50 text-sky-700 ring-sky-200', punto: 'bg-sky-500' },
    granate: { caja: 'bg-granate-50 text-granate-700 ring-granate-200', punto: 'bg-granate-600' },
};

interface EtiquetaProps {
    tono?: TonoEtiqueta;
    /** Punto de color delante del texto (para estados) */
    punto?: boolean;
    className?: string;
    children: ReactNode;
}

// Etiqueta de estado: fondo suave, borde fino y, si es un estado, un punto de color
export const Etiqueta = ({ tono = 'neutro', punto = false, className = '', children }: Readonly<EtiquetaProps>) => {
    const t = TONOS[tono];
    return (
        <span className={`inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-xs font-medium ring-1 ring-inset whitespace-nowrap ${t.caja} ${className}`}>
            {punto && <span aria-hidden="true" className={`h-1.5 w-1.5 rounded-full ${t.punto}`} />}
            {children}
        </span>
    );
};
