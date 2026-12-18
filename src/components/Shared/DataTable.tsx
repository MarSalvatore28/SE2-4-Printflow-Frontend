import React from 'react';
import { Edit, Trash2, CheckCircle, SearchX } from 'lucide-react';
import { EstadoVacio } from '@components/ui/EstadoVacio';
import { Paginacion } from './Paginacion';

interface Column<T> {
  key: string;
  label: string;
  render?: (item: T) => React.ReactNode;
  align?: 'left' | 'center' | 'right';
}

// Clase de Tailwind según la alineación de la columna (izquierda si no se indica)
const CLASE_ALINEACION: Record<NonNullable<Column<unknown>['align']>, string> = {
  left: 'text-left',
  center: 'text-center',
  right: 'text-right',
};

interface DataTableProps<T> {
  title: string;
  columns: Column<T>[];
  data: T[];
  onEdit?: (item: T) => void;
  onDelete?: (item: T) => void;
  onToggleActive?: (item: T) => void;
  getItemId: (item: T) => number | string;
  getItemStatus?: (item: T) => boolean;
  emptyMessage?: string;
  showActions?: boolean;
  onRowClick?: (item: T) => void;
  // Función que dibuja botones extra de la fila (render prop)
  renderAdditionalActions?: (item: T) => React.ReactNode;
  rowsPerPage?: number;
}

function DataTable<T>({
  title,
  columns,
  data,
  onEdit,
  onDelete,
  onToggleActive,
  getItemId,
  getItemStatus,
  emptyMessage = 'No se encontraron registros',
  showActions = true,
  onRowClick,
  renderAdditionalActions,
  rowsPerPage = 10,
}: Readonly<DataTableProps<T>>) {
  const [paginaActual, setPaginaActual] = React.useState(1);
  const totalColumns = columns.length + (showActions ? 1 : 0);

  const totalPaginas = Math.ceil(data.length / rowsPerPage);
  const indiceInicio = (paginaActual - 1) * rowsPerPage;
  const indiceFin = indiceInicio + rowsPerPage;
  const dataPaginada = data.slice(indiceInicio, indiceFin);

  React.useEffect(() => {
    setPaginaActual(1);
  }, [data.length]);

  return (
    <div className="pf-tarjeta max-w-full min-w-0 overflow-hidden">
      <div className="flex items-center justify-between gap-3 px-4 h-12 border-b border-zinc-200">
        <h2 className="text-sm font-semibold text-zinc-900">{title}</h2>
        <span className="text-xs text-zinc-500 tabular-nums">{data.length} {data.length === 1 ? 'registro' : 'registros'}</span>
      </div>

      {/* En pantallas angostas la tabla se desplaza a lo ancho dentro de esta caja */}
      <div className="overflow-x-auto">
        <table className="pf-tabla">
          <thead>
            <tr>
              {columns.map((column) => (
                <th key={column.key} scope="col" className={CLASE_ALINEACION[column.align ?? 'left']}>
                  {column.label}
                </th>
              ))}
              {showActions && (
                <th scope="col" className="text-right">
                  <span className="sr-only">Acciones</span>
                </th>
              )}
            </tr>
          </thead>
          <tbody>
            {dataPaginada.length === 0 ? (
              <tr className="hover:bg-transparent">
                <td colSpan={totalColumns} className="!h-auto">
                  <EstadoVacio icono={SearchX} titulo={emptyMessage} />
                </td>
              </tr>
            ) : (
              dataPaginada.map((item) => {
                const isActive = getItemStatus ? getItemStatus(item) : true;

                return (
                  <tr
                    key={getItemId(item)}
                    onClick={() => onRowClick?.(item)}
                    className={`${onRowClick ? 'cursor-pointer' : ''} ${isActive ? '' : 'text-zinc-400'}`}
                  >
                    {columns.map((column) => (
                      <td key={column.key} className={CLASE_ALINEACION[column.align ?? 'left']}>
                        {column.render
                          ? column.render(item)
                          : (item as Record<string, React.ReactNode>)[column.key]}
                      </td>
                    ))}
                    {showActions && (
                      <td className="text-right">
                        <div className="flex justify-end items-center gap-1">
                          {renderAdditionalActions?.(item)}

                          {onEdit && (
                            <button
                              type="button"
                              onClick={(e) => { e.stopPropagation(); onEdit(item); }}
                              className="pf-boton-icono"
                              title="Editar"
                              aria-label="Editar"
                            >
                              <Edit aria-hidden="true" size={16} />
                            </button>
                          )}

                          {isActive && onDelete && (
                            <button
                              type="button"
                              onClick={(e) => { e.stopPropagation(); onDelete(item); }}
                              className="pf-boton-icono hover:!bg-red-50 hover:!text-red-600"
                              title="Eliminar"
                              aria-label="Eliminar"
                            >
                              <Trash2 aria-hidden="true" size={16} />
                            </button>
                          )}

                          {!isActive && onToggleActive && (
                            <button
                              type="button"
                              onClick={(e) => { e.stopPropagation(); onToggleActive(item); }}
                              className="pf-boton-icono hover:!bg-emerald-50 hover:!text-emerald-700"
                              title="Activar"
                              aria-label="Activar"
                            >
                              <CheckCircle aria-hidden="true" size={16} />
                            </button>
                          )}
                        </div>
                      </td>
                    )}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {data.length > rowsPerPage && (
        <div className="border-t border-zinc-200 px-4 py-3">
          <Paginacion
            paginaActual={paginaActual}
            totalPaginas={totalPaginas}
            indiceInicio={indiceInicio}
            indiceFin={indiceFin}
            totalItems={data.length}
            onCambiarPagina={setPaginaActual}
            nombreEntidad={title.toLowerCase()}
          />
        </div>
      )}
    </div>
  );
}

export default DataTable;