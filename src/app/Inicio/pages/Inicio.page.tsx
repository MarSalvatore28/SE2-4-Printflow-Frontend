import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useAuth } from '@context/AuthContext';
import { usePermisos } from '@hooks/usePermisos';
import { modulos, SECCIONES } from '@data/modulos.data';
import { EncabezadoPagina } from '@components/ui/EncabezadoPagina';

const DESCRIPCIONES: Record<string, string> = {
    '/notificaciones': 'Lotes de lecturas recibidos, errores por revisar y avisos.',
    '/informes': 'Consumo y facturación por cliente, área y período.',
    '/lecturas': 'Registrar a mano el contador de una máquina.',
    '/clientes': 'Datos de los clientes y sus contratos de tarifas.',
    '/area': 'Áreas o departamentos de cada cliente.',
    '/maquinas': 'Impresoras, sus series y los reemplazos.',
    '/asignaciones': 'Qué máquina está instalada en qué cliente y área.',
    '/usuarios': 'Cuentas de acceso y sus roles.',
};

const saludo = () => {
    const hora = Number(new Date().toLocaleString('en-US', { timeZone: 'America/Guayaquil', hour: 'numeric', hour12: false }));
    if (hora < 12) return 'Buenos días';
    if (hora < 19) return 'Buenas tardes';
    return 'Buenas noches';
};

const InicioPage = () => {
    const { user } = useAuth();
    const { puedeVer } = usePermisos();
    const visibles = modulos.filter((m) => puedeVer(m.roles));

    return (
        <div>
            <EncabezadoPagina
                titulo={`${saludo()}${user?.nombre ? `, ${user.nombre}` : ''}`}
                descripcion="Elige por dónde empezar."
            />
            <div className="space-y-8">
                {SECCIONES.map((seccion) => {
                    const items = visibles.filter((m) => m.seccion === seccion);
                    if (items.length === 0) return null;
                    return (
                        <section key={seccion}>
                            <h2 className="mb-3 text-xs font-medium uppercase tracking-wider text-zinc-500">{seccion}</h2>
                            <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                                {items.map((m) => (
                                    <li key={m.path}>
                                        <Link
                                            to={m.path}
                                            className="group pf-tarjeta flex h-full items-start gap-3.5 p-4 transition-colors hover:border-zinc-300"
                                        >
                                            <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-md bg-granate-50 text-granate-700 ring-1 ring-inset ring-granate-100">
                                                <m.icon aria-hidden="true" className="h-[18px] w-[18px]" />
                                            </span>
                                            <span className="min-w-0 flex-1">
                                                <span className="flex items-center gap-1 text-sm font-medium text-zinc-900">
                                                    {m.name}
                                                    <ArrowRight aria-hidden="true" className="h-3.5 w-3.5 text-zinc-300 transition-transform group-hover:translate-x-0.5 group-hover:text-zinc-500" />
                                                </span>
                                                <span className="mt-0.5 block text-[13px] text-zinc-500">{DESCRIPCIONES[m.path]}</span>
                                            </span>
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        </section>
                    );
                })}
            </div>
        </div>
    );
};

export default InicioPage;
