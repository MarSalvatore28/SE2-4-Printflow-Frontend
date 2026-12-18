import { useEffect, useMemo, useState } from 'react';
import { BuscadorInteligente } from '@components/Shared/BuscadorInteligente';
import ModalConfirmacion from '@components/Shared/ModalConfirmacion';
import ModalAdvertencia from '@components/Shared/ModalAdvertencia';
import UsuarioList from '@app/Usuarios/components/UsuarioList';
import UsuarioForm from '@app/Usuarios/components/UsuarioForm';
import { useAuth } from '@context/AuthContext';
import { etiquetaRol } from '@utils/permisos';
import { CLASE_BARRA_PESTANAS, clasePestana } from '@utils/pestanas';
import { CheckCircle2, Loader2, Plus, RotateCcw, X } from 'lucide-react';
import { Boton } from '@components/ui/Boton';
import { EncabezadoPagina } from '@components/ui/EncabezadoPagina';
import { Tarjeta } from '@components/ui/Tarjeta';
import { coincide, nombreCompleto, ordenar, textosCambioEstado } from '@app/Usuarios/utils/usuarios';
import {
    fetchUsuarios,
    fetchRoles,
    createUsuario,
    updateUsuario,
    setUsuarioActivo
} from '@services/Usuarios/usuarios.service';
import type { RolUsuario, Usuario, UsuarioFormData } from '@models/Usuario/usuario.types';

type Tab = 'listar' | 'formulario';

const mensajeDe = (err: unknown, porDefecto: string) =>
    err instanceof Error && err.message ? err.message : porDefecto;

// Gestión de usuarios y roles (S4-03). Solo admin: el menú y PermisoRuta la ocultan a los demás roles.
const UsuariosPage = () => {
    const { user } = useAuth();
    const idSesion = user?.id ?? user?.id_usuario ?? null;

    const [activeTab, setActiveTab] = useState<Tab>('listar');
    const [usuarios, setUsuarios] = useState<Usuario[]>([]);
    const [roles, setRoles] = useState<RolUsuario[]>([]);

    const [loading, setLoading] = useState(true);
    const [errorCarga, setErrorCarga] = useState<string | null>(null);
    const [aviso, setAviso] = useState<string | null>(null);

    const [filtroId, setFiltroId] = useState<number | null>(null);
    const [filtroTermino, setFiltroTermino] = useState('');
    const [mostrarInactivos, setMostrarInactivos] = useState(true);
    const [buscadorKey, setBuscadorKey] = useState(0);

    const [editando, setEditando] = useState<Usuario | null>(null);
    const [formKey, setFormKey] = useState(0);
    const [guardando, setGuardando] = useState(false);
    const [errorForm, setErrorForm] = useState<string | null>(null);

    // Los modales guardan su contenido al cerrarse para que no cambie durante la animación.
    const [exito, setExito] = useState({ abierto: false, mensaje: '' });
    const [confirmar, setConfirmar] = useState<{ abierto: boolean; usuario: Usuario | null }>({ abierto: false, usuario: null });
    const [advertencia, setAdvertencia] = useState({ abierto: false, titulo: '', mensaje: '' });

    useEffect(() => {
        let cancelado = false;
        void (async () => {
            try {
                const [listaUsuarios, listaRoles] = await Promise.all([fetchUsuarios(), fetchRoles()]);
                if (cancelado) return;
                setUsuarios(ordenar(listaUsuarios));
                setRoles(listaRoles);
            } catch (err) {
                if (!cancelado) setErrorCarga(mensajeDe(err, 'Error al cargar los usuarios. Inténtalo de nuevo.'));
            } finally {
                if (!cancelado) setLoading(false);
            }
        })();
        return () => { cancelado = true; };
    }, []);

    const recargarUsuarios = async () => {
        setLoading(true);
        try {
            setUsuarios(ordenar(await fetchUsuarios()));
            setErrorCarga(null);
        } catch (err) {
            setErrorCarga(mensajeDe(err, 'Error al cargar los usuarios. Inténtalo de nuevo.'));
        } finally {
            setLoading(false);
        }
    };

    const reemplazarEnLista = (actualizado: Usuario) => {
        setUsuarios(prev => ordenar(prev.map(u => (u.id_usuario === actualizado.id_usuario ? actualizado : u))));
    };

    const usuariosVisibles = useMemo(() => usuarios.filter(u => {
        if (filtroId) return u.id_usuario === filtroId;
        if (!mostrarInactivos && !u.activo) return false;
        if (filtroTermino) return coincide(u, filtroTermino);
        return true;
    }), [usuarios, filtroId, filtroTermino, mostrarInactivos]);

    const totales = useMemo(() => ({
        activos: usuarios.filter(u => u.activo).length,
        inactivos: usuarios.filter(u => !u.activo).length,
        porRol: roles.map(r => ({ rol: r.nombre, total: usuarios.filter(u => u.activo && u.rol === r.nombre).length }))
    }), [usuarios, roles]);

    const limpiarFiltros = () => {
        setFiltroId(null);
        setFiltroTermino('');
        setBuscadorKey(k => k + 1);
    };

    // --- Formulario ---

    const abrirNuevo = () => {
        setEditando(null);
        setErrorForm(null);
        setFormKey(k => k + 1);
        setActiveTab('formulario');
    };

    const abrirEdicion = (usuario: Usuario) => {
        setEditando(usuario);
        setErrorForm(null);
        setFormKey(k => k + 1);
        setActiveTab('formulario');
    };

    const cancelarFormulario = () => {
        setEditando(null);
        setErrorForm(null);
        setActiveTab('listar');
    };

    const guardar = async (datos: UsuarioFormData) => {
        setGuardando(true);
        setErrorForm(null);
        try {
            if (editando) {
                const actualizado = await updateUsuario(editando.id_usuario, datos);
                reemplazarEnLista(actualizado);
                setExito({
                    abierto: true,
                    mensaje: datos.password
                        ? `Usuario ${actualizado.email} actualizado. La nueva contraseña ya está vigente.`
                        : `Usuario ${actualizado.email} actualizado correctamente`
                });
            } else {
                const nuevo = await createUsuario(datos);
                setUsuarios(prev => ordenar([...prev, nuevo]));
                setExito({ abierto: true, mensaje: `Usuario ${nuevo.email} creado correctamente. Ya puede iniciar sesión.` });
            }
        } catch (err) {
            setErrorForm(mensajeDe(err, 'No se pudo guardar el usuario'));
        } finally {
            setGuardando(false);
        }
    };

    const cerrarExito = () => {
        setExito(prev => ({ ...prev, abierto: false }));
        setEditando(null);
        setActiveTab('listar');
    };

    // --- Activar / desactivar ---

    const confirmarCambioEstado = async () => {
        const { usuario } = confirmar;
        if (!usuario) return;
        const activar = !usuario.activo;
        setAviso(null);
        try {
            const actualizado = await setUsuarioActivo(usuario.id_usuario, activar);
            reemplazarEnLista(actualizado);
            setAviso(`Usuario ${actualizado.email} ${activar ? 'activado' : 'desactivado'} correctamente`);
        } catch (err) {
            setAdvertencia({
                abierto: true,
                titulo: activar ? 'No se pudo activar el usuario' : 'No se pudo desactivar el usuario',
                mensaje: mensajeDe(err, 'Error al cambiar el estado del usuario')
            });
        }
    };

    const textosEstado = textosCambioEstado(confirmar.usuario);

    // Lista: cargando, el error o los usuarios
    const renderLista = () => {
        if (loading) {
            return (
                <div role="status" className="pf-tarjeta flex items-center justify-center gap-2 py-16 text-sm text-zinc-500">
                    <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
                    Cargando usuarios…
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
            <UsuarioList
                key={`${filtroId ?? ''}|${filtroTermino}|${mostrarInactivos}`}
                usuarios={usuariosVisibles}
                idSesion={idSesion}
                onEdit={abrirEdicion}
                onToggleActive={(u) => setConfirmar({ abierto: true, usuario: u })}
            />
        );
    };

    return (
        <div>
            <EncabezadoPagina
                titulo="Usuarios"
                descripcion="Quién entra a PrintFlow y qué puede hacer según su rol."
                acciones={activeTab === 'listar' ? (
                    <Boton variante="primario" icono={<Plus aria-hidden="true" className="h-4 w-4" />} onClick={abrirNuevo}>
                        Nuevo usuario
                    </Boton>
                ) : undefined}
            />

            <div className={CLASE_BARRA_PESTANAS}>
                <button type="button" onClick={() => setActiveTab('listar')} className={clasePestana(activeTab === 'listar')}>
                    Listado
                </button>
                <button type="button" onClick={abrirNuevo} className={clasePestana(activeTab === 'formulario')}>
                    {activeTab === 'formulario' && editando ? 'Editar usuario' : 'Nuevo usuario'}
                </button>
            </div>

            {activeTab === 'formulario' ? (
                <Tarjeta
                    titulo={editando ? `Editar usuario ${editando.email}` : 'Nuevo usuario'}
                    descripcion={editando
                        ? 'Modifica los datos o el rol. La contraseña solo cambia si escribes una nueva.'
                        : 'El usuario queda activo y puede iniciar sesión con el correo y la contraseña que definas.'}
                    className="max-w-4xl"
                >
                    <UsuarioForm
                        key={formKey}
                        usuario={editando}
                        roles={roles}
                        esUsted={!!editando && editando.id_usuario === idSesion}
                        isSubmitting={guardando}
                        errorApi={errorForm}
                        onSave={guardar}
                        onCancel={cancelarFormulario}
                    />
                </Tarjeta>
            ) : (
                <div className="flex flex-col gap-4">
                    <div className="flex flex-col md:flex-row gap-3 md:items-center">
                        <div className="flex-1 w-full">
                            <label htmlFor="buscar-usuario" className="sr-only">
                                Buscar usuario (nombre, correo o rol)
                            </label>
                            <BuscadorInteligente<Usuario>
                                inputId="buscar-usuario"
                                key={buscadorKey}
                                placeholder="Buscar por nombre, correo o rol…"
                                buscarFn={async (t) => usuarios.filter(u => coincide(u, t))}
                                itemsCompletos={usuarios}
                                getItemKey={(u) => u.id_usuario}
                                getItemLabel={(u) => u.email}
                                onSeleccionar={(u) => {
                                    setFiltroId(u.id_usuario);
                                    setFiltroTermino('');
                                }}
                                onEnter={(t) => { setFiltroId(null); setFiltroTermino(t.trim()); }}
                                onSearchClick={(t) => { setFiltroId(null); setFiltroTermino(t.trim()); }}
                                onClear={() => { setFiltroId(null); setFiltroTermino(''); }}
                                onInputChange={() => { if (filtroId) setFiltroId(null); }}
                                renderItem={(u) => (
                                    <div className="flex min-w-0 flex-col">
                                        <span className="truncate text-sm font-medium text-zinc-900">{nombreCompleto(u)}</span>
                                        <span className="truncate text-xs text-zinc-500">
                                            {u.email} · {etiquetaRol(u.rol)}{!u.activo ? ' · Inactivo' : ''}
                                        </span>
                                    </div>
                                )}
                            />
                        </div>

                        <div className="flex items-center h-9 px-3 bg-white rounded-md border border-zinc-300 shadow-sm">
                            <input
                                id="mostrarInactivos"
                                type="checkbox"
                                checked={mostrarInactivos}
                                onChange={(e) => setMostrarInactivos(e.target.checked)}
                                className="h-4 w-4 rounded border-zinc-300 accent-granate-700"
                            />
                            <label htmlFor="mostrarInactivos" className="ml-2 text-sm text-zinc-700 cursor-pointer select-none whitespace-nowrap">
                                Mostrar inactivos
                            </label>
                        </div>

                        <button
                            type="button"
                            onClick={() => { limpiarFiltros(); void recargarUsuarios(); }}
                            className="pf-boton-fantasma"
                        >
                            <RotateCcw aria-hidden="true" className="h-4 w-4" />
                            Quitar filtros
                        </button>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-zinc-500 tabular-nums">
                        <span><span className="font-medium text-zinc-900">{totales.activos}</span> activos</span>
                        {totales.porRol.map(({ rol, total }) => (
                            <span key={rol}><span aria-hidden="true" className="mr-2 text-zinc-300">·</span><span className="font-medium text-zinc-900">{total}</span> {etiquetaRol(rol).toLowerCase()}</span>
                        ))}
                        <span aria-hidden="true" className="text-zinc-300">·</span>
                        <span><span className="font-medium text-zinc-900">{totales.inactivos}</span> inactivos</span>
                        {(filtroId || filtroTermino) && (
                            <>
                                <span aria-hidden="true" className="text-zinc-300">·</span>
                                <button type="button" onClick={limpiarFiltros} className="font-medium text-granate-700 hover:text-granate-800 hover:underline">Quitar filtro</button>
                            </>
                        )}
                    </div>

                    {aviso && (
                        <output className="flex items-center justify-between gap-3 rounded-md border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800">
                            <span className="flex items-center gap-2">
                                <CheckCircle2 aria-hidden="true" className="h-4 w-4 flex-shrink-0 text-emerald-600" />
                                {aviso}
                            </span>
                            <button type="button" onClick={() => setAviso(null)} className="pf-boton-icono !h-7 !w-7 text-emerald-700 hover:!bg-emerald-100 hover:!text-emerald-900" aria-label="Cerrar aviso">
                                <X aria-hidden="true" className="h-4 w-4" />
                            </button>
                        </output>
                    )}

                    {renderLista()}
                </div>
            )}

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

export default UsuariosPage;
