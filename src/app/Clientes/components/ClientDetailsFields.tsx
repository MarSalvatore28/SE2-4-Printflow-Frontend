import React from 'react';
import { type ClienteFormData } from '@models/Cliente/cliente.types';
import { errorRuc, textoPermitido } from '@app/Clientes/utils/formularioCliente';
import { CheckCircle2 } from 'lucide-react';

interface ClientDetailsFieldsProps {
    formData: ClienteFormData;
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => void;
}

export const ClientDetailsFields: React.FC<ClientDetailsFieldsProps> = ({ formData, onChange }) => {

    const handleTextChange = (e: React.ChangeEvent<HTMLInputElement>, maxLength: number = 80) => {
        const { name, value } = e.target;

        if (!textoPermitido(value)) {
            return;
        }

        let newValue = value;
        if (newValue.length > maxLength) {
            newValue = newValue.slice(0, maxLength);
        }

        onChange({
            ...e,
            target: {
                ...e.target,
                name: name,
                value: newValue
            }
        } as React.ChangeEvent<HTMLInputElement>);
    };

    const handleRucChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        let value = e.target.value.replace(/\D/g, '');

        if (value.length > 13) {
            value = value.slice(0, 13);
        }

        const syntheticEvent = {
            ...e,
            target: {
                ...e.target,
                value: value,
                name: 'ruc'
            }
        };

        onChange(syntheticEvent as React.ChangeEvent<HTMLInputElement>);
    };

    // El error del RUC se muestra cuando ya escribió los 13 dígitos o salió del campo, no mientras empieza a escribir
    const [rucTocado, setRucTocado] = React.useState(false);
    const mensajeRuc = errorRuc(formData.ruc || '');
    const ruc = formData.ruc || '';
    const mostrarErrorRuc = Boolean(ruc) && Boolean(mensajeRuc) && (rucTocado || ruc.length === 13);
    const rucValido = Boolean(ruc) && !mensajeRuc && ruc.length === 13;
    const nombre = formData.nombre || '';
    const razon = formData.razon_social || '';

    const contador = (n: number) => (
        <span className={`text-xs tabular-nums ${n >= 80 ? 'text-amber-600' : 'text-zinc-400'}`}>{n}/80</span>
    );

    return (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-5 gap-y-5">
            <div>
                <div className="flex items-baseline justify-between">
                    <label htmlFor="cliente-nombre" className="pf-label">
                        Nombre comercial <span className="text-granate-700" aria-hidden="true">*</span>
                    </label>
                    {contador(nombre.length)}
                </div>
                <input
                    id="cliente-nombre"
                    type="text"
                    name="nombre"
                    className="pf-input"
                    placeholder="Ej.: Mi Empresa S.A."
                    value={nombre}
                    onChange={(e) => handleTextChange(e, 80)}
                    maxLength={80}
                    required
                />
            </div>

            <div>
                <label htmlFor="cliente-ruc" className="pf-label">
                    RUC <span className="text-granate-700" aria-hidden="true">*</span>
                </label>
                <div className="relative">
                    <input
                        id="cliente-ruc"
                        type="text"
                        inputMode="numeric"
                        name="ruc"
                        className={`pf-input tabular-nums pr-9 ${mostrarErrorRuc ? '!border-red-400 focus:!ring-red-500/15' : ''}`}
                        placeholder="13 dígitos, termina en 001"
                        value={ruc}
                        onChange={handleRucChange}
                        onBlur={() => setRucTocado(true)}
                        maxLength={13}
                        required
                        aria-invalid={mostrarErrorRuc || undefined}
                        aria-describedby="cliente-ruc-ayuda"
                    />
                    {rucValido && (
                        <CheckCircle2 aria-hidden="true" className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-600" />
                    )}
                </div>
                <p id="cliente-ruc-ayuda" className={mostrarErrorRuc ? 'pf-error' : 'pf-ayuda'}>
                    {mostrarErrorRuc ? mensajeRuc : rucValido ? 'RUC válido.' : `${ruc.length}/13 dígitos`}
                </p>
            </div>

            <div className="md:col-span-2">
                <div className="flex items-baseline justify-between">
                    <label htmlFor="cliente-razon-social" className="pf-label">Razón social</label>
                    {contador(razon.length)}
                </div>
                <input
                    id="cliente-razon-social"
                    type="text"
                    name="razon_social"
                    className="pf-input"
                    placeholder="Nombre legal completo"
                    value={razon}
                    onChange={(e) => handleTextChange(e, 80)}
                    maxLength={80}
                />
            </div>
        </div>
    );
};

export default ClientDetailsFields;
