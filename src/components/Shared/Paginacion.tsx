import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface PaginacionProps {
  paginaActual: number;
  totalPaginas: number;
  indiceInicio: number;
  indiceFin: number;
  totalItems: number;
  onCambiarPagina: (pagina: number) => void;
  nombreEntidad?: string;
}

export const Paginacion: React.FC<PaginacionProps> = ({
  paginaActual,
  totalPaginas,
  indiceInicio,
  indiceFin,
  totalItems,
  onCambiarPagina,
  nombreEntidad = 'registros'
}) => {
  const claseNumero = (activa: boolean) =>
    `inline-flex h-8 min-w-8 items-center justify-center rounded-md px-2 text-[13px] font-medium tabular-nums transition-colors ${activa
      ? 'bg-zinc-900 text-white'
      : 'text-zinc-600 hover:bg-zinc-100'
    }`;

  return (
    <nav aria-label="Paginación" className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-[13px] text-zinc-500 tabular-nums">
        <span className="font-medium text-zinc-700">{indiceInicio + 1}–{Math.min(indiceFin, totalItems)}</span> de{' '}
        <span className="font-medium text-zinc-700">{totalItems}</span> {nombreEntidad}
      </p>

      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => onCambiarPagina(paginaActual - 1)}
          disabled={paginaActual === 1}
          className="pf-boton-fantasma !h-8 !px-2"
        >
          <ChevronLeft aria-hidden="true" className="h-4 w-4" />
          Anterior
        </button>

        {Array.from({ length: totalPaginas }, (_, i) => i + 1).map((pagina) => {
          if (
            pagina === 1 ||
            pagina === totalPaginas ||
            (pagina >= paginaActual - 1 && pagina <= paginaActual + 1)
          ) {
            return (
              <button
                type="button"
                key={pagina}
                onClick={() => onCambiarPagina(pagina)}
                aria-current={pagina === paginaActual ? 'page' : undefined}
                className={claseNumero(pagina === paginaActual)}
              >
                {pagina}
              </button>
            );
          } else if (
            pagina === paginaActual - 2 ||
            pagina === paginaActual + 2
          ) {
            return (
              <span key={pagina} aria-hidden="true" className="px-1 text-zinc-400">
                …
              </span>
            );
          }
          return null;
        })}

        <button
          type="button"
          onClick={() => onCambiarPagina(paginaActual + 1)}
          disabled={paginaActual === totalPaginas}
          className="pf-boton-fantasma !h-8 !px-2"
        >
          Siguiente
          <ChevronRight aria-hidden="true" className="h-4 w-4" />
        </button>
      </div>
    </nav>
  );
};
