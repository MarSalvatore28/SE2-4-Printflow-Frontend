import React from 'react';
import { type Area } from '../types';
import BusquedaInteligenteClientes from '@app/Clientes/components/BusquedaInteligenteClientes';
import { type Client } from '@app/Clientes/types';

interface AreaDetailsFieldsProps {
    formData: Partial<Area>;
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => void;
    onSelectCliente: (cliente: Client) => void;
    allClients?: Client[];
}

export const AreaDetailsFields: React.FC<AreaDetailsFieldsProps> = ({
    formData = {},
    onChange,
    onSelectCliente,
    allClients = []
}) => {
    // Al editar, el buscador muestra el cliente actual del área (antes aparecía vacío)
    const nombreCliente = formData.cliente_nombre
        || allClients.find((c) => c.id_cliente === formData.cliente_id)?.nombre
        || '';
    // El aviso de nombre vacío aparece solo después de que la persona pasó por el campo
    const [nombreTocado, setNombreTocado] = React.useState(false);
    const nombre = formData?.nombre || '';
    const mostrarErrorNombre = nombreTocado && !nombre.trim();

    return (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-5 gap-y-5">
            <div className="md:col-span-2">
                <label htmlFor="area-cliente" className="pf-label">
                    Cliente <span className="text-granate-700" aria-hidden="true">*</span>
                </label>
                <BusquedaInteligenteClientes
                    inputId="area-cliente"
                    defaultValue={nombreCliente}
                    onSeleccionar={onSelectCliente}
                    placeholder="Busca el cliente al que pertenece el área…"
                    itemsCompletos={allClients}
                    onInputChange={() => {
                    }}
                />
                <p className="pf-ayuda">Cada área pertenece a un solo cliente.</p>
            </div>

            <div>
                <label htmlFor="area-nombre" className="pf-label">
                    Nombre del área <span className="text-granate-700" aria-hidden="true">*</span>
                </label>
                <input
                    id="area-nombre"
                    type="text"
                    name="nombre"
                    className={`pf-input ${mostrarErrorNombre ? '!border-red-400 focus:!ring-red-500/15' : ''}`}
                    placeholder="Ej.: Gerencia, Producción"
                    value={nombre}
                    onChange={onChange}
                    onBlur={() => setNombreTocado(true)}
                    required
                    aria-invalid={mostrarErrorNombre || undefined}
                    aria-describedby={mostrarErrorNombre ? 'area-nombre-error' : undefined}
                />
                {mostrarErrorNombre && (
                    <p id="area-nombre-error" className="pf-error">Escribe el nombre del área.</p>
                )}
            </div>

            <div>
                <label htmlFor="area-descripcion" className="pf-label">
                    Descripción <span className="font-normal text-zinc-400">(opcional)</span>
                </label>
                <textarea
                    id="area-descripcion"
                    name="descripcion"
                    rows={2}
                    className="pf-input resize-y"
                    placeholder="Para qué se usa o dónde está"
                    value={formData?.descripcion || ''}
                    onChange={onChange}
                />
            </div>
        </div>
    );
};

export default AreaDetailsFields;
