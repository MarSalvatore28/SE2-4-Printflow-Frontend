import React, { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '@context/AuthContext';
import type { LoginCredentials } from '@models/auth.types';
import { borrarAvisoLogin, leerAvisoLogin } from '@services/Auth/auth.service';
import { AlertCircle, Eye, EyeOff, FileBarChart, Gauge, Info, ShieldCheck } from 'lucide-react';
import { Boton } from '@components/ui/Boton';
import { Logo } from '@components/ui/Logo';

const PUNTOS = [
    { icono: Gauge, titulo: 'Lecturas al día', texto: 'Los contadores llegan solos cada mes y los errores se marcan antes de facturar.' },
    { icono: FileBarChart, titulo: 'Informes por cliente y área', texto: 'Consumo, excedentes y montos listos para exportar a PDF o Excel.' },
    { icono: ShieldCheck, titulo: 'Cada rol, lo suyo', texto: 'Administración, operación y consulta con permisos separados.' },
];

const LoginPage = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const { login } = useAuth();

    const from = location.state?.from?.pathname || '/';

    const [credentials, setCredentials] = useState<LoginCredentials>({
        email: '',
        password: ''
    });
    const [error, setError] = useState<string | null>(null);
    // «Tu sesión terminó...» si se llegó aquí porque la sesión venció o la cerraron
    const [aviso] = useState(leerAvisoLogin);
    useEffect(() => borrarAvisoLogin(), []);
    const [isLoading, setIsLoading] = useState(false);
    const [verClave, setVerClave] = useState(false);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        setCredentials(prev => ({
            ...prev,
            [name]: value
        }));
        if (error) setError(null);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!credentials.email || !credentials.password) {
            setError('Escribe tu correo y tu contraseña.');
            return;
        }

        try {
            setIsLoading(true);
            await login(credentials);
            void navigate(from, { replace: true });
        } catch (err) {
            setError((err instanceof Error && err.message) || 'Error al iniciar sesión');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="min-h-screen grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] bg-white">
            <div className="flex flex-col px-6 py-8 sm:px-12">
                <Logo />
                <div className="flex-1 flex items-center">
                    <div className="w-full max-w-sm mx-auto py-12">
                        <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">Inicia sesión</h1>
                        <p className="mt-1.5 text-sm text-zinc-500">
                            Contadores, lotes e informes de las impresoras de tus clientes.
                        </p>

                        <form className="mt-8 space-y-5" onSubmit={handleSubmit} noValidate>
                            {aviso && !error && (
                                <div className="flex gap-2.5 rounded-md border border-sky-200 bg-sky-50 px-3.5 py-3 text-sm text-sky-900" role="status">
                                    <Info aria-hidden="true" className="mt-0.5 h-4 w-4 flex-shrink-0 text-sky-600" />
                                    <span>{aviso}</span>
                                </div>
                            )}
                            {error && (
                                <div className="flex gap-2.5 rounded-md border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-800" role="alert">
                                    <AlertCircle aria-hidden="true" className="mt-0.5 h-4 w-4 flex-shrink-0 text-red-600" />
                                    <span>{error}</span>
                                </div>
                            )}

                            <div>
                                <label htmlFor="email" className="pf-label">Correo electrónico</label>
                                <input
                                    id="email"
                                    name="email"
                                    type="email"
                                    autoComplete="email"
                                    autoFocus
                                    required
                                    placeholder="nombre@empresa.com"
                                    value={credentials.email}
                                    onChange={handleChange}
                                    className="pf-input h-10"
                                />
                            </div>

                            <div>
                                <label htmlFor="password" className="pf-label">Contraseña</label>
                                <div className="relative">
                                    <input
                                        id="password"
                                        name="password"
                                        type={verClave ? 'text' : 'password'}
                                        autoComplete="current-password"
                                        required
                                        value={credentials.password}
                                        onChange={handleChange}
                                        className="pf-input h-10 pr-10"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setVerClave((v) => !v)}
                                        aria-label={verClave ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                                        aria-pressed={verClave}
                                        className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-zinc-400 hover:text-zinc-700"
                                    >
                                        {verClave ? <EyeOff aria-hidden="true" className="h-4 w-4" /> : <Eye aria-hidden="true" className="h-4 w-4" />}
                                    </button>
                                </div>
                            </div>

                            <Boton type="submit" variante="primario" cargando={isLoading} className="w-full !h-10">
                                {isLoading ? 'Ingresando…' : 'Ingresar'}
                            </Boton>
                        </form>

                        <p className="mt-8 text-xs text-zinc-500">
                            ¿No tienes cuenta o la olvidaste? Pídesela al administrador de PrintFlow en DOX.
                        </p>
                    </div>
                </div>
                <p className="text-xs text-zinc-400">© {new Date().getFullYear()} DOX S.A. · Guayaquil, Ecuador</p>
            </div>

            <aside aria-hidden="true" className="hidden lg:flex relative overflow-hidden bg-zinc-950 text-white">
                <div className="absolute inset-0 opacity-[0.07] [background-image:linear-gradient(to_right,#fff_1px,transparent_1px),linear-gradient(to_bottom,#fff_1px,transparent_1px)] [background-size:44px_44px]" />
                <div className="absolute left-0 top-0 h-full w-1 bg-granate-700" />
                <div className="relative m-auto w-full max-w-md px-12">
                    <p className="text-2xs font-medium uppercase tracking-[0.18em] text-granate-300">Gestión de impresión</p>
                    <p className="mt-4 text-[28px] font-semibold leading-tight tracking-tight">
                        Cada página impresa, contada y facturada a tiempo.
                    </p>
                    <ul className="mt-10 space-y-5 text-sm text-zinc-300">
                        {PUNTOS.map(({ icono: Icono, titulo, texto }) => (
                            <li key={titulo} className="flex gap-3.5">
                                <span className="mt-0.5 flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-md bg-white/5 ring-1 ring-white/10">
                                    <Icono className="h-4 w-4 text-zinc-200" />
                                </span>
                                <span>
                                    <span className="block font-medium text-white">{titulo}</span>
                                    <span className="block text-zinc-400">{texto}</span>
                                </span>
                            </li>
                        ))}
                    </ul>
                </div>
            </aside>
        </div>
    );
};

export default LoginPage;
