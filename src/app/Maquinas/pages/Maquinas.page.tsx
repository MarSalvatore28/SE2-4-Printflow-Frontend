import { useEffect, useMemo, useState } from 'react';
import { BuscadorInteligente } from '@components/Shared/BuscadorInteligente';
import ModalConfirmacion from '@components/Shared/ModalConfirmacion';
import ModalAdvertencia from '@components/Shared/ModalAdvertencia';
import { AvisoSoloLectura } from '@components/auth/AvisoSoloLectura';
import { usePermisos } from '@hooks/usePermisos';
import MaquinaList from '@app/Maquinas/components/MaquinaList';
import MaquinaForm from '@app/Maquinas/components/MaquinaForm';
import ReemplazosSeccion from '@app/Maquinas/components/ReemplazosSeccion';
import {
    fetchAllMaquinas,
    searchMaquinas,
    createMaquina,
    updateMaquina,
    setMaquinaActiva,
    fetchModelos,
    createModelo,
    fetchTiposImpresion,
    fetchFormatosImpresion
} from '@services/Maquinas/maquinas.service';
import type {
    Maquina,
    MaquinaFormData,
    Modelo,
    TipoImpresion,
    FormatoImpresion
} from '@models/Maquina/maquina.types';
import { detalleMaquina, filtrarMaquinas, textosCambioEstado } from '@app/Maquinas/utils/maquinas';
import { CLASE_BARRA_PESTANAS, clasePestana } from '@utils/pestanas';
import { Loader2, Plus, RotateCcw, X } from 'lucide-react';
import { Boton } from '@components/ui/Boton';
import { EncabezadoPagina } from '@components/ui/EncabezadoPagina';
import { Tarjeta } from '@components/ui/Tarjeta';

type Tab = 'listar' | 'formulario' | 'reemplazos';

const mensajeDe = (err: unknown, porDefecto: string) =>
    err instanceof Error && err.message ? err.message : porDefecto;

// Título y descripción de la tarjeta del formulario
const textosFormulario = (editando: Maquina | null) => ({
    titulo: editando ? `Editar máquina ${editando.serie}` : 'Nueva máquina',
    descripcion: editando
        ? 'Modifica la serie, el modelo o el tipo de impresión.'
        : 'La serie se guarda en mayúsculas y sin espacios. Si el modelo no existe, puedes crearlo aquí.',
});

const ItemBuscador = ({ maquina }: { maquina: Maquina }) => (
    <div className="flex flex-col py-0.5">
        <span className="font-mono text-[13px] font-medium tabular-nums text-zinc-900">{maquina.serie}</span>
        <span className="text-xs text-zinc-500">{detalleMaquina(maquina)}</span>
    </div>
);

// Un número del resumen de la lista («12 activas»)
const Total = ({ valor, texto }: { valor: number; texto: string }) => (
    <span><span className="font-medium tabular-nums text-zinc-900">{valor}</span> {texto}</span>
);

const MaquinasPage = () => {
    // Crear, editar y desactivar máquinas y modelos: solo admin (el operador y el auditor consultan)
    const { puedeEditarCatalogos } = usePermisos();
    const [activeTab, setActiveTab] = useState<Tab>('listar');

    const [maquinas, setMaquinas] = useState<Maquina[]>([]);
    const [modelos, setModelos] = useState<Modelo[]>([]);
    const [tipos, setTipos] = useState<TipoImpresion[]>([]);
    const [formatos, setFormatos] = useState<FormatoImpresion[]>([]);

    const [loading, setLoading] = useState(true);
    const [errorCarga, setErrorCarga] = useState<string | null>(null);
    const [aviso, setAviso] = useState<string | null>(null);

    const [filtroId, setFiltroId] = useState<number | null>(null);
    const [filtroTermino, setFiltroTermino] = useState('');
    const [mostrarInactivas, setMostrarInactivas] = useState(false);
    const [buscadorKey, setBuscadorKey] = useState(0);

    const [editando, setEditando] = useState<Maquina | null>(null);
    const [formKey, setFormKey] = useState(0);
    const [guardando, setGuardando] = useState(false);
    const [errorForm, setErrorForm] = useState<string | null>(null);

    // Los modales guardan su contenido al cerrarse para que no cambie durante la animación.
    const [exito, setExito] = useState({ abierto: false, mensaje: '' });
    const [confirmar, setConfirmar] = useState<{ abierto: boolean; maquina: Maquina | null }>({ abierto: false, maquina: null });
    const [advertencia, setAdvertencia] = useState({ abierto: false, titulo: '', mensaje: '' });

    useEffect(() => {
        let cancelado = false;
        void (async () => {
            try {
                const [listaMaquinas, listaModelos, listaTipos, listaFormatos] = await Promise.all([
                    fetchAllMaquinas(),
                    fetchModelos(),
                    fetchTiposImpresion(),
                    fetchFormatosImpresion()
                ]);
                if (cancelado) return;
                setMaquinas(listaMaquinas);
                setModelos(listaModelos);
                setTipos(listaTipos);
                setFormatos(listaFormatos);
            } catch (err) {
                if (!cancelado) setErrorCarga(mensajeDe(err, 'Error al cargar las máquinas. Intenta de nuevo.'));
            } finally {
                if (!cancelado) setLoading(false);
            }
        })();
        return () => { cancelado = true; };
    }, []);

    const recargarMaquinas = async () => {
        setLoading(true);
        try {
            setMaquinas(await fetchAllMaquinas());
            setErrorCarga(null);
        } catch (err) {
            setErrorCarga(mensajeDe(err, 'Error al cargar las máquinas. Intenta de nuevo.'));
        } finally {
            setLoading(false);
        }
    };

    const reemplazarEnLista = (actualizada: Maquina) => {
        setMaquinas(prev => prev.map(m => (m.id_maquina === actualizada.id_maquina ? actualizada : m)));
    };

    const maquinasVisibles = useMemo(
        () => filtrarMaquinas(maquinas, { id: filtroId, termino: filtroTermino, mostrarInactivas }),
        [maquinas, filtroId, filtroTermino, mostrarInactivas]
    );

    const totales = useMemo(() => ({
        activas: maquinas.filter(m => m.activo).length,
        asignadas: maquinas.filter(m => m.asignada).length,
        inactivas: maquinas.filter(m => !m.activo).length
    }), [maquinas]);

    const limpiarFiltros = () => {
        setFiltroId(null);
        setFiltroTermino('');
        setBuscadorKey(k => k + 1);
    };

    // --- Formulario ---

    const abrirNueva = () => {
        setEditando(null);
        setErrorForm(null);
        setFormKey(k => k + 1);
        setActiveTab('formulario');
    };

    const abrirEdicion = (maquina: Maquina) => {
        setEditando(maquina);
        setErrorForm(null);
        setFormKey(k => k + 1);
        setActiveTab('formulario');
    };

    const cancelarFormulario = () => {
        setEditando(null);
        setErrorForm(null);
        setActiveTab('listar');
    };

    const guardar = async (datos: MaquinaFormData) => {
        setGuardando(true);
        setErrorForm(null);
        try {
            if (editando) {
                const actualizada = await updateMaquina(editando.id_maquina, datos);
                reemplazarEnLista(actualizada);
                setExito({ abierto: true, mensaje: `Máquina ${actualizada.serie} actualizada correctamente` });
            } else {
                const nueva = await createMaquina(datos);
                setMaquinas(prev => [...prev, nueva].sort((a, b) => a.serie.localeCompare(b.serie)));
                setExito({ abierto: true, mensaje: `Máquina ${nueva.serie} creada correctamente` });
            }
        } catch (err) {
            setErrorForm(mensajeDe(err, 'No se pudo guardar la máquina'));
        } finally {
            setGuardando(false);
        }
    };

    const cerrarExito = () => {
        setExito(prev => ({ ...prev, abierto: false }));
        setEditando(null);
        setActiveTab('listar');
    };

    const crearNuevoModelo = async (nombre: string) => {
        const modelo = await createModelo(nombre);
        setModelos(prev => [...prev, modelo].sort((a, b) => a.nombre.localeCompare(b.nombre)));
        return modelo;
    };

    // --- Activar / desactivar ---

    const confirmarCambioEstado = async () => {
        const { maquina } = confirmar;
        if (!maquina) return;
        const activar = !maquina.activo;
        setAviso(null);
        try {
            const actualizada = await setMaquinaActiva(maquina.id_maquina, activar);
            reemplazarEnLista(actualizada);
            setAviso(`Máquina ${actualizada.serie} ${activar ? 'activada' : 'desactivada'} correctamente`);
        } catch (err) {
            setAdvertencia({
                abierto: true,
                titulo: activar ? 'No se pudo activar la máquina' : 'No se pudo desactivar la máquina',
                mensaje: mensajeDe(err, 'Error al cambiar el estado de la máquina')
            });
        }
    };

    const textosEstado = textosCambioEstado(confirmar.maquina);
    // Sin permiso de edición la lista no muestra acciones
    const accionesLista = puedeEditarCatalogos
        ? { onEdit: abrirEdicion, onToggleActive: (m: Maquina) => setConfirmar({ abierto: true, maquina: m }) }
        : {};

    // Lista: cargando, el error o las máquinas
    const renderLista = () => {
        if (loading) {
            return (
                <div role="status" className="pf-tarjeta flex items-center justify-center gap-2 py-16 text-sm text-zinc-500">
                    <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
                    Cargando máquinas…
                </div>
            );
        }
        if (errorCarga) {
            return (
                <div role="alert" className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
                    {errorCarga}
                </div>
            );
        }
        return (
            <MaquinaList
                key={`${filtroId ?? ''}|${filtroTermino}|${mostrarInactivas}`}
                maquinas={maquinasVisibles}
                {...accionesLista}
            />
        );
    };

    // Contenido de la pestaña: reemplazos, formulario o la lista
    const renderPestana = () => {
        if (activeTab === 'reemplazos') {
            return (
                <ReemplazosSeccion puedeRegistrar={puedeEditarCatalogos} onRegistrado={recargarMaquinas} />
            );
        }
        if (activeTab === 'formulario') {
            return (
                <Tarjeta titulo={textosFormulario(editando).titulo} descripcion={textosFormulario(editando).descripcion} className="max-w-4xl">
                    <MaquinaForm
                        key={formKey}
                        maquina={editando}
                        modelos={modelos}
                        tipos={tipos}
                        formatos={formatos}
                        isSubmitting={guardando}
                        errorApi={errorForm}
                        onSave={guardar}
                        onCancel={cancelarFormulario}
                        onCrearModelo={crearNuevoModelo}
                    />
                </Tarjeta>
            );
        }
        return (
            <div className="flex flex-col gap-4">
                <div className="flex flex-col gap-3 md:flex-row md:items-end">
                    <div className="flex-1 w-full">
                        <label htmlFor="buscar-maquina" className="pf-label">
                            Buscar máquina (serie, modelo o IP)
                        </label>
                        <BuscadorInteligente<Maquina>
                            inputId="buscar-maquina"
                            key={buscadorKey}
                            placeholder="Ej.: SIMA0001, Ricoh, 10.20.1.11"
                            buscarFn={searchMaquinas}
                            itemsCompletos={maquinas}
                            getItemKey={(m) => m.id_maquina}
                            getItemLabel={(m) => m.serie}
                            onSeleccionar={(m) => {
                                setFiltroId(m.id_maquina);
                                setFiltroTermino('');
                            }}
                            onEnter={(t) => { setFiltroId(null); setFiltroTermino(t.trim()); }}
                            onSearchClick={(t) => { setFiltroId(null); setFiltroTermino(t.trim()); }}
                            onClear={() => { setFiltroId(null); setFiltroTermino(''); }}
                            onInputChange={() => { if (filtroId) setFiltroId(null); }}
                            renderItem={(m) => <ItemBuscador maquina={m} />}
                        />
                    </div>

                    <div className="flex items-center h-9 px-3 bg-white rounded-md border border-zinc-300 shadow-sm">
                        <input
                            id="mostrarInactivas"
                            type="checkbox"
                            checked={mostrarInactivas}
                            onChange={(e) => setMostrarInactivas(e.target.checked)}
                            className="h-4 w-4 rounded border-zinc-300 accent-granate-700 cursor-pointer"
                        />
                        <label htmlFor="mostrarInactivas" className="ml-2 text-sm text-zinc-700 cursor-pointer select-none whitespace-nowrap">
                            Mostrar inactivas
                        </label>
                    </div>

                    <button
                        type="button"
                        onClick={() => { limpiarFiltros(); void recargarMaquinas(); }}
                        className="pf-boton-fantasma"
                    >
                        <RotateCcw aria-hidden="true" className="h-4 w-4" />
                        Quitar filtros
                    </button>
                </div>

                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-zinc-500">
                    <Total valor={totales.activas} texto="activas" />
                    <span aria-hidden="true" className="text-zinc-300">·</span>
                    <Total valor={totales.asignadas} texto="con asignación vigente" />
                    <span aria-hidden="true" className="text-zinc-300">·</span>
                    <Total valor={totales.inactivas} texto="inactivas" />
                    {(filtroId || filtroTermino) && (
                        <>
                            <span aria-hidden="true" className="text-zinc-300">·</span>
                            <button type="button" onClick={limpiarFiltros} className="font-medium text-granate-700 hover:text-granate-800 hover:underline underline-offset-2">Quitar filtro</button>
                        </>
                    )}
                </div>

                {aviso && (
                    <output className="flex items-center justify-between gap-3 rounded-md border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800">
                        <span>{aviso}</span>
                        <button type="button" onClick={() => setAviso(null)} className="pf-boton-icono !h-7 !w-7 text-emerald-700 hover:!bg-emerald-100 hover:!text-emerald-900" aria-label="Cerrar aviso">
                            <X aria-hidden="true" className="h-4 w-4" />
                        </button>
                    </output>
                )}

                {renderLista()}
            </div>
        );
    };

    return (
        <div>
            <EncabezadoPagina
                titulo="Máquinas"
                descripcion="Las impresoras de DOX: su serie, modelo y tipo, dónde están asignadas y sus reemplazos."
                acciones={puedeEditarCatalogos && activeTab === 'listar' ? (
                    <Boton variante="primario" icono={<Plus aria-hidden="true" className="h-4 w-4" />} onClick={abrirNueva}>
                        Nueva máquina
                    </Boton>
                ) : undefined}
            />
            {!puedeEditarCatalogos && <AvisoSoloLectura acciones="crear, editar o desactivar máquinas" />}

            <div className={CLASE_BARRA_PESTANAS}>
                <button type="button" onClick={() => setActiveTab('listar')} className={clasePestana(activeTab === 'listar')}>
                    Listado
                </button>
                {puedeEditarCatalogos && (
                <button type="button" onClick={abrirNueva} className={clasePestana(activeTab === 'formulario')}>
                    {activeTab === 'formulario' && editando ? 'Editar máquina' : 'Nueva máquina'}
                </button>
                )}
                <button type="button" onClick={() => setActiveTab('reemplazos')} className={clasePestana(activeTab === 'reemplazos')}>
                    Reemplazos
                </button>
            </div>

            {renderPestana()}

            <ModalConfirmacion
                isOpen={confirmar.abierto}
                onClose={() => setConfirmar(prev => ({ ...prev, abierto: false }))}
                onConfirm={confirmarCambioEstado}
                type={textosEstado.type}
                title={textosEstado.title}
                message={textosEstado.message}
                confirmText={textosEstado.confirmText}
                cancelText="Cancelar"
            />

            <ModalConfirmacion
                isOpen={exito.abierto}
                onClose={cerrarExito}
                onConfirm={cerrarExito}
                title="Éxito"
                message={exito.mensaje}
                type="activate"
                confirmText="Aceptar"
                showCancel={false}
            />

            <ModalAdvertencia
                isOpen={advertencia.abierto}
                onClose={() => setAdvertencia(prev => ({ ...prev, abierto: false }))}
                title={advertencia.titulo}
                message={advertencia.mensaje}
            />
        </div>
    );
};

export default MaquinasPage;
