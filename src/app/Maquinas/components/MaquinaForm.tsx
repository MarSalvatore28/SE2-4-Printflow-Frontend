import { useEffect, useRef, useState, type FC, type ReactNode } from 'react';
import { Plus, X } from 'lucide-react';
import { Boton } from '@components/ui/Boton';
import type {
    Maquina,
    MaquinaFormData,
    Modelo,
    TipoImpresion,
    FormatoImpresion
} from '@models/Maquina/maquina.types';

interface MaquinaFormValues {
    serie: string;
    modelo_id: string;
    tipo_impresion_id: string;
    formato_impresion_id: string;
}

type ErroresCampo = Partial<Record<keyof MaquinaFormValues, string>>;

interface MaquinaFormProps {
    maquina: Maquina | null;
    modelos: Modelo[];
    tipos: TipoImpresion[];
    formatos: FormatoImpresion[];
    isSubmitting: boolean;
    errorApi: string | null;
    onSave: (datos: MaquinaFormData) => void;
    onCancel: () => void;
    onCrearModelo: (nombre: string) => Promise<Modelo>;
}

// Misma regla que el backend: mayúsculas y sin espacios.
const normalizarSerie = (serie: string) => serie.replace(/\s+/g, '').toUpperCase();

const valoresIniciales = (maquina: Maquina | null): MaquinaFormValues => ({
    serie: maquina?.serie ?? '',
    modelo_id: maquina?.modelo_id ? String(maquina.modelo_id) : '',
    tipo_impresion_id: maquina?.tipo_impresion_id ? String(maquina.tipo_impresion_id) : '',
    formato_impresion_id: maquina?.formato_impresion_id ? String(maquina.formato_impresion_id) : ''
});

// Campo con el estilo común; en rojo solo si ya se intentó guardar y falló la validación
const inputClass = (conError: boolean, base: 'pf-input' | 'pf-select' = 'pf-input') =>
    `${base} ${conError ? '!border-red-400 focus:!ring-red-500/15' : ''}`;

// Asterisco de campo obligatorio
const Obligatorio = () => <span className="text-granate-700" aria-hidden="true">*</span>;

export const MaquinaForm: FC<MaquinaFormProps> = ({
    maquina,
    modelos,
    tipos,
    formatos,
    isSubmitting,
    errorApi,
    onSave,
    onCancel,
    onCrearModelo
}) => {
    const [valores, setValores] = useState<MaquinaFormValues>(() => valoresIniciales(maquina));
    const [errores, setErrores] = useState<ErroresCampo>({});

    const [creandoModelo, setCreandoModelo] = useState(false);
    const nuevoModeloRef = useRef<HTMLInputElement>(null);
    // Al pulsar «nuevo modelo» el foco pasa a su campo (lo pidió el usuario con el botón)
    useEffect(() => {
        if (creandoModelo) nuevoModeloRef.current?.focus();
    }, [creandoModelo]);
    const [nombreModelo, setNombreModelo] = useState('');
    const [errorModelo, setErrorModelo] = useState<string | null>(null);
    const [guardandoModelo, setGuardandoModelo] = useState(false);

    const cambiar = (campo: keyof MaquinaFormValues, valor: string) => {
        setValores(prev => ({ ...prev, [campo]: valor }));
        setErrores(prev => ({ ...prev, [campo]: undefined }));
    };

    const validar = (): ErroresCampo => {
        const e: ErroresCampo = {};
        if (!normalizarSerie(valores.serie)) e.serie = 'Escribe la serie de la máquina.';
        else if (normalizarSerie(valores.serie).length > 50) e.serie = 'La serie no puede tener más de 50 caracteres.';
        if (!valores.modelo_id) e.modelo_id = 'Elige un modelo.';
        if (!valores.tipo_impresion_id) e.tipo_impresion_id = 'Elige el tipo de impresión.';
        return e;
    };

    const handleGuardar = () => {
        const e = validar();
        setErrores(e);
        if (Object.keys(e).length > 0) return;
        onSave({
            serie: normalizarSerie(valores.serie),
            modelo_id: Number(valores.modelo_id),
            tipo_impresion_id: Number(valores.tipo_impresion_id),
            formato_impresion_id: valores.formato_impresion_id ? Number(valores.formato_impresion_id) : null
        });
    };

    const handleCrearModelo = async () => {
        const nombre = nombreModelo.trim();
        if (!nombre) {
            setErrorModelo('Escribe el nombre del modelo.');
            return;
        }
        setGuardandoModelo(true);
        setErrorModelo(null);
        try {
            const nuevo = await onCrearModelo(nombre);
            cambiar('modelo_id', String(nuevo.id_modelo));
            setNombreModelo('');
            setCreandoModelo(false);
        } catch (err) {
            setErrorModelo(err instanceof Error ? err.message : 'No se pudo crear el modelo');
        } finally {
            setGuardandoModelo(false);
        }
    };

    const serieNormalizada = normalizarSerie(valores.serie);
    const modelosVisibles = modelos.filter(m => m.activo || String(m.id_modelo) === valores.modelo_id);
    const textoGuardar = maquina ? 'Actualizar máquina' : 'Guardar máquina';
    // Bajo la serie: el error, o cómo se guardará si se normaliza
    let avisoSerie: ReactNode = null;
    if (errores.serie) {
        avisoSerie = <p id="maquina-serie-ayuda" className="pf-error">{errores.serie}</p>;
    } else if (serieNormalizada && serieNormalizada !== valores.serie) {
        avisoSerie = <p id="maquina-serie-ayuda" className="pf-ayuda">Se guardará como <span className="font-mono font-medium text-zinc-700">{serieNormalizada}</span></p>;
    }

    return (
        <div className="flex flex-col gap-5">
            {maquina?.asignada && (
                <div className="rounded-md border border-zinc-200 bg-zinc-50 px-4 py-3 text-sm text-zinc-600">
                    <p className="font-medium text-zinc-900">Asignación vigente</p>
                    <p className="mt-0.5">
                        {maquina.cliente_nombre}
                        {maquina.area_nombre ? ` · ${maquina.area_nombre}` : ''}
                        {maquina.ip ? ` · IP ${maquina.ip}` : ''}
                    </p>
                </div>
            )}

            {errorApi && (
                <div role="alert" className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
                    {errorApi}
                </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-5 gap-y-5">
                <div>
                    <label htmlFor="maquina-serie" className="pf-label">Serie <Obligatorio /></label>
                    <input
                        id="maquina-serie"
                        name="serie"
                        type="text"
                        className={`${inputClass(!!errores.serie)} font-mono`}
                        placeholder="Ej.: SIMA0001"
                        value={valores.serie}
                        onChange={(e) => cambiar('serie', e.target.value)}
                        maxLength={60}
                        aria-invalid={errores.serie ? true : undefined}
                        aria-describedby={avisoSerie ? 'maquina-serie-ayuda' : undefined}
                    />
                    {avisoSerie}
                </div>

                <div>
                    <label htmlFor="maquina-tipo" className="pf-label">Tipo de impresión <Obligatorio /></label>
                    <select
                        id="maquina-tipo"
                        name="tipo_impresion_id"
                        className={inputClass(!!errores.tipo_impresion_id, 'pf-select')}
                        aria-invalid={errores.tipo_impresion_id ? true : undefined}
                        value={valores.tipo_impresion_id}
                        onChange={(e) => cambiar('tipo_impresion_id', e.target.value)}
                    >
                        <option value="">Selecciona…</option>
                        {tipos.map(t => (
                            <option key={t.id_tipo_impresion} value={t.id_tipo_impresion}>
                                {t.nombre === 'BN' ? 'B/N' : t.nombre}
                            </option>
                        ))}
                    </select>
                    {errores.tipo_impresion_id && <p className="pf-error">{errores.tipo_impresion_id}</p>}
                </div>

                <div>
                    <label htmlFor="maquina-modelo" className="pf-label">Modelo <Obligatorio /></label>
                    <div className="flex gap-2">
                        <select
                            id="maquina-modelo"
                            name="modelo_id"
                            className={inputClass(!!errores.modelo_id, 'pf-select')}
                            aria-invalid={errores.modelo_id ? true : undefined}
                            value={valores.modelo_id}
                            onChange={(e) => cambiar('modelo_id', e.target.value)}
                        >
                            <option value="">Selecciona…</option>
                            {modelosVisibles.map(m => (
                                <option key={m.id_modelo} value={m.id_modelo}>{m.nombre}</option>
                            ))}
                        </select>
                        {!creandoModelo && (
                            <button
                                type="button"
                                onClick={() => { setCreandoModelo(true); setErrorModelo(null); }}
                                className="pf-boton-secundario shrink-0"
                            >
                                <Plus aria-hidden="true" className="h-4 w-4 text-zinc-500" /> Nuevo modelo
                            </button>
                        )}
                    </div>
                    {errores.modelo_id && <p className="pf-error">{errores.modelo_id}</p>}

                    {creandoModelo && (
                        <div className="mt-3 rounded-md border border-zinc-200 bg-zinc-50 p-3">
                            <label htmlFor="nuevo-modelo" className="pf-label">Nombre del nuevo modelo</label>
                            <div className="flex gap-2">
                                <input
                                    ref={nuevoModeloRef}
                                    id="nuevo-modelo"
                                    type="text"
                                    className={inputClass(!!errorModelo)}
                                    placeholder="Ej.: Ricoh IM C3000"
                                    value={nombreModelo}
                                    onChange={(e) => { setNombreModelo(e.target.value); setErrorModelo(null); }}
                                    onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); void handleCrearModelo(); } }}
                                    maxLength={100}
                                />
                                <button
                                    type="button"
                                    onClick={handleCrearModelo}
                                    disabled={guardandoModelo}
                                    className="pf-boton-secundario shrink-0"
                                >
                                    {guardandoModelo ? 'Creando…' : 'Crear modelo'}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => { setCreandoModelo(false); setNombreModelo(''); setErrorModelo(null); }}
                                    className="pf-boton-icono shrink-0 self-center"
                                    aria-label="Cancelar nuevo modelo"
                                    title="Cancelar"
                                >
                                    <X aria-hidden="true" className="h-4 w-4" />
                                </button>
                            </div>
                            {errorModelo && <p className="pf-error">{errorModelo}</p>}
                        </div>
                    )}
                </div>

                <div>
                    <label htmlFor="maquina-formato" className="pf-label">Formato de impresión</label>
                    <select
                        id="maquina-formato"
                        name="formato_impresion_id"
                        className={inputClass(false, 'pf-select')}
                        value={valores.formato_impresion_id}
                        onChange={(e) => cambiar('formato_impresion_id', e.target.value)}
                    >
                        <option value="">Sin especificar</option>
                        {formatos.map(f => (
                            <option key={f.id_formato} value={f.id_formato}>{f.nombre}</option>
                        ))}
                    </select>
                </div>
            </div>

            <div className="-mx-5 -mb-5 mt-1 flex flex-col-reverse gap-2 rounded-b-lg border-t border-zinc-200 bg-zinc-50/60 px-5 py-4 sm:flex-row sm:justify-end">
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

export default MaquinaForm;
