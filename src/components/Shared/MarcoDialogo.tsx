import { X } from 'lucide-react';
import { useId, type ReactNode, type RefObject } from 'react';

// Marco común de ModalConfirmacion y ModalAdvertencia: fondo, diálogo accesible, botón de cerrar,
// ícono, título y mensaje. Cada modal pone sus botones (y su campo, si tiene) como `children`.
interface MarcoDialogoProps {
  isOpen: boolean;
  onClose: () => void;
  dialogoRef: RefObject<HTMLDivElement | null>;
  icono: ReactNode;
  /** Clases del círculo del ícono (fondo y color) */
  iconoClase: string;
  titulo: ReactNode;
  mensaje: ReactNode;
  mensajeClase?: string;
  children: ReactNode;
}

const ESTILOS = `
  @keyframes pfFondo { from { opacity: 0; } to { opacity: 1; } }
  @keyframes pfDialogo {
    from { opacity: 0; transform: translateY(6px) scale(0.98); }
    to { opacity: 1; transform: translateY(0) scale(1); }
  }
  @media (prefers-reduced-motion: no-preference) {
    .anim-backdrop { animation: pfFondo 0.15s ease-out forwards; }
    .anim-modal { animation: pfDialogo 0.18s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
  }
`;

export default function MarcoDialogo({
  isOpen,
  onClose,
  dialogoRef,
  icono,
  iconoClase,
  titulo,
  mensaje,
  mensajeClase = '',
  children,
}: Readonly<MarcoDialogoProps>) {
  const idTitulo = useId();
  const idMensaje = useId();

  return (
    <>
      <style>{ESTILOS}</style>

      <div
        role="presentation"
        className={`fixed inset-0 z-50 flex items-center justify-center p-4 transition-colors duration-150 ${isOpen ? 'bg-zinc-950/40 anim-backdrop' : 'bg-transparent'}`}
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <div
          ref={dialogoRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby={idTitulo}
          aria-describedby={idMensaje}
          tabIndex={-1}
          className={`relative w-full max-w-md rounded-xl border border-zinc-200 bg-white shadow-flotante transition-opacity duration-150 focus:outline-none ${isOpen ? 'anim-modal opacity-100' : 'opacity-0'}`}
        >
          <button
            type="button"
            onClick={onClose}
            className="pf-boton-icono absolute right-3 top-3"
            aria-label="Cerrar"
          >
            <X aria-hidden="true" className="w-4 h-4" />
          </button>

          <div className="p-6">
            <div className="flex gap-4">
              <div aria-hidden="true" className={`flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full ${iconoClase}`}>
                {icono}
              </div>
              <div className="min-w-0 flex-1 pr-6">
                <h2 id={idTitulo} className="text-base font-semibold text-zinc-900">
                  {titulo}
                </h2>
                <div id={idMensaje} className={`mt-1.5 text-sm leading-relaxed text-zinc-600 ${mensajeClase}`}>
                  {mensaje}
                </div>
              </div>
            </div>

            <div className="mt-6">{children}</div>
          </div>
        </div>
      </div>
    </>
  );
}
