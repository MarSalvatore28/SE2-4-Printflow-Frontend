import { useCallback, useEffect, useMemo, useState, type FC } from 'react';
import { Plus, RefreshCw, Info, Loader2, RotateCcw } from 'lucide-react';
import { Boton } from '@components/ui/Boton';
import { Tarjeta } from '@components/ui/Tarjeta';
import ModalConfirmacion from '@components/Shared/ModalConfirmacion';
import ReemplazoForm from '@app/Maquinas/components/ReemplazoForm';
import ReemplazoList from '@app/Maquinas/components/ReemplazoList';
import { fetchAllMaquinas } from '@services/Maquinas/maquinas.service';
import { fetchReemplazos, createReemplazo, fetchTiposCambio, anularReemplazo } from '@services/Maquinas/reemplazos.service';
import type { Maquina } from '@models/Maquina/maquina.types';
import type { Reemplazo, ReemplazoFormData } from '@models/Maquina/reemplazo.types';

interface ReemplazosSeccionProps {
    /** Solo un administrador registra y anula reemplazos; el resto solo los ve */
    puedeRegistrar: boolean;
    /** Avisa a la pantalla de Máquinas que cambiaron las asignaciones */
    onRegistrado: () => void;
}

const mensajeDe = (err: unknown, porDefecto: string) =>
    err instanceof Error && err.message ? err.message : porDefecto;

export const ReemplazosSeccion: FC<ReemplazosSeccionProps> = ({ puedeRegistrar, onRegistrado }) => {
    const [reemplazos, setReemplazos] = useState<Reemplazo[]>([]);
    const [cargando, setCargando] = useState(true);
    const [errorCarga, setErrorCarga] = useState<string | null>(null);

    const [filtroPeriodo, setFiltroPeriodo] = useState('');
    const [filtroCliente, setFiltroCliente] = useState('');
    const [filtroSerie, setFiltroSerie] = useState('');

    const [formAbierto, setFormAbierto] = useState(false);
    const [formKey, setFormKey] = useState(0);
    const [maquinas, setMaquinas] = useState<Maquina[]>([]);
    const [tipos, setTipos] = useState<string[]>([]);
    const [preparando, setPreparando] = useState(false);
    const [guardando, setGuardando] = useState(false);
    const [errorForm, setErrorForm] = useState<string | null>(null);
    const [exito, setExito] = useState({ abierto: false, mensaje: '' });

    // Anular un reemplazo registrado por error
    const [aAnular, setAAnular] = useState<Reemplazo | null>(null);
    const [anulandoId, setAnulandoId] = useState<number | null>(null);
    const [resultadoAnulacion, setResultadoAnulacion] = useState({ abierto: false, ok: false, mensaje: '' });

    const cargarReemplazos = useCallback(async () => {
        setCargando(true);
        try {
            setReemplazos(await fetchReemplazos());
            setErrorCarga(null);
        } catch (err) {
            setErrorCarga(mensajeDe(err, 'Error al cargar los reemplazos'));
        } finally {
            setCargando(false);
        }
    }, []);

    useEffect(() => {
        let cancelado = false;
        fetchReemplazos()
            .then(lista => { if (!cancelado) { setReemplazos(lista); setErrorCarga(null); } })
            .catch(err => { if (!cancelado) setErrorCarga(mensajeDe(err, 'Error al cargar los reemplazos')); })
            .finally(() => { if (!cancelado) setCargando(false); });
        return () => { cancelado = true; };
    }, []);

    // Al abrir el formulario se leen de nuevo las máquinas: la saliente debe estar asignada y la entrante libre AHORA
    const abrirFormulario = async () => {
        setPreparando(true);
        setErrorForm(null);
        try {
            const [lista, listaTipos] = await Promise.all([fetchAllMaquinas(), tipos.length ? Promise.resolve(tipos) : fetchTiposCambio()]);
            setMaquinas(lista);
            setTipos(listaTipos);
            setFormKey(k => k + 1);
            setFormAbierto(true);
        } catch (err) {
            setErrorCarga(mensajeDe(err, 'No se pudieron cargar las máquinas'));
        } finally {
            setPreparando(false);
        }
    };

    const guardar = async (datos: ReemplazoFormData) => {
        setGuardando(true);
        setErrorForm(null);
        try {
            const nuevo = await createReemplazo(datos);
            setReemplazos(prev => [nuevo, ...prev]);
            setExito({
                abierto: true,
                mensaje: `Reemplazo registrado: ${nuevo.saliente_serie} quedó retirada y ${nuevo.entrante_serie} asignada en ${nuevo.cliente_nombre} · ${nuevo.area_nombre}. El consumo de ${nuevo.periodo_afectado} sumará las dos máquinas al aprobar el lote.`
            });
            onRegistrado();
        } catch (err) {
            setErrorForm(mensajeDe(err, 'No se pudo registrar el reemplazo'));
        } finally {
            setGuardando(false);
        }
    };

    const anular = async (reemplazo: Reemplazo, motivo?: string) => {
        setAnulandoId(reemplazo.id_maquina_cambio);
        try {
            await anularReemplazo(reemplazo.id_maquina_cambio, motivo);
            // El listado no trae los anulados
            setReemplazos(prev => prev.filter(r => r.id_maquina_cambio !== reemplazo.id_maquina_cambio));
            setResultadoAnulacion({
                abierto: true,
                ok: true,
                mensaje: `Reemplazo anulado: ${reemplazo.saliente_serie} vuelve a estar asignada en ${reemplazo.cliente_nombre} · ${reemplazo.area_nombre} y ${reemplazo.entrante_serie} quedó libre.`
            });
            onRegistrado();
        } catch (err) {
            setResultadoAnulacion({ abierto: true, ok: false, mensaje: mensajeDe(err, 'No se pudo anular el reemplazo') });
        } finally {
            setAnulandoId(null);
        }
    };

    const cerrarResultadoAnulacion = () => setResultadoAnulacion(prev => ({ ...prev, abierto: false }));

    const cerrarExito = () => {
        setExito(prev => ({ ...prev, abierto: false }));
        setFormAbierto(false);
    };

    const clientes = useMemo(() => {
        const mapa = new Map<number, string>();
        reemplazos.forEach(r => mapa.set(r.cliente_id, r.cliente_nombre));
        return [...mapa].sort((a, b) => a[1].localeCompare(b[1]));
    }, [reemplazos]);

    const visibles = useMemo(() => {
        const serie = filtroSerie.trim().toUpperCase();
        return reemplazos.filter(r =>
            (!filtroPeriodo || r.periodo_afectado === filtroPeriodo) &&
            (!filtroCliente || String(r.cliente_id) === filtroCliente) &&
            (!serie || r.saliente_serie.includes(serie) || r.entrante_serie.includes(serie))
        );
    }, [reemplazos, filtroPeriodo, filtroCliente, filtroSerie]);

    const hayFiltros = Boolean(filtroPeriodo || filtroCliente || filtroSerie);

    // Lista: cargando, el error o los reemplazos
    const renderLista = () => {
        if (cargando) {
            return (
                <div role="status" className="pf-tarjeta flex items-center justify-center gap-2 py-16 text-sm text-zinc-500">
                    <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
                    Cargando reemplazos…
                </div>
            );
        }
        if (errorCarga) {
            return (
                <div role="alert" className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{errorCarga}</div>
            );
        }
        return (
            <ReemplazoList
                reemplazos={visibles}
                onAnular={puedeRegistrar ? setAAnular : undefined}
                anulandoId={anulandoId}
            />
        );
    };

    return (
        <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
                <div className="min-w-0">
                    <h2 className="text-base font-semibold text-zinc-900">Reemplazos de máquinas</h2>
                    <p className="mt-0.5 text-sm text-zinc-500 max-w-2xl">
                        Cuando una impresora se daña y se cambia por otra, el consolidado del período suma el consumo de las dos.
                    </p>
                </div>
                {puedeRegistrar && !formAbierto && (
                    <Boton variante="primario" onClick={abrirFormulario} cargando={preparando}
                        icono={<Plus aria-hidden="true" className="h-4 w-4" />}>
                        {preparando ? 'Cargando…' : 'Registrar reemplazo'}
                    </Boton>
                )}
            </div>

            {!puedeRegistrar && (
                <div role="note" className="flex items-start gap-2.5 rounded-md border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-[13px] text-zinc-600">
                    <Info aria-hidden="true" className="w-4 h-4 mt-0.5 shrink-0 text-zinc-400" />
                    Solo un administrador puede registrar o anular reemplazos. Aquí puedes consultar los registrados.
                </div>
            )}

            {formAbierto && (
                <Tarjeta
                    titulo="Nuevo reemplazo"
                    descripcion="Se retira la asignación de la saliente (fecha de retiro = fecha del daño) y la entrante queda asignada en la misma área, contrato e IP."
                    className="max-w-5xl"
                >
                    <ReemplazoForm
                        key={formKey}
                        maquinas={maquinas}
                        tipos={tipos}
                        isSubmitting={guardando}
                        errorApi={errorForm}
                        onSave={guardar}
                        onCancel={() => { setFormAbierto(false); setErrorForm(null); }}
                    />
                </Tarjeta>
            )}

            <div className="flex flex-col gap-3 md:flex-row md:items-end">
                <div className="w-full md:w-48">
                    <label htmlFor="filtro-reemplazo-periodo" className="pf-label">Período</label>
                    <input id="filtro-reemplazo-periodo" type="month" value={filtroPeriodo} onChange={(e) => setFiltroPeriodo(e.target.value)}
                        className="pf-input tabular-nums" />
                </div>
                <div className="w-full md:w-64">
                    <label htmlFor="filtro-reemplazo-cliente" className="pf-label">Cliente</label>
                    <select id="filtro-reemplazo-cliente" value={filtroCliente} onChange={(e) => setFiltroCliente(e.target.value)}
                        className="pf-select">
                        <option value="">Todos</option>
                        {clientes.map(([id, nombre]) => <option key={id} value={id}>{nombre}</option>)}
                    </select>
                </div>
                <div className="flex-1 w-full">
                    <label htmlFor="filtro-reemplazo-serie" className="pf-label">Serie (saliente o entrante)</label>
                    <input id="filtro-reemplazo-serie" type="text" value={filtroSerie} onChange={(e) => setFiltroSerie(e.target.value)}
                        placeholder="Ej.: SIMB0002" className="pf-input font-mono" />
                </div>
                {hayFiltros && (
                    <button type="button" onClick={() => { setFiltroPeriodo(''); setFiltroCliente(''); setFiltroSerie(''); }}
                        className="pf-boton-fantasma">
                        <RotateCcw aria-hidden="true" className="h-4 w-4" />
                        Quitar filtros
                    </button>
                )}
                <button type="button" onClick={cargarReemplazos} title="Actualizar"
                    className="pf-boton-secundario">
                    <RefreshCw aria-hidden="true" className="h-4 w-4 text-zinc-500" /> Actualizar
                </button>
            </div>

            {renderLista()}

            <ModalConfirmacion
                isOpen={exito.abierto}
                onClose={cerrarExito}
                onConfirm={cerrarExito}
                title="Reemplazo registrado"
                message={exito.mensaje}
                type="activate"
                confirmText="Aceptar"
                showCancel={false}
            />

            <ModalConfirmacion
                isOpen={aAnular !== null}
                onClose={() => setAAnular(null)}
                onConfirm={(motivo) => { if (aAnular) void anular(aAnular, motivo); }}
                title="Anular reemplazo"
                message={aAnular ? (
                    <>
                        <p>
                            ¿Anular el reemplazo de <strong className="font-mono">{aAnular.saliente_serie}</strong> por <strong className="font-mono">{aAnular.entrante_serie}</strong> en {aAnular.cliente_nombre} · {aAnular.area_nombre} ({aAnular.periodo_afectado})?
                        </p>
                        <p className="mt-2 text-sm">
                            {aAnular.saliente_serie} vuelve a su asignación, {aAnular.entrante_serie} queda libre y se borran los contadores del cambio. No se puede deshacer.
                        </p>
                    </>
                ) : ''}
                type="delete"
                confirmText="Anular"
                cancelText="Cancelar"
                showInput
                inputPlaceholder="Motivo de la anulación (opcional)"
            />

            <ModalConfirmacion
                isOpen={resultadoAnulacion.abierto}
                onClose={cerrarResultadoAnulacion}
                onConfirm={cerrarResultadoAnulacion}
                title={resultadoAnulacion.ok ? 'Reemplazo anulado' : 'No se pudo anular el reemplazo'}
                message={resultadoAnulacion.mensaje}
                type={resultadoAnulacion.ok ? 'activate' : 'warning'}
                confirmText="Aceptar"
                showCancel={false}
            />
        </div>
    );
};

export default ReemplazosSeccion;
