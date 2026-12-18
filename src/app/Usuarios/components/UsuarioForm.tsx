import { useState, type FC } from 'react';
import { etiquetaRol } from '@utils/permisos';
import { Boton } from '@components/ui/Boton';
import type { RolUsuario, Usuario, UsuarioFormData } from '@models/Usuario/usuario.types';

interface UsuarioFormValues {
    nombre: string;
    apellido: string;
    email: string;
    rol_id: string;
    password: string;
    confirmacion: string;
}

type ErroresCampo = Partial<Record<keyof UsuarioFormValues, string>>;

interface UsuarioFormProps {
    usuario: Usuario | null;      // null = nuevo
    roles: RolUsuario[];
    esUsted: boolean;             // el admin se edita a sí mismo: no puede cambiarse el rol
    isSubmitting: boolean;
    errorApi: string | null;
    onSave: (datos: UsuarioFormData) => void;
    onCancel: () => void;
}

// Mismas reglas que el backend (src/utils/usuarios.validacion.js)
// Acepta los mismos correos que antes, pero sin retroceso costoso (igual que el backend)
const EMAIL_VALIDO = /^[^\s@]+@[^\s@][^\s@.]*\.[^\s@]+$/;
const PASSWORD_MIN = 8;

const validarPassword = (password: string): string | undefined => {
    if (password.length < PASSWORD_MIN) return `Debe tener al menos ${PASSWORD_MIN} caracteres`;
    if (new TextEncoder().encode(password).length > 72) return 'No puede tener más de 72 caracteres';
    if (!/\p{L}/u.test(password) || !/\d/.test(password)) return 'Debe tener al menos una letra y un número';
    return undefined;
};

const valoresIniciales = (usuario: Usuario | null): UsuarioFormValues => ({
    nombre: usuario?.nombre ?? '',
    apellido: usuario?.apellido ?? '',
    email: usuario?.email ?? '',
    rol_id: usuario?.rol_id ? String(usuario.rol_id) : '',
    password: '',
    confirmacion: ''
});

const inputClass = (conError: boolean, base = 'pf-input') =>
    `${base} ${conError ? '!border-red-400 focus:!ring-red-500/15' : ''}`;

// Asterisco de campo obligatorio, en el granate de la marca
const Obligatorio = () => <span className="text-granate-700" aria-hidden="true">*</span>;

// Qué puede hacer cada rol, bajo el selector
const AYUDA_ROL: Record<string, string> = {
    auditor: 'Solo puede consultar: no crea, edita ni aprueba.',
    operador: 'Consulta todo y aprueba o rechaza lotes; no edita catálogos ni usuarios.',
    admin: 'Acceso total, incluida la gestión de usuarios.',
};

const AyudaRol = ({ error, esUsted, rol }: { error?: string; esUsted: boolean; rol?: string }) => {
    if (error) return <p className="pf-error">{error}</p>;
    if (esUsted) return <p className="pf-ayuda">No puedes quitarte a ti mismo el rol de administrador.</p>;
    const ayuda = rol ? AYUDA_ROL[rol] : undefined;
    return ayuda ? <p className="pf-ayuda">{ayuda}</p> : null;
};

export const UsuarioForm: FC<UsuarioFormProps> = ({
    usuario,
    roles,
    esUsted,
    isSubmitting,
    errorApi,
    onSave,
    onCancel
}) => {
    const [valores, setValores] = useState<UsuarioFormValues>(() => valoresIniciales(usuario));
    const [errores, setErrores] = useState<ErroresCampo>({});
    const esNuevo = !usuario;

    const cambiar = (campo: keyof UsuarioFormValues, valor: string) => {
        setValores(prev => ({ ...prev, [campo]: valor }));
        setErrores(prev => ({ ...prev, [campo]: undefined }));
    };

    const validar = (): ErroresCampo => {
        const e: ErroresCampo = {};
        if (!valores.nombre.trim()) e.nombre = 'El nombre es obligatorio';
        const email = valores.email.trim();
        if (!email) e.email = 'El correo es obligatorio';
        else if (!EMAIL_VALIDO.test(email)) e.email = 'El correo no tiene un formato válido';
        if (!valores.rol_id) e.rol_id = 'Elige un rol';

        if (esNuevo || valores.password) {
            if (!valores.password) e.password = 'La contraseña es obligatoria';
            else e.password = validarPassword(valores.password);
            if (!e.password && valores.confirmacion !== valores.password) e.confirmacion = 'Las contraseñas no coinciden';
        }
        return Object.fromEntries(Object.entries(e).filter(([, v]) => v)) as ErroresCampo;
    };

    const handleGuardar = () => {
        const e = validar();
        setErrores(e);
        if (Object.keys(e).length > 0) return;
        onSave({
            nombre: valores.nombre.trim(),
            apellido: valores.apellido.trim(),
            email: valores.email.trim().toLowerCase(),
            rol_id: Number(valores.rol_id),
            ...(valores.password ? { password: valores.password } : {})
        });
    };

    const rolElegido = roles.find(r => String(r.id_rol) === valores.rol_id);
    const textoGuardar = esNuevo ? 'Guardar usuario' : 'Actualizar usuario';

    return (
        <div className="flex flex-col">
            {errorApi && (
                <div role="alert" className="mb-5 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
                    {errorApi}
                </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-5 gap-y-5">
                <div>
                    <label htmlFor="usuario-nombre" className="pf-label">Nombre <Obligatorio /></label>
                    <input
                        id="usuario-nombre"
                        name="nombre"
                        type="text"
                        className={inputClass(!!errores.nombre)}
                        placeholder="Ej.: María"
                        value={valores.nombre}
                        onChange={(e) => cambiar('nombre', e.target.value)}
                        maxLength={100}
                        aria-invalid={!!errores.nombre || undefined}
                    />
                    {errores.nombre && <p className="pf-error">{errores.nombre}</p>}
                </div>

                <div>
                    <label htmlFor="usuario-apellido" className="pf-label">
                        Apellido <span className="font-normal text-zinc-400">(opcional)</span>
                    </label>
                    <input
                        id="usuario-apellido"
                        name="apellido"
                        type="text"
                        className={inputClass(false)}
                        placeholder="Ej.: Pérez"
                        value={valores.apellido}
                        onChange={(e) => cambiar('apellido', e.target.value)}
                        maxLength={100}
                    />
                </div>

                <div>
                    <label htmlFor="usuario-email" className="pf-label">Correo <Obligatorio /></label>
                    <input
                        id="usuario-email"
                        name="email"
                        type="email"
                        autoComplete="off"
                        className={inputClass(!!errores.email)}
                        placeholder="Ej.: maria.perez@empresa.com"
                        value={valores.email}
                        onChange={(e) => cambiar('email', e.target.value)}
                        maxLength={100}
                        aria-invalid={!!errores.email || undefined}
                    />
                    {errores.email
                        ? <p className="pf-error">{errores.email}</p>
                        : <p className="pf-ayuda">Con este correo inicia sesión. Se guarda en minúsculas.</p>}
                </div>

                <div>
                    <label htmlFor="usuario-rol" className="pf-label">Rol <Obligatorio /></label>
                    <select
                        id="usuario-rol"
                        name="rol_id"
                        className={inputClass(!!errores.rol_id, 'pf-select')}
                        value={valores.rol_id}
                        onChange={(e) => cambiar('rol_id', e.target.value)}
                        disabled={esUsted}
                        aria-invalid={!!errores.rol_id || undefined}
                    >
                        <option value="">Elige un rol…</option>
                        {roles.map(r => (
                            <option key={r.id_rol} value={r.id_rol}>
                                {etiquetaRol(r.nombre)}{r.descripcion ? ` · ${r.descripcion}` : ''}
                            </option>
                        ))}
                    </select>
                    <AyudaRol error={errores.rol_id} esUsted={esUsted} rol={rolElegido?.nombre} />
                </div>

                <div className="md:col-span-2 border-t border-zinc-200 pt-5">
                    <h3 className="text-sm font-semibold text-zinc-900">{esNuevo ? 'Contraseña' : 'Cambiar contraseña'}</h3>
                    <p className="mt-0.5 text-xs text-zinc-500">
                        {esNuevo
                            ? 'La usará para iniciar sesión junto con su correo.'
                            : 'Opcional: solo cambia si escribes una nueva.'}
                    </p>
                </div>

                <div>
                    <label htmlFor="usuario-password" className="pf-label">
                        {esNuevo ? <>Contraseña <Obligatorio /></> : 'Nueva contraseña'}
                    </label>
                    <input
                        id="usuario-password"
                        name="password"
                        type="password"
                        autoComplete="new-password"
                        className={inputClass(!!errores.password)}
                        placeholder={esNuevo ? 'Mínimo 8 caracteres, con letra y número' : 'Déjala en blanco para no cambiarla'}
                        value={valores.password}
                        onChange={(e) => cambiar('password', e.target.value)}
                        aria-invalid={!!errores.password || undefined}
                    />
                    {errores.password
                        ? <p className="pf-error">{errores.password}</p>
                        : <p className="pf-ayuda">Mínimo {PASSWORD_MIN} caracteres, con al menos una letra y un número.</p>}
                </div>

                <div>
                    <label htmlFor="usuario-confirmacion" className="pf-label">
                        Confirmar contraseña{esNuevo ? <> <Obligatorio /></> : ''}
                    </label>
                    <input
                        id="usuario-confirmacion"
                        name="confirmacion"
                        type="password"
                        autoComplete="new-password"
                        className={inputClass(!!errores.confirmacion)}
                        value={valores.confirmacion}
                        onChange={(e) => cambiar('confirmacion', e.target.value)}
                        disabled={!esNuevo && !valores.password}
                        aria-invalid={!!errores.confirmacion || undefined}
                    />
                    {errores.confirmacion && <p className="pf-error">{errores.confirmacion}</p>}
                </div>
            </div>

            <div className="mt-6 -mx-5 -mb-5 flex flex-col-reverse gap-2 border-t border-zinc-200 bg-zinc-50/60 px-5 py-4 rounded-b-lg sm:flex-row sm:justify-end">
                <Boton onClick={onCancel} disabled={isSubmitting}>
                    Cancelar
                </Boton>
                <Boton variante="primario" onClick={handleGuardar} cargando={isSubmitting}>
                    {isSubmitting ? 'Guardando…' : textoGuardar}
                </Boton>
            </div>
        </div>
    );
};

export default UsuarioForm;
