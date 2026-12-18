import { Etiqueta, type TonoEtiqueta } from '@components/ui/Etiqueta';
import { ETIQUETA_ESTADO_LOTE, type EstadoLote } from '@app/Notificaciones/types/notificaciones';

const TONO: Record<EstadoLote, TonoEtiqueta> = {
  PENDIENTE: 'aviso',
  PROCESADO: 'exito',
  DESCARTADO: 'neutro',
  ERROR: 'peligro',
};

// Estado de un lote con las palabras del plan: Pendiente, Procesado, Descartado, Error
export const EstadoLoteBadge = ({ estado, title }: { estado: EstadoLote; title?: string }) => (
  <span className="inline-flex" title={title} data-estado={estado}>
    <Etiqueta tono={TONO[estado] ?? 'aviso'} punto>
      {ETIQUETA_ESTADO_LOTE[estado] ?? estado}
    </Etiqueta>
  </span>
);
