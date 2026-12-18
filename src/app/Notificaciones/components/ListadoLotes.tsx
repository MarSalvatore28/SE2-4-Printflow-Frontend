import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertCircle, Eye, Loader2, RotateCcw } from 'lucide-react';
import DataTable from '@components/Shared/DataTable';
import { ETIQUETA_ESTADO_LOTE, type EstadoLote, type Lote } from '@app/Notificaciones/types/notificaciones';
import { EstadoLoteBadge } from '@app/Notificaciones/components/EstadoLoteBadge';
import { fetchLotes } from '@services/Notificaciones/Lotes.service';
import BusquedaInteligenteClientes from '@app/Clientes/components/BusquedaInteligenteClientes';
import type { ClienteParaTabla } from '@models/Cliente/cliente.types';
import { fetchAllClientes } from '@services/Clientes/clientes.service';

const ESTADOS = Object.keys(ETIQUETA_ESTADO_LOTE) as EstadoLote[];

interface ListadoLotesProps {
  // Cambia cuando hay que recargar (aviso del socket, lote aprobado o rechazado)
  recarga: number;
  onVerDetalle: (loteId: number) => void;
}

const Fecha = ({ valor }: { valor: string | null }) =>
  valor ? (
    <div className="flex flex-col tabular-nums">
      <span className="text-sm text-zinc-900 whitespace-nowrap">
        {new Date(valor).toLocaleDateString('es-EC', { timeZone: 'America/Guayaquil', year: 'numeric', month: 'short', day: 'numeric' })}
      </span>
      <span className="text-xs text-zinc-500 whitespace-nowrap">
        {new Date(valor).toLocaleTimeString('es-EC', { timeZone: 'America/Guayaquil', hour: '2-digit', minute: '2-digit' })}
      </span>
    </div>
  ) : (
    <span className="text-zinc-400">—</span>
  );

// Lotes recibidos por la ingesta con su estado (S2-05)
export const ListadoLotes = ({ recarga, onVerDetalle }: ListadoLotesProps) => {
  const [lotes, setLotes] = useState<Lote[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filtros: estado, cliente y rango de la fecha de recepción
  const [estado, setEstado] = useState<EstadoLote | ''>('');
  const [cliente, setCliente] = useState<ClienteParaTabla | null>(null);
  const [desde, setDesde] = useState('');
  const [hasta, setHasta] = useState('');
  const [clientes, setClientes] = useState<ClienteParaTabla[]>([]);
  // Cambiarla vuelve a montar el buscador de clientes vacío
  const [claveBuscador, setClaveBuscador] = useState(0);

  const rangoInvalido = Boolean(desde && hasta && desde > hasta);
  const hayFiltros = Boolean(estado || cliente || desde || hasta);
  const sufijoFiltros = hayFiltros ? ' con los filtros aplicados' : '';

  useEffect(() => {
    fetchAllClientes()
      .then(setClientes)
      .catch(() => setClientes([]));
  }, []);

  const cargar = useCallback(async () => {
    if (rangoInvalido) return;
    try {
      setLotes(await fetchLotes({ estado, cliente_id: cliente?.id_cliente ?? null, desde, hasta }));
      setError(null);
    } catch {
      setError('No se pudieron cargar los lotes. Inténtalo de nuevo.');
    } finally {
      setCargando(false);
    }
  }, [estado, cliente, desde, hasta, rangoInvalido]);

  useEffect(() => {
    void cargar();
  }, [cargar, recarga]);

  // De la recepción más reciente a la más antigua (la API ya ordena así; se asegura aquí)
  const lotesOrdenados = useMemo(
    () => [...lotes].sort((a, b) => Date.parse(b.fecha_carga) - Date.parse(a.fecha_carga) || b.id_lote - a.id_lote),
    [lotes]
  );

  const limpiarFiltros = () => {
    setEstado('');
    setCliente(null);
    setDesde('');
    setHasta('');
    setClaveBuscador((n) => n + 1);
  };

  const columnas = [
    {
      key: 'lote',
      label: 'Lote',
      render: (l: Lote) => (
        <div className="flex flex-col">
          <span className="font-mono text-[13px] font-medium text-zinc-900 whitespace-nowrap">{l.codigo_referencia}</span>
          {l.periodo && <span className="text-xs text-zinc-500 tabular-nums">Período {l.periodo}</span>}
        </div>
      ),
    },
    {
      key: 'cliente',
      label: 'Cliente',
      render: (l: Lote) =>
        l.clientes.length ? (
          <span className="text-sm text-zinc-900">{l.clientes.map((c) => c.nombre).join(', ')}</span>
        ) : (
          <span className="text-sm text-zinc-400">Sin cliente identificado</span>
        ),
    },
    {
      key: 'estado',
      label: 'Estado',
      render: (l: Lote) => (
        <div className="flex flex-col items-start gap-1 max-w-[16rem] py-2">
          <EstadoLoteBadge estado={l.estado} title={l.motivo ?? undefined} />
          {l.motivo && l.estado !== 'PENDIENTE' && (
            <span className="text-xs text-zinc-500 line-clamp-2" title={l.motivo}>{l.motivo}</span>
          )}
        </div>
      ),
    },
    {
      key: 'fecha_recepcion',
      label: 'Fecha de recepción ↓',
      render: (l: Lote) => <Fecha valor={l.fecha_carga} />,
    },
    {
      key: 'fecha_procesamiento',
      label: 'Fecha de procesamiento',
      render: (l: Lote) => <Fecha valor={l.fecha_procesamiento} />,
    },
    {
      key: 'reportes',
      label: 'Reportes',
      align: 'right' as const,
      render: (l: Lote) => (
        <div className="flex flex-col items-end tabular-nums">
          <span className="text-sm text-zinc-900">{l.total_registros_cargados}</span>
          {l.reportes_con_error > 0 && <span className="text-xs text-red-600">{l.reportes_con_error} con error</span>}
        </div>
      ),
    },
    {
      key: 'detalle',
      label: 'Detalle',
      align: 'right' as const,
      render: (l: Lote) => (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onVerDetalle(l.id_lote);
          }}
          className="pf-boton-secundario !h-8 !px-2.5 text-[13px]"
          title="Ver detalle del lote"
        >
          <Eye aria-hidden="true" className="h-4 w-4 text-zinc-500" />
          Ver detalle
        </button>
      ),
    },
  ];

  const etiquetaCampo = 'pf-label';

  // Lotes: cargando, el error o la tabla
  const renderLotes = () => {
    if (cargando) {
      return (
        <div role="status" className="pf-tarjeta flex items-center justify-center gap-2 py-16 text-sm text-zinc-500">
          <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
          Cargando lotes…
        </div>
      );
    }
    if (error) {
      return (
        <div role="alert" className="flex items-center gap-2 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          <AlertCircle aria-hidden="true" className="h-4 w-4 flex-shrink-0" />
          {error}
        </div>
      );
    }
    return (
      <DataTable<Lote>
        title="Lotes recibidos"
        columns={columnas}
        data={lotesOrdenados}
        getItemId={(l) => l.id_lote}
        emptyMessage={hayFiltros ? 'Ningún lote cumple los filtros.' : 'No hay lotes recibidos.'}
        rowsPerPage={10}
        showActions={false}
      />
    );
  };

  return (
    <div>
      <div className="mb-4" data-testid="filtros-lotes">
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3 items-end">
          <div>
            <label htmlFor="filtro-estado" className={etiquetaCampo}>Estado</label>
            <select
              id="filtro-estado"
              value={estado}
              onChange={(e) => setEstado(e.target.value as EstadoLote | '')}
              className="pf-select"
            >
              <option value="">Todos los estados</option>
              {ESTADOS.map((e) => (
                <option key={e} value={e}>{ETIQUETA_ESTADO_LOTE[e]}</option>
              ))}
            </select>
          </div>
          <div>
            <span className={etiquetaCampo}>Cliente</span>
            <BusquedaInteligenteClientes
              key={claveBuscador}
              itemsCompletos={clientes}
              onSeleccionar={setCliente}
              onClear={() => setCliente(null)}
              placeholder="Todos los clientes"
            />
          </div>
          <div>
            <label htmlFor="filtro-desde" className={etiquetaCampo}>Recibido desde</label>
            <input
              id="filtro-desde"
              type="date"
              value={desde}
              max={hasta || undefined}
              onChange={(e) => setDesde(e.target.value)}
              className="pf-input"
            />
          </div>
          <div>
            <label htmlFor="filtro-hasta" className={etiquetaCampo}>Recibido hasta</label>
            <input
              id="filtro-hasta"
              type="date"
              value={hasta}
              min={desde || undefined}
              onChange={(e) => setHasta(e.target.value)}
              className="pf-input"
            />
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 mt-2 text-xs">
          <span className={rangoInvalido ? 'text-red-600' : 'text-zinc-500'}>
            {rangoInvalido
              ? 'La fecha «desde» no puede ser posterior a la fecha «hasta».'
              : `${lotes.length} lote(s)${sufijoFiltros} · del más reciente al más antiguo`}
          </span>
          {hayFiltros && (
            <button type="button" onClick={limpiarFiltros} className="pf-boton-fantasma !h-7 !px-2 text-xs">
              <RotateCcw aria-hidden="true" className="h-3.5 w-3.5" />
              Limpiar filtros
            </button>
          )}
        </div>
      </div>

      {renderLotes()}
    </div>
  );
};
