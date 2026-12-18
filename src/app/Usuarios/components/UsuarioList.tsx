import { useState, type FC } from 'react';
import { Power, CheckCircle } from 'lucide-react';
import DataTable from '@components/Shared/DataTable';
import { Paginacion } from '@components/Shared/Paginacion';
import { etiquetaRol } from '@utils/permisos';
import type { Usuario } from '@models/Usuario/usuario.types';
import { Etiqueta, type TonoEtiqueta } from '@components/ui/Etiqueta';

interface UsuarioListProps {
    usuarios: Usuario[];
    // id del usuario de la sesión: no puede desactivarse a sí mismo
    idSesion: number | null;
    onEdit: (usuario: Usuario) => void;
    onToggleActive: (usuario: Usuario) => void;
}

const POR_PAGINA = 10;

// El administrador se distingue con el granate de la marca; los demás roles, en neutro
const TONO_ROL: Record<string, TonoEtiqueta> = {
    admin: 'granate',
    operador: 'neutro',
    auditor: 'neutro',
};

export const UsuarioList: FC<UsuarioListProps> = ({ usuarios, idSesion, onEdit, onToggleActive }) => {
    const [pagina, setPagina] = useState(1);

    const totalPaginas = Math.max(1, Math.ceil(usuarios.length / POR_PAGINA));
    const paginaActual = Math.min(pagina, totalPaginas);
    const indiceInicio = (paginaActual - 1) * POR_PAGINA;
    const indiceFin = indiceInicio + POR_PAGINA;

    const columns = [
        {
            key: 'nombre',
            label: 'Nombre',
            render: (u: Usuario) => (
                <div className="flex items-center gap-2">
                    <span className={`font-medium ${u.activo ? 'text-zinc-900' : 'text-zinc-500'}`}>{[u.nombre, u.apellido].filter(Boolean).join(' ')}</span>
                    {u.id_usuario === idSesion && (
                        <span className="text-xs text-zinc-500">(tú)</span>
                    )}
                </div>
            )
        },
        {
            key: 'email',
            label: 'Correo',
            render: (u: Usuario) => <span className="text-zinc-600">{u.email}</span>
        },
        {
            key: 'rol',
            label: 'Rol',
            render: (u: Usuario) => (
                <span title={u.rol_descripcion ?? undefined}>
                    <Etiqueta tono={TONO_ROL[u.rol ?? ''] ?? 'neutro'}>{etiquetaRol(u.rol)}</Etiqueta>
                </span>
            )
        },
        {
            key: 'activo',
            label: 'Estado',
            render: (u: Usuario) => (
                u.activo
                    ? <Etiqueta tono="exito" punto>Activo</Etiqueta>
                    : <Etiqueta punto>Inactivo</Etiqueta>
            )
        }
    ];

    return (
        <div>
            <DataTable<Usuario>
                title="Usuarios"
                columns={columns}
                data={usuarios.slice(indiceInicio, indiceFin)}
                rowsPerPage={POR_PAGINA}
                getItemId={(u) => u.id_usuario}
                emptyMessage="No se encontraron usuarios"
                onEdit={onEdit}
                renderAdditionalActions={(u) => {
                    const esUsted = u.id_usuario === idSesion;
                    if (!u.activo) {
                        return (
                            <button
                                type="button"
                                onClick={(e) => { e.stopPropagation(); onToggleActive(u); }}
                                className="pf-boton-icono hover:!bg-emerald-50 hover:!text-emerald-700"
                                title="Activar"
                                aria-label={`Activar ${u.email}`}
                            >
                                <CheckCircle aria-hidden="true" size={16} />
                            </button>
                        );
                    }
                    return (
                        <button
                            type="button"
                            onClick={(e) => { e.stopPropagation(); if (!esUsted) onToggleActive(u); }}
                            disabled={esUsted}
                            className="pf-boton-icono hover:!bg-red-50 hover:!text-red-600 disabled:hover:!bg-transparent disabled:hover:!text-zinc-500"
                            title={esUsted ? 'No puedes desactivar tu propia cuenta' : 'Desactivar'}
                            aria-label={`Desactivar ${u.email}`}
                        >
                            <Power aria-hidden="true" size={16} />
                        </button>
                    );
                }}
            />
            {usuarios.length > POR_PAGINA && (
                <div className="mt-3">
                <Paginacion
                    paginaActual={paginaActual}
                    totalPaginas={totalPaginas}
                    indiceInicio={indiceInicio}
                    indiceFin={indiceFin}
                    totalItems={usuarios.length}
                    onCambiarPagina={setPagina}
                    nombreEntidad="usuarios"
                />
                </div>
            )}
        </div>
    );
};

export default UsuarioList;
