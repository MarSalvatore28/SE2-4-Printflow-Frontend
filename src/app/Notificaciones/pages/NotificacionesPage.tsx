import React, { useState, useEffect, useCallback } from "react";
import { AlertCircle, Check, CheckCheck, Eye, Loader2, RefreshCw, Trash2, X } from "lucide-react";
import DataTable from "@components/Shared/DataTable";
import { BuscadorInteligente } from "@components/Shared/BuscadorInteligente";
import ModalConfirmacion from "@components/Shared/ModalConfirmacion";
import { ErrorAprobacion, type Lote, type Notificacion } from "@app/Notificaciones/types/notificaciones";
import { EstadoLoteBadge } from "@app/Notificaciones/components/EstadoLoteBadge";
import { fetchLotes } from "@services/Notificaciones/Lotes.service";
import {
  fetchAllNotificaciones,
  getNotificacionesNoLeidas,
  marcarComoLeida,
  marcarTodasComoLeidas,
  deleteNotificacion,
  contarNoLeidas,
  aprobarNotificacion,
  rechazarNotificacion,
} from "@services/Notificaciones/Notificaciones.service";
import { DetalleLoteModal } from "@app/Notificaciones/components/DetalleLoteModal";
import { ListadoLotes } from "@app/Notificaciones/components/ListadoLotes";
import { useNotification } from "@context/NotificationContext";
import { usePermisos } from "@hooks/usePermisos";
import { filtrarNotificaciones, loteAccionable, notificacionEliminable } from "@app/Notificaciones/utils/notificacionesFiltro";
import { CLASE_BARRA_PESTANAS, clasePestana } from "@utils/pestanas";
import { Boton } from "@components/ui/Boton";
import { EncabezadoPagina } from "@components/ui/EncabezadoPagina";

type Pestana = "todas" | "no-leidas" | "lotes";

const TEXTOS_TABLA = {
  "no-leidas": { titulo: "Notificaciones no leídas", vacia: "¡Genial! No tienes notificaciones sin leer." },
  todas: { titulo: "Todas las notificaciones", vacia: "No hay notificaciones en el sistema." },
  lotes: { titulo: "Todas las notificaciones", vacia: "No hay notificaciones en el sistema." },
};

// Notificaciones de la pestaña, estado de cada lote y total sin leer
const cargarNotificaciones = async (pestana: Pestana) => {
  const data = pestana === "no-leidas" ? await getNotificacionesNoLeidas() : await fetchAllNotificaciones();
  // Si falla, la tabla sigue sin el estado del lote
  const lotes = await fetchLotes().catch(() => [] as Lote[]);
  const total = await contarNoLeidas();
  return { data, lotes, total };
};

// Datos secundarios de la notificación en una línea gris: tipo, lote, registros, período, usuario
const DetallesNotificacion = ({ notif, lote }: { notif: Notificacion; lote?: Lote }) => (
  <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-zinc-500">
    {notif.tipo_nombre && <span className="whitespace-nowrap">{notif.tipo_nombre}</span>}
    {notif.codigo_lote && (
      <span className="whitespace-nowrap font-mono text-zinc-600">Lote: {notif.codigo_lote}</span>
    )}
    {lote && (
      <EstadoLoteBadge
        estado={lote.estado}
        title={lote.motivo ?? undefined}
      />
    )}
    {notif.total_registros !== undefined && (
      <span className="whitespace-nowrap tabular-nums">Registros: {notif.total_registros}</span>
    )}
    {notif.periodo && (
      <span className="whitespace-nowrap tabular-nums">Período: {notif.periodo}</span>
    )}
    {notif.usuario_nombre && (
      <span className="whitespace-nowrap">Usuario: {notif.usuario_nombre}</span>
    )}
  </div>
);

const NotificacionesPage = () => {
  // version sube cada vez que llega un aviso por el socket
  const { refresh: refrescarCampana, version } = useNotification();
  // Aprobar o rechazar lotes y eliminar notificaciones: admin y operador (el auditor solo consulta)
  const { puedeAprobarLotes, puedeEliminarNotificaciones } = usePermisos();
  const [allNotificaciones, setAllNotificaciones] = useState<Notificacion[]>(
    [],
  );
  const [filteredNotificaciones, setFilteredNotificaciones] = useState<
    Notificacion[]
  >([]);
  const [filterTerm, setFilterTerm] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<Pestana>("no-leidas");
  // Estado actual de cada lote (Pendiente, Procesado, Descartado, Error) por id
  const [lotesPorId, setLotesPorId] = useState<Map<number, Lote>>(new Map());
  // Sube al aprobar o rechazar un lote desde el detalle: recarga el listado de lotes
  const [recargaLotes, setRecargaLotes] = useState(0);
  const [totalNoLeidas, setTotalNoLeidas] = useState<number>(0);
  const [selectedLote, setSelectedLote] = useState<number | string | null>(
    null,
  );
  // Fecha de corte del último lote abierto en el detalle (solo vale para ese lote)
  const [fechaCorte, setFechaCorte] = useState<{ loteId: number | string; fecha: string } | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [modalConfig, setModalConfig] = useState<{
    title: string;
    message: string | React.ReactNode;
    type: "delete" | "activate" | "warning" | "info";
    action: (inputValue?: string) => void;
    confirmText?: string;
    showInput?: boolean;
    inputPlaceholder?: string;
    showCancel?: boolean;
  }>({
    title: "",
    message: "",
    type: "info",
    action: () => { },
  });

  const fetchNotificaciones = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data, lotes, total } = await cargarNotificaciones(activeTab);
      setAllNotificaciones(data);
      setFilteredNotificaciones(data);
      setLotesPorId(new Map(lotes.map((l) => [l.id_lote, l])));
      setTotalNoLeidas(total);
    } catch (err) {
      console.error("Error fetching notificaciones:", err);
      setError(
        "Error al cargar las notificaciones. Inténtalo de nuevo.",
      );
    } finally {
      setLoading(false);
    }
  }, [activeTab]);

  const handleMarcarLeida = async (notificacion: Notificacion) => {
    try {
      await marcarComoLeida(notificacion.id_notificacion);

      setAllNotificaciones((prev) =>
        prev.map((n) =>
          n.id_notificacion === notificacion.id_notificacion
            ? { ...n, leida: true, fecha_lectura: new Date().toISOString() }
            : n,
        ),
      );

      if (activeTab === "no-leidas") {
        setAllNotificaciones((prev) =>
          prev.filter(
            (n) => n.id_notificacion !== notificacion.id_notificacion,
          ),
        );
        setFilteredNotificaciones((prev) =>
          prev.filter(
            (n) => n.id_notificacion !== notificacion.id_notificacion,
          ),
        );
      }

      setTotalNoLeidas((prev) => Math.max(0, prev - 1));
      void refrescarCampana();
    } catch (err) {
      console.error("Error marcando notificación como leída:", err);
      setError("No se pudo marcar la notificación como leída.");
    }
  };

  const handleMarcarTodasLeidas = async () => {
    try {
      await marcarTodasComoLeidas();
      await fetchNotificaciones();
      void refrescarCampana();
    } catch (err) {
      console.error("Error marcando todas como leídas:", err);
      setError("No se pudieron marcar todas las notificaciones como leídas.");
    }
  };

  const handleAprobarLote = (notif: Notificacion) => {
    if (!notif.id_notificacion) {
      setError("Error: La notificación no tiene un ID válido.");
      return;
    }

    setModalConfig({
      title: 'Aprobar lote',
      message: (
        <div>
          <p>¿Estás seguro de aprobar este lote?</p>
          <p className="mt-2 text-sm text-zinc-500">Se moverán los registros a reportes oficiales y se eliminarán de staging.</p>
        </div>
      ),
      type: 'activate',
      confirmText: 'Aprobar',
      action: async () => {
        try {
          // Sin período, la API usa el del lote; la fecha de corte solo si es de este lote
          await aprobarNotificacion(notif.id_notificacion, {
            fecha_corte: fechaCorte?.loteId === notif.lote_id ? fechaCorte.fecha : undefined,
          });
          await fetchNotificaciones();
          void refrescarCampana();

          setModalConfig({
            title: 'Lote aprobado',
            message: 'El lote ha sido aprobado exitosamente.',
            type: 'activate',
            confirmText: 'Aceptar',
            showCancel: false,
            action: () => setModalOpen(false)
          });
          setModalOpen(true);

        } catch (err: unknown) {
          // Errores de validación (409): se listan
          if (err instanceof ErrorAprobacion) {
            const listaErrores = err.errores;

            setModalConfig({
              title: 'Validación fallida',
              type: 'warning',
              confirmText: 'Entendido',
              showCancel: false,
              action: () => setModalOpen(false),
              message: (
                <div className="text-left mt-2">
                  <p className="text-sm font-medium text-red-700 mb-2">No se puede aprobar el lote por las siguientes inconsistencias:</p>
                  <div className="bg-red-50 px-3 py-2.5 rounded-md border border-red-200 max-h-48 overflow-y-auto">
                    <ul className="list-disc pl-5 text-sm text-red-800 space-y-1">
                      {listaErrores.map((msg: string, idx: number) => (
                        <li key={idx}>{msg}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              )
            });
          } else {
            // Error genérico
            setModalConfig({
              title: 'Error',
              message: (err instanceof Error && err.message) || 'Ocurrió un error inesperado al aprobar el lote.',
              type: 'warning',
              confirmText: 'Cerrar',
              showCancel: false,
              action: () => setModalOpen(false)
            });
          }
          setModalOpen(true);
        }
      }
    });
    setModalOpen(true);
  };

  const handleRechazarLote = (notif: Notificacion) => {
    if (!notif.id_notificacion) {
      setError("Error: La notificación no tiene un ID válido.");
      return;
    }

    setModalConfig({
      title: "Rechazar lote",
      message: (
        <div>
          <p>
            ¿Estás seguro de rechazar este lote?
          </p>
          <p className="mt-2 text-sm text-red-700">
            Esta acción es irreversible. Se eliminarán los datos de staging.
          </p>
          <p className="mt-1 text-xs text-zinc-500">
            Indica el motivo del rechazo:
          </p>
        </div>
      ),
      type: "delete",
      confirmText: "Rechazar",
      showInput: true,
      inputPlaceholder: "Escribe el motivo del rechazo…",
      action: async (motivoInput) => {
        try {
          await rechazarNotificacion(notif.id_notificacion, motivoInput || undefined);
          await fetchNotificaciones();
          void refrescarCampana();

          setModalConfig({
            title: "Lote rechazado",
            message:
              "El lote ha sido rechazado correctamente. Los registros de carga se han eliminado.",
            type: "activate",
            confirmText: "Aceptar",
            showCancel: false,
            action: () => setModalOpen(false),
          });
          setModalOpen(true);
        } catch (err: unknown) {
          console.error("Error rechazando lote:", err);
          setError((err instanceof Error && err.message) || "No se pudo rechazar el lote.");
        }
      },
    });
    setModalOpen(true);
  };

  const handleEliminarNotificacion = (notificacion: Notificacion) => {
    setModalConfig({
      title: "Eliminar notificación",
      message:
        "¿Estás seguro de que deseas eliminar esta notificación? Esta acción no se puede deshacer.",
      type: "delete",
      confirmText: "Eliminar",
      action: async () => {
        try {
          await deleteNotificacion(notificacion.id_notificacion);

          setAllNotificaciones((prev) =>
            prev.filter(
              (n) => n.id_notificacion !== notificacion.id_notificacion,
            ),
          );
          setFilteredNotificaciones((prev) =>
            prev.filter(
              (n) => n.id_notificacion !== notificacion.id_notificacion,
            ),
          );

          if (!notificacion.leida) {
            setTotalNoLeidas((prev) => Math.max(0, prev - 1));
          }
        } catch (err) {
          console.error("Error eliminando notificación:", err);
          setError("No se pudo eliminar la notificación.");
        }
      },
    });
    setModalOpen(true);
  };

  const handleSearch = (term: string) => {
    setFilterTerm(term);

    if (!term.trim()) {
      setFilteredNotificaciones(allNotificaciones);
      return;
    }

    setFilteredNotificaciones(filtrarNotificaciones(allNotificaciones, term));
  };

  const handleRefresh = () => {
    setFilterTerm("");
    void fetchNotificaciones();
  };

  useEffect(() => {
    void fetchNotificaciones();
  }, [fetchNotificaciones]);

  // Llegó una notificación o cambió un lote (socket): recargar la lista
  const versionAnterior = React.useRef(version);
  useEffect(() => {
    if (version !== versionAnterior.current) {
      versionAnterior.current = version;
      void fetchNotificaciones();
    }
  }, [version, fetchNotificaciones]);

  const fechaCorta = (fecha: string) =>
    new Date(fecha).toLocaleDateString("es-EC", { timeZone: 'America/Guayaquil',
      year: "numeric",
      month: "short",
      day: "numeric",
    });

  const columns = [
    {
      key: "contenido",
      label: "Notificación",
      render: (notif: Notificacion) => (
        <div className="flex gap-3 py-3 min-w-[18rem]">
          <span
            aria-hidden="true"
            className={`mt-1.5 h-2 w-2 flex-shrink-0 rounded-full ${notif.leida ? "bg-transparent" : "bg-granate-600"}`}
          />
          <div className="min-w-0">
            <span className="sr-only">{notif.leida ? "Leída: " : "No leída: "}</span>
            <p className={`text-sm ${notif.leida ? "text-zinc-700" : "font-medium text-zinc-900"}`}>
              {notif.titulo}
            </p>
            <p className="mt-0.5 text-[13px] text-zinc-500">{notif.mensaje}</p>
            <DetallesNotificacion
              notif={notif}
              lote={notif.lote_id ? lotesPorId.get(notif.lote_id) : undefined}
            />
          </div>
        </div>
      ),
    },
    {
      key: "fecha",
      label: "Fecha",
      align: "right" as const,
      render: (notif: Notificacion) => (
        <div className="flex flex-col items-end tabular-nums">
          <span className="text-sm text-zinc-700 whitespace-nowrap">
            {fechaCorta(notif.fecha_creacion)}
          </span>
          <span className="text-xs text-zinc-500 whitespace-nowrap">
            {new Date(notif.fecha_creacion).toLocaleTimeString("es-EC", { timeZone: 'America/Guayaquil',
              hour: "2-digit",
              minute: "2-digit",
            })}
          </span>
          {notif.fecha_lectura && (
            <span className="text-xs text-zinc-400 whitespace-nowrap">
              Leída:{" "}
              {new Date(notif.fecha_lectura).toLocaleDateString("es-EC", { timeZone: 'America/Guayaquil',
                month: "short",
                day: "numeric",
              })}
            </span>
          )}
        </div>
      ),
    },
    {
      key: "acciones",
      label: "Acciones",
      align: "right" as const,
      render: (notif: Notificacion) => (
        <div className="flex items-center justify-end gap-1">
          {notif.lote_id && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setSelectedLote(notif.lote_id!);
              }}
              className="pf-boton-secundario !h-8 !px-2.5 text-[13px] mr-1"
              title="Ver detalle del lote"
            >
              <Eye aria-hidden="true" className="h-4 w-4 text-zinc-500" />
              Ver detalle
            </button>
          )}
          {puedeAprobarLotes && loteAccionable(notif, lotesPorId) ? (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleAprobarLote(notif);
                }}
                className="pf-boton-icono hover:!bg-emerald-50 hover:!text-emerald-700"
                title="Aprobar lote"
                aria-label="Aprobar lote"
              >
                <Check aria-hidden="true" className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleRechazarLote(notif);
                }}
                className="pf-boton-icono hover:!bg-red-50 hover:!text-red-600"
                title="Rechazar lote"
                aria-label="Rechazar lote"
              >
                <X aria-hidden="true" className="h-4 w-4" />
              </button>
            </>
          ) : (
            !notif.leida && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  void handleMarcarLeida(notif);
                }}
                className="pf-boton-fantasma !h-8 !px-2.5 text-[13px]"
                title="Marcar como leída"
              >
                <Check aria-hidden="true" className="h-4 w-4" />
                Marcar leída
              </button>
            )
          )}

          {notificacionEliminable(notif) && puedeEliminarNotificaciones && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleEliminarNotificacion(notif);
              }}
              className="pf-boton-icono hover:!bg-red-50 hover:!text-red-600"
              title="Eliminar notificación"
              aria-label="Eliminar notificación"
            >
              <Trash2 aria-hidden="true" className="h-4 w-4" />
            </button>
          )}
        </div>
      ),
    },
  ];

  // Contenido: cargando, el error o la pestaña elegida
  const renderContenido = () => {
    if (loading) {
      return (
        <div role="status" className="pf-tarjeta flex items-center justify-center gap-2 py-16 text-sm text-zinc-500">
          <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
          Cargando notificaciones…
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
      <DataTable<Notificacion>
        title={TEXTOS_TABLA[activeTab].titulo}
        columns={columns}
        data={filteredNotificaciones}
        getItemId={(notif) => notif.id_notificacion}
        emptyMessage={TEXTOS_TABLA[activeTab].vacia}
        rowsPerPage={10}
        showActions={false}
      />
    );
  };

  return (
    <div>
      <EncabezadoPagina
        titulo="Notificaciones"
        descripcion={totalNoLeidas > 0
          ? `Tienes ${totalNoLeidas} notificación${totalNoLeidas !== 1 ? "es" : ""} sin leer. Aquí también revisas los lotes de contadores que llegan.`
          : "Avisos del sistema y lotes de contadores que llegan para revisar."}
        acciones={totalNoLeidas > 0 && activeTab === "no-leidas" ? (
          <Boton
            variante="secundario"
            icono={<CheckCheck aria-hidden="true" className="h-4 w-4" />}
            onClick={handleMarcarTodasLeidas}
          >
            Marcar todas como leídas
          </Boton>
        ) : undefined}
      />

      <div className={CLASE_BARRA_PESTANAS}>
        <button
          type="button"
          onClick={() => setActiveTab("no-leidas")}
          className={clasePestana(activeTab === "no-leidas")}
        >
          No leídas
          {totalNoLeidas > 0 && (
            <span className="inline-flex min-w-[1.25rem] items-center justify-center rounded-full bg-granate-50 px-1.5 text-xs font-medium leading-5 text-granate-700 tabular-nums">
              {totalNoLeidas}
            </span>
          )}
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("todas")}
          className={clasePestana(activeTab === "todas")}
        >
          Todas
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("lotes")}
          className={clasePestana(activeTab === "lotes")}
        >
          Lotes
        </button>
      </div>

      {activeTab === "lotes" ? (
        <ListadoLotes
          recarga={version + recargaLotes}
          onVerDetalle={(loteId) => setSelectedLote(loteId)}
        />
      ) : (
      <>

      <div className="mb-4">
        <div className="flex flex-col md:flex-row gap-3 md:items-end">
          <div className="flex-1 w-full">
            <label htmlFor="buscar-notificacion" className="pf-label">
              Buscar notificación
            </label>
            <BuscadorInteligente<Notificacion>
              inputId="buscar-notificacion"
              placeholder="Buscar por título, mensaje, lote..."
              buscarFn={async (termino: string) => filtrarNotificaciones(allNotificaciones, termino)}
              onSeleccionar={(notif: Notificacion) => {
                setFilteredNotificaciones([notif]);
              }}
              renderItem={(notif: Notificacion) => (
                <div>
                  <div className="text-sm font-medium text-zinc-900">
                    {notif.titulo}
                  </div>
                  <div className="text-xs text-zinc-500 mt-0.5">
                    {notif.mensaje}
                  </div>
                  {notif.codigo_lote && (
                    <div className="text-xs text-zinc-600 mt-0.5 font-mono">
                      Lote: {notif.codigo_lote}
                    </div>
                  )}
                </div>
              )}
              getItemKey={(notif: Notificacion) => notif.id_notificacion}
              getItemLabel={(notif: Notificacion) => notif.titulo}
              minCaracteres={1}
              itemsCompletos={allNotificaciones}
              onEnter={(term: string) => handleSearch(term)}
              onClear={() => {
                setFilterTerm("");
                setFilteredNotificaciones(allNotificaciones);
              }}
              onSearchClick={(term: string) => handleSearch(term)}
            />
          </div>
          <Boton
            variante="secundario"
            icono={<RefreshCw aria-hidden="true" className="h-4 w-4" />}
            onClick={handleRefresh}
          >
            Actualizar
          </Boton>
        </div>
        {filterTerm && (
          <div className="mt-2 flex items-center gap-2 text-xs text-zinc-500">
            <span>Filtrado por «{filterTerm}»</span>
            <button
              type="button"
              onClick={() => {
                setFilterTerm("");
                setFilteredNotificaciones(allNotificaciones);
              }}
              className="pf-boton-fantasma !h-6 !px-1.5 text-xs"
            >
              Limpiar <X aria-hidden="true" className="h-3 w-3" />
            </button>
          </div>
        )}
      </div>

      {renderContenido()}
      </>
      )}

      {selectedLote && (
        <DetalleLoteModal
          loteId={selectedLote}
          onClose={() => setSelectedLote(null)}
          onFechaCorteChange={(fecha) => setFechaCorte({ loteId: selectedLote, fecha })}
          onLoteActualizado={() => {
            void fetchNotificaciones();
            setRecargaLotes((n) => n + 1);
          }}
        />
      )}

      <ModalConfirmacion
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onConfirm={modalConfig.action}
        title={modalConfig.title}
        message={modalConfig.message}
        type={modalConfig.type}
        confirmText={modalConfig.confirmText}
        showInput={modalConfig.showInput}
        inputPlaceholder={modalConfig.inputPlaceholder}
        showCancel={modalConfig.showCancel}
      />
    </div>
  );
};

export default NotificacionesPage;