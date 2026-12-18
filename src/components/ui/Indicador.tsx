import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';

interface IndicadorProps {
    etiqueta: string;
    valor: ReactNode;
    detalle?: ReactNode;
    icono?: LucideIcon;
    /** Destaca el número cuando pide atención */
    tono?: 'normal' | 'atencion' | 'peligro';
    cargando?: boolean;
    /** Si se pasa, el indicador entero es un enlace o botón */
    onClick?: () => void;
    testId?: string;
}

const COLOR_VALOR = {
    normal: 'text-zinc-900',
    atencion: 'text-amber-700',
    peligro: 'text-red-700',
};

// Un número importante con su explicación (para el inicio y los resúmenes)
export const Indicador = ({ etiqueta, valor, detalle, icono: Icono, tono = 'normal', cargando = false, onClick, testId }: Readonly<IndicadorProps>) => {
    const contenido = (
        <>
            <div className="flex items-center justify-between gap-2">
                <p className="text-[13px] font-medium text-zinc-500">{etiqueta}</p>
                {Icono && <Icono aria-hidden="true" className="h-4 w-4 text-zinc-400" />}
            </div>
            {cargando ? (
                <div className="mt-2 h-8 w-20 animate-pulse rounded bg-zinc-100" />
            ) : (
                <p className={`mt-1.5 text-2xl font-semibold tracking-tight tabular-nums ${COLOR_VALOR[tono]}`}>{valor}</p>
            )}
            {detalle && <p className="mt-1 text-xs text-zinc-500">{detalle}</p>}
        </>
    );
    const clase = 'pf-tarjeta block w-full p-5 text-left';
    if (onClick) {
        return (
            <button type="button" onClick={onClick} data-testid={testId} className={`${clase} transition-colors hover:border-zinc-300 hover:bg-zinc-50/50`}>
                {contenido}
            </button>
        );
    }
    return <div data-testid={testId} className={clase}>{contenido}</div>;
};
