import type { HTMLAttributes, ReactNode } from 'react';

interface TarjetaProps extends HTMLAttributes<HTMLDivElement> {
    titulo?: ReactNode;
    descripcion?: ReactNode;
    acciones?: ReactNode;
    /** Sin relleno interior (para tablas que llegan al borde) */
    sinRelleno?: boolean;
}

export const Tarjeta = ({ titulo, descripcion, acciones, sinRelleno = false, className = '', children, ...resto }: Readonly<TarjetaProps>) => (
    <section className={`pf-tarjeta ${className}`} {...resto}>
        {(titulo || acciones) && (
            <div className="flex items-start justify-between gap-4 border-b border-zinc-200 px-5 py-4">
                <div className="min-w-0">
                    {titulo && <h2 className="text-sm font-semibold text-zinc-900">{titulo}</h2>}
                    {descripcion && <p className="mt-0.5 text-xs text-zinc-500">{descripcion}</p>}
                </div>
                {acciones && <div className="flex items-center gap-2">{acciones}</div>}
            </div>
        )}
        <div className={sinRelleno ? '' : 'p-5'}>{children}</div>
    </section>
);
