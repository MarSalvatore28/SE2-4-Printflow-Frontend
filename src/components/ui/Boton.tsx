import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Loader2 } from 'lucide-react';

type Variante = 'primario' | 'secundario' | 'fantasma' | 'peligro';

const CLASES: Record<Variante, string> = {
    primario: 'pf-boton-primario',
    secundario: 'pf-boton-secundario',
    fantasma: 'pf-boton-fantasma',
    peligro: 'pf-boton-peligro',
};

interface BotonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
    variante?: Variante;
    /** Ícono a la izquierda del texto */
    icono?: ReactNode;
    /** Muestra un giro y desactiva el botón mientras se espera la respuesta */
    cargando?: boolean;
    tamano?: 'sm' | 'md';
}

export const Boton = forwardRef<HTMLButtonElement, BotonProps>(function Boton(
    { variante = 'secundario', icono, cargando = false, tamano = 'md', className = '', children, disabled, type = 'button', ...resto },
    ref,
) {
    const tamanoClase = tamano === 'sm' ? '!h-8 !px-2.5 text-[13px]' : '';
    return (
        <button
            ref={ref}
            type={type}
            disabled={disabled || cargando}
            aria-busy={cargando || undefined}
            className={`${CLASES[variante]} ${tamanoClase} ${className}`}
            {...resto}
        >
            {cargando ? <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" /> : icono}
            {children}
        </button>
    );
});
