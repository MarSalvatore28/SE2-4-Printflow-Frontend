import { useEffect, useRef, useState, type FC, type ReactNode } from 'react';
import { ArrowRight } from 'lucide-react';
import { BuscadorInteligente } from '@components/Shared/BuscadorInteligente';
import { Boton } from '@components/ui/Boton';
import { Etiqueta } from '@components/ui/Etiqueta';
import { fetchUltimaLectura } from '@services/Maquinas/reemplazos.service';
import type { Maquina } from '@models/Maquina/maquina.types';
import type { LecturaAprobada, ReemplazoFormData } from '@models/Maquina/reemplazo.types';
import { formatNumber, formatFechaISO } from '@utils/formatUtils';
import {
    validarReemplazo,
    type ErroresReemplazo,
    type ValoresReemplazo,
} from '@app/Maquinas/utils/validarReemplazo';

interface ReemplazoFormProps {
    /** Máquinas recién leídas de la API: las asignadas pueden salir, las libres pueden entrar. */
    maquinas: Maquina[];
    tipos: string[];
    isSubmitting: boolean;
    errorApi: string | null;
    onSave: (datos: ReemplazoFormData) => void;
    onCancel: () => void;
}

type Valores = ValoresReemplazo;
type Errores = ErroresReemplazo;

const VACIO: Valores = {
    fecha_danio: '',
    fecha_instalacion_entrante: '',
    periodo_afectado: '',
    tipo_cambio: '',
    razon_cambio: '',
    contador_final_saliente_bn: '',
    contador_final_saliente_color: '',
    contador_inicial_entrante_bn: '',
    contador_inicial_entrante_color: '',
    ip_address: ''
};

const hoyLocal = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

// Campo con el estilo común; en rojo solo si ya se intentó registrar y falló la validación
const inputClass = (conError: boolean, base: 'pf-input' | 'pf-select' = 'pf-input') =>
    `${base} ${conError ? '!border-red-400 focus:!ring-red-500/15' : ''}`;

// Asterisco de campo obligatorio
const Obligatorio = () => <span className="text-granate-700" aria-hidden="true">*</span>;

// Bloque del formulario: subtítulo, una línea de ayuda y sus campos; separado del anterior por una línea
const Seccion: FC<{ titulo: string; ayuda: string; primera?: boolean; children: ReactNode }> = ({ titulo, ayuda, primera = false, children }) => (
    <section className={primera ? '' : 'mt-6 border-t border-zinc-200 pt-6'}>
        <h3 className="text-sm font-semibold text-zinc-900">{titulo}</h3>
        <p className="mt-0.5 mb-4 text-xs text-zinc-500">{ayuda}</p>
        {children}
    </section>
);

// Cada palabra debe aparecer en la serie, el modelo, la IP, el cliente o el área
const filtrar = (lista: Maquina[], termino: string) => {
    const palabras = termino.toLowerCase().split(/\s+/).filter(Boolean);
    return lista.filter(m => {
        const texto = [m.serie, m.modelo, m.ip, m.cliente_nombre, m.area_nombre].filter(Boolean).join(' ').toLowerCase();
        return palabras.every(p => texto.includes(p));
    });
};

// Bajo el campo: el error, o si no hay error la ayuda
const textoBajoCampo = (error: string | undefined, ayuda: ReactNode) => {
    if (error) return <p className="pf-error">{error}</p>;
    if (ayuda) return <p className="pf-ayuda">{ayuda}</p>;
    return null;
};

// B/N en lugar de BN en las etiquetas
const etiquetaTipo = (tipo: string) => (tipo === 'BN' ? 'B/N' : tipo);

const Campo: FC<{ id: string; label: string; obligatorio?: boolean; error?: string; ayuda?: ReactNode; children: ReactNode }> = ({ id, label, obligatorio = false, error, ayuda, children }) => (
    <div>
        <label htmlFor={id} className="pf-label">{label}{obligatorio && <> <Obligatorio /></>}</label>
        {children}
        {textoBajoCampo(error, ayuda)}
    </div>
);

const TextoLectura: FC<{ lectura: LecturaAprobada | null | undefined; sinLectura: string }> = ({ lectura, sinLectura }) => {
    if (lectura === undefined) return null;
    if (lectura === null) return <>{sinLectura}</>;
    return (
        <>Última lectura aprobada ({lectura.periodo}): B/N <span className="tabular-nums font-medium text-zinc-700">{formatNumber(lectura.bn)}</span> · color <span className="tabular-nums font-medium text-zinc-700">{formatNumber(lectura.color)}</span>. El contador no puede ser menor.</>
    );
};

export const ReemplazoForm: FC<ReemplazoFormProps> = ({ maquinas, tipos, isSubmitting, errorApi, onSave, onCancel }) => {
    const [saliente, setSaliente] = useState<Maquina | null>(null);
    const [entrante, setEntrante] = useState<Maquina | null>(null);
    const [valores, setValores] = useState<Valores>(VACIO);
    const [periodoEditado, setPeriodoEditado] = useState(false);
    const [errores, setErrores] = useState<Errores>({});
    // undefined = aún no se consulta; null = la máquina no tiene lecturas aprobadas
    const [lecturaSaliente, setLecturaSaliente] = useState<LecturaAprobada | null | undefined>(undefined);
    const [lecturaEntrante, setLecturaEntrante] = useState<LecturaAprobada | null | undefined>(undefined);

    // El error de la API aparece arriba del formulario: se lleva a la vista al llegar
    const alertaRef = useRef<HTMLDivElement>(null);
    useEffect(() => {
        if (errorApi) alertaRef.current?.scrollIntoView({ block: 'center' });
    }, [errorApi]);

    const hoy = hoyLocal();
    const asignadas = maquinas.filter(m => m.activo && m.asignada);
    const libres = maquinas.filter(m => m.activo && !m.asignada);

    const cambiar = (campo: keyof Valores, valor: string) => {
        setValores(prev => {
            const nuevo = { ...prev, [campo]: valor };
            // El período sigue al mes del daño mientras el usuario no lo cambie a mano
            if (campo === 'fecha_danio' && !periodoEditado && valor) nuevo.periodo_afectado = valor.slice(0, 7);
            return nuevo;
        });
        if (campo === 'periodo_afectado') setPeriodoEditado(true);
        setErrores(prev => ({ ...prev, [campo]: undefined }));
    };

    // Lecturas aprobadas antes del período: guían los contadores (la API rechaza uno menor)
    useEffect(() => {
        const periodo = valores.periodo_afectado;
        if (!saliente || !/^\d{4}-\d{2}$/.test(periodo)) return;
        let cancelado = false;
        fetchUltimaLectura(saliente.id_maquina, periodo)
            .then(l => { if (!cancelado) setLecturaSaliente(l); })
            .catch(() => { if (!cancelado) setLecturaSaliente(undefined); });
        return () => { cancelado = true; };
    }, [saliente, valores.periodo_afectado]);

    useEffect(() => {
        const periodo = valores.periodo_afectado;
        if (!entrante || !/^\d{4}-\d{2}$/.test(periodo)) return;
        let cancelado = false;
        fetchUltimaLectura(entrante.id_maquina, periodo)
            .then(l => { if (!cancelado) setLecturaEntrante(l); })
            .catch(() => { if (!cancelado) setLecturaEntrante(undefined); });
        return () => { cancelado = true; };
    }, [entrante, valores.periodo_afectado]);

    const validar = (): Errores => validarReemplazo(valores, saliente, entrante, hoy);

    const handleGuardar = () => {
        const e = validar();
        setErrores(e);
        if (Object.keys(e).length > 0 || !saliente || !entrante) return;
        onSave({
            maquina_saliente_id: saliente.id_maquina,
            maquina_entrante_id: entrante.id_maquina,
            fecha_danio: valores.fecha_danio,
            fecha_instalacion_entrante: valores.fecha_instalacion_entrante,
            periodo_afectado: valores.periodo_afectado,
            tipo_cambio: valores.tipo_cambio,
            razon_cambio: valores.razon_cambio.trim(),
            contador_final_saliente_bn: Number(valores.contador_final_saliente_bn),
            contador_final_saliente_color: Number(valores.contador_final_saliente_color),
            contador_inicial_entrante_bn: Number(valores.contador_inicial_entrante_bn),
            contador_inicial_entrante_color: Number(valores.contador_inicial_entrante_color),
            ip_address: valores.ip_address.trim() || null
        });
    };

    const renderMaquina = (m: Maquina) => (
        <div className="flex flex-col py-0.5">
            <span className="font-mono text-[13px] font-medium tabular-nums text-zinc-900">{m.serie}</span>
            <span className="text-xs text-zinc-500">
                {m.modelo || 'Sin modelo'}
                {m.tipo_impresion ? ` · ${etiquetaTipo(m.tipo_impresion)}` : ''}
                {m.cliente_nombre ? ` · ${m.cliente_nombre}` : ''}
                {m.area_nombre ? ` · ${m.area_nombre}` : ''}
                {m.ip ? ` · ${m.ip}` : ''}
            </span>
        </div>
    );

    // Resumen de la máquina elegida; el rótulo dice si sale o entra
    const tarjeta = (m: Maquina, rotulo: 'Sale' | 'Entra', detalle: ReactNode) => (
        <div className="mt-3 rounded-md border border-zinc-200 bg-zinc-50 px-3.5 py-3 text-sm">
            <div className="flex items-center justify-between gap-2">
                <p className="font-mono text-[13px] font-medium tabular-nums text-zinc-900">{m.serie}</p>
                <Etiqueta tono={rotulo === 'Sale' ? 'neutro' : 'exito'} punto>{rotulo}</Etiqueta>
            </div>
            <p className="text-zinc-600">{m.modelo || 'Sin modelo'}</p>
            <p className="mt-1 text-xs text-zinc-500">{detalle}</p>
        </div>
    );

    return (
        <div className="flex flex-col">
            {errorApi && (
                <div ref={alertaRef} role="alert" data-testid="error-reemplazo" className="mb-5 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
                    {errorApi}
                </div>
            )}

            <Seccion titulo="Las máquinas" ayuda="La saliente debe estar asignada; la entrante, activa y libre." primera>
                <div className="grid grid-cols-1 lg:grid-cols-[1fr_auto_1fr] gap-5 items-start">
                    <div>
                        <p className="pf-label">Máquina saliente (dañada) <Obligatorio /></p>
                        <BuscadorInteligente<Maquina>
                            placeholder="Buscar asignada: serie, modelo, IP o cliente"
                            buscarFn={async (t) => filtrar(asignadas, t)}
                            itemsCompletos={asignadas}
                            getItemKey={(m) => m.id_maquina}
                            getItemLabel={(m) => m.serie}
                            onSeleccionar={(m) => {
                                setSaliente(m);
                                setLecturaSaliente(undefined);
                                setErrores(prev => ({ ...prev, saliente: undefined, entrante: undefined }));
                            }}
                            onClear={() => { setSaliente(null); setLecturaSaliente(undefined); }}
                            renderItem={renderMaquina}
                        />
                        {errores.saliente && <p className="pf-error">{errores.saliente}</p>}
                        {saliente && tarjeta(saliente, 'Sale', (
                            <>
                                {saliente.cliente_nombre} · {saliente.area_nombre}
                                {saliente.ip ? ` · IP ${saliente.ip}` : ''}
                                {saliente.fecha_instalacion ? ` · instalada el ${formatFechaISO(saliente.fecha_instalacion)}` : ''}
                            </>
                        ))}
                    </div>

                    <div className="hidden lg:flex items-center justify-center pt-8 text-zinc-300">
                        <ArrowRight aria-hidden="true" className="w-5 h-5" />
                    </div>

                    <div>
                        <p className="pf-label">Máquina entrante (reemplazo) <Obligatorio /></p>
                        <BuscadorInteligente<Maquina>
                            placeholder="Buscar libre: serie o modelo"
                            buscarFn={async (t) => filtrar(libres, t)}
                            itemsCompletos={libres}
                            getItemKey={(m) => m.id_maquina}
                            getItemLabel={(m) => m.serie}
                            onSeleccionar={(m) => {
                                setEntrante(m);
                                setLecturaEntrante(undefined);
                                setErrores(prev => ({ ...prev, entrante: undefined }));
                            }}
                            onClear={() => { setEntrante(null); setLecturaEntrante(undefined); }}
                            renderItem={renderMaquina}
                        />
                        {errores.entrante && <p className="pf-error">{errores.entrante}</p>}
                        {libres.length === 0 && (
                            <p className="pf-ayuda">No hay máquinas activas sin asignación. Créala primero en la pestaña «Nueva máquina».</p>
                        )}
                        {entrante && tarjeta(entrante, 'Entra', (
                            saliente
                                ? <>Quedará asignada en {saliente.cliente_nombre} · {saliente.area_nombre}, con el mismo contrato{saliente.ip ? ` e IP ${valores.ip_address.trim() || saliente.ip}` : ''}</>
                                : <>Libre · se asigna en el área de la saliente</>
                        ))}
                    </div>
                </div>
            </Seccion>

            <Seccion titulo="El cambio" ayuda="Cuándo se dañó, cuándo se instaló la entrante y por qué.">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-x-5 gap-y-5">
                    <Campo id="reemplazo-fecha-danio" label="Fecha del daño" obligatorio error={errores.fecha_danio} ayuda="Ese día se retira la asignación de la saliente">
                        <input id="reemplazo-fecha-danio" type="date" max={hoy} className={inputClass(!!errores.fecha_danio)}
                            value={valores.fecha_danio} onChange={(e) => cambiar('fecha_danio', e.target.value)} />
                    </Campo>
                    <Campo id="reemplazo-fecha-instalacion" label="Instalación de la entrante" obligatorio error={errores.fecha_instalacion_entrante} ayuda="Igual o posterior a la fecha del daño">
                        <input id="reemplazo-fecha-instalacion" type="date" min={valores.fecha_danio || undefined} max={hoy}
                            className={inputClass(!!errores.fecha_instalacion_entrante)}
                            value={valores.fecha_instalacion_entrante} onChange={(e) => cambiar('fecha_instalacion_entrante', e.target.value)} />
                    </Campo>
                    <Campo id="reemplazo-periodo" label="Período afectado" obligatorio error={errores.periodo_afectado} ayuda="Mes del daño, o el siguiente si ocurrió después del corte">
                        <input id="reemplazo-periodo" type="month" className={inputClass(!!errores.periodo_afectado)}
                            value={valores.periodo_afectado} onChange={(e) => cambiar('periodo_afectado', e.target.value)} />
                    </Campo>
                    <Campo id="reemplazo-tipo" label="Tipo de cambio" obligatorio error={errores.tipo_cambio}>
                        <select id="reemplazo-tipo" className={inputClass(!!errores.tipo_cambio, 'pf-select')}
                            value={valores.tipo_cambio} onChange={(e) => cambiar('tipo_cambio', e.target.value)}>
                            <option value="">Selecciona…</option>
                            {tipos.map(t => <option key={t} value={t}>{t}</option>)}
                        </select>
                    </Campo>
                    <div className="md:col-span-2">
                        <Campo id="reemplazo-razon" label="Razón del cambio" obligatorio error={errores.razon_cambio}>
                            <textarea id="reemplazo-razon" rows={2} maxLength={500} className={inputClass(!!errores.razon_cambio)}
                                placeholder="Ej.: Falla del fusor, la impresora dejó de imprimir"
                                value={valores.razon_cambio} onChange={(e) => cambiar('razon_cambio', e.target.value)} />
                        </Campo>
                    </div>
                </div>
            </Seccion>

            <Seccion titulo="Contadores" ayuda="Total B/N y total color de cada equipo (impresiones + copias), y la IP de la entrante.">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <fieldset className="rounded-md border border-zinc-200 p-4">
                        <legend className="px-1.5 text-[13px] font-medium text-zinc-900">Contador final de la saliente (al salir)</legend>
                        <div className="grid grid-cols-2 gap-4">
                            <Campo id="reemplazo-sal-bn" label="B/N" obligatorio error={errores.contador_final_saliente_bn}>
                                <input id="reemplazo-sal-bn" inputMode="numeric" className={`${inputClass(!!errores.contador_final_saliente_bn)} tabular-nums`}
                                    value={valores.contador_final_saliente_bn} onChange={(e) => cambiar('contador_final_saliente_bn', e.target.value)} />
                            </Campo>
                            <Campo id="reemplazo-sal-color" label="Color" obligatorio error={errores.contador_final_saliente_color}>
                                <input id="reemplazo-sal-color" inputMode="numeric" className={`${inputClass(!!errores.contador_final_saliente_color)} tabular-nums`}
                                    value={valores.contador_final_saliente_color} onChange={(e) => cambiar('contador_final_saliente_color', e.target.value)} />
                            </Campo>
                        </div>
                        <p className="mt-3 text-xs text-zinc-500">
                            {saliente
                                ? <TextoLectura lectura={lecturaSaliente} sinLectura="Sin lecturas aprobadas antes de este período." />
                                : 'Total B/N y total color del equipo (impresiones + copias).'}
                        </p>
                    </fieldset>

                    <fieldset className="rounded-md border border-zinc-200 p-4">
                        <legend className="px-1.5 text-[13px] font-medium text-zinc-900">Contador inicial de la entrante (al entrar)</legend>
                        <div className="grid grid-cols-2 gap-4">
                            <Campo id="reemplazo-ent-bn" label="B/N" obligatorio error={errores.contador_inicial_entrante_bn}>
                                <input id="reemplazo-ent-bn" inputMode="numeric" className={`${inputClass(!!errores.contador_inicial_entrante_bn)} tabular-nums`}
                                    value={valores.contador_inicial_entrante_bn} onChange={(e) => cambiar('contador_inicial_entrante_bn', e.target.value)} />
                            </Campo>
                            <Campo id="reemplazo-ent-color" label="Color" obligatorio error={errores.contador_inicial_entrante_color}>
                                <input id="reemplazo-ent-color" inputMode="numeric" className={`${inputClass(!!errores.contador_inicial_entrante_color)} tabular-nums`}
                                    value={valores.contador_inicial_entrante_color} onChange={(e) => cambiar('contador_inicial_entrante_color', e.target.value)} />
                            </Campo>
                        </div>
                        <p className="mt-3 text-xs text-zinc-500">
                            {entrante
                                ? <TextoLectura lectura={lecturaEntrante} sinLectura="Máquina sin lecturas anteriores: anota lo que marca al instalarse." />
                                : 'Lo que marca la entrante al instalarse; su consumo del mes parte de aquí.'}
                        </p>
                    </fieldset>
                </div>

                <div className="mt-5 md:w-1/3">
                    <Campo id="reemplazo-ip" label="IP de la entrante" error={errores.ip_address}
                        ayuda={saliente?.ip ? `Vacío = la misma IP de la saliente (${saliente.ip})` : 'Vacío = la misma IP de la saliente'}>
                        <input id="reemplazo-ip" className={`${inputClass(!!errores.ip_address)} font-mono`} placeholder={saliente?.ip || '10.20.1.12' /* NOSONAR: IP de ejemplo del placeholder, no se usa para conectarse */}
                            value={valores.ip_address} onChange={(e) => cambiar('ip_address', e.target.value)} maxLength={15} />
                    </Campo>
                </div>
            </Seccion>

            <div className="-mx-5 -mb-5 mt-6 flex flex-col-reverse gap-2 rounded-b-lg border-t border-zinc-200 bg-zinc-50/60 px-5 py-4 sm:flex-row sm:justify-end">
                <Boton onClick={onCancel} disabled={isSubmitting}>
                    Cancelar
                </Boton>
                <Boton variante="primario" onClick={handleGuardar} cargando={isSubmitting}>
                    {isSubmitting ? 'Registrando…' : 'Registrar reemplazo'}
                </Boton>
            </div>
        </div>
    );
};

export default ReemplazoForm;
