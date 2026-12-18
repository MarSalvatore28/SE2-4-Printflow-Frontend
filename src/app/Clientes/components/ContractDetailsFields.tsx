import React from 'react';
import { type ClienteFormData, type ClienteParaTabla } from '@models/Cliente/cliente.types';
import { BuscadorInteligente } from '@components/Shared/BuscadorInteligente';
import { OPCIONES_FACTURACION, normalizarDecimal } from '@app/Clientes/utils/formularioCliente';

interface ContractDetailsFieldsProps {
    formData: ClienteFormData;
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => void;
    clients?: ClienteParaTabla[];
}

// Un bloque del formulario: título corto, una línea que explica y sus campos.
// Los bloques se separan con una línea fina, sin cajas ni íconos de colores.
const Seccion = ({ titulo, descripcion, children, primera = false }: { titulo: string; descripcion?: string; children: React.ReactNode; primera?: boolean }) => (
    <section className={primera ? '' : 'border-t border-zinc-200 pt-6'}>
        <div className="mb-4">
            <h3 className="text-sm font-semibold text-zinc-900">{titulo}</h3>
            {descripcion && <p className="mt-0.5 text-xs text-zinc-500">{descripcion}</p>}
        </div>
        {children}
    </section>
);

// Campo de dinero con el signo «$» dentro, alineado a la derecha como en un libro contable
const CampoDinero = (props: React.InputHTMLAttributes<HTMLInputElement>) => (
    <div className="relative">
        <span aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-zinc-400">$</span>
        <input {...props} className="pf-input pl-7 text-right tabular-nums" />
    </div>
);

export const ContractDetailsFields: React.FC<ContractDetailsFieldsProps> = ({ formData, onChange, clients = [] }) => {

    // Nombre del cliente elegido: sale del formulario, sin un estado aparte
    const searchTerm = formData.cliente_id
        ? clients.find(c => c.id_cliente === Number(formData.cliente_id))?.nombre ?? ''
        : '';

    const handleClientSelect = (client: ClienteParaTabla) => {
        onChange({
            target: {
                name: 'cliente_id',
                value: client.id_cliente
            }
        } as unknown as React.ChangeEvent<HTMLInputElement>);
    };

    const buscarClientes = async (term: string) => {
        return new Promise<ClienteParaTabla[]>((resolve) => {
            if (!term) {
                resolve([]);
                return;
            }
            const results = clients.filter(client =>
                client.nombre.toLowerCase().includes(term.toLowerCase()) ||
                client.ruc.includes(term)
            );
            resolve(results);
        });
    };

    // La coma decimal se convierte en punto (normalizarDecimal); lo que no es un número no entra
    const handleNumericChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const valor = normalizarDecimal(e.target.value);
        if (valor === null) return;
        onChange({
            ...e,
            target: { name: e.target.name, value: valor, type: 'text' }
        } as unknown as React.ChangeEvent<HTMLInputElement>);
    };

    const preventNegativeKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (['-', '+', 'e', 'E'].includes(e.key)) {
            e.preventDefault();
        }
    };

    const numerico = {
        type: 'text',
        inputMode: 'decimal' as const,
        onChange: handleNumericChange,
        onKeyDown: preventNegativeKey,
    };

    return (
        <div className="space-y-6">

            <Seccion titulo="Cliente" descripcion="El cliente al que se le asigna este contrato." primera>
                <label htmlFor="contrato-cliente" className="pf-label">
                    Cliente <span className="text-granate-700" aria-hidden="true">*</span>
                </label>
                <BuscadorInteligente<ClienteParaTabla>
                    inputId="contrato-cliente"
                    key={formData.cliente_id ? `cliente-${formData.cliente_id}` : 'sin-cliente'}
                    placeholder="Busca por nombre o RUC…"
                    buscarFn={buscarClientes}
                    onSeleccionar={handleClientSelect}
                    renderItem={(client) => (
                        <div className="flex flex-col">
                            <span className="text-sm font-medium text-zinc-900">{client.nombre}</span>
                            <span className="text-xs text-zinc-500 tabular-nums">RUC {client.ruc}</span>
                        </div>
                    )}
                    getItemKey={(client) => client.id_cliente}
                    getItemLabel={(client) => client.nombre}
                    initialValue={searchTerm}
                    itemsCompletos={clients}
                    minCaracteres={1}
                />
            </Seccion>

            <Seccion titulo="Vigencia" descripcion="Desde cuándo rige el contrato. Si no tiene fecha de fin, queda abierto.">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-5 gap-y-5">
                    <div>
                        <label htmlFor="contrato-fecha-inicio" className="pf-label">
                            Fecha de inicio <span className="text-granate-700" aria-hidden="true">*</span>
                        </label>
                        <input
                            id="contrato-fecha-inicio"
                            type="date"
                            name="fecha_inicio"
                            className="pf-input tabular-nums"
                            value={formData.fecha_inicio || ''}
                            onChange={onChange}
                        />
                    </div>
                    <div>
                        <label htmlFor="contrato-fecha-fin" className="pf-label">
                            Fecha de fin <span className="font-normal text-zinc-400">(opcional)</span>
                        </label>
                        <input
                            id="contrato-fecha-fin"
                            type="date"
                            name="fecha_fin"
                            className="pf-input tabular-nums"
                            value={formData.fecha_fin || ''}
                            onChange={onChange}
                        />
                    </div>
                </div>
            </Seccion>

            <Seccion titulo="Servicios" descripcion="Qué incluye el contrato y cómo se factura la impresora.">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-x-5 gap-y-5">
                    <div>
                        <label htmlFor="contrato-tiene-renta" className="pf-label">Renta de equipos</label>
                        <select
                            id="contrato-tiene-renta"
                            name="tiene_renta"
                            className="pf-select"
                            value={formData.tiene_renta ? 'true' : 'false'}
                            onChange={(e) => onChange({ ...e, target: { ...e.target, name: 'tiene_renta', value: e.target.value === 'true' } as unknown as EventTarget & HTMLSelectElement })}
                        >
                            <option value="false">No (propia)</option>
                            <option value="true">Sí (en renta)</option>
                        </select>
                    </div>
                    <div>
                        <label htmlFor="contrato-software-control" className="pf-label">Software de control</label>
                        <select
                            id="contrato-software-control"
                            name="tiene_software_control"
                            className="pf-select"
                            value={formData.tiene_software_control ? 'true' : 'false'}
                            onChange={(e) => onChange({ ...e, target: { ...e.target, name: 'tiene_software_control', value: e.target.value === 'true' } as unknown as EventTarget & HTMLSelectElement })}
                        >
                            <option value="false">No</option>
                            <option value="true">Sí (instalado)</option>
                        </select>
                    </div>
                    <div>
                        <label htmlFor="contrato-printer-bill" className="pf-label">Facturación de impresora</label>
                        <select
                            id="contrato-printer-bill"
                            name="printer_bill"
                            className="pf-select"
                            value={formData.printer_bill}
                            onChange={onChange}
                        >
                            {OPCIONES_FACTURACION.map((o) => (
                                <option key={o.valor} value={o.valor}>{o.etiqueta}</option>
                            ))}
                        </select>
                    </div>
                </div>
            </Seccion>

            <Seccion titulo="Tarifas" descripcion="Copias incluidas al mes, su costo y lo que se cobra por cada copia de más.">
                <div className="overflow-x-auto">
                    <table className="w-full min-w-[480px] text-sm">
                        <thead>
                            <tr className="text-left">
                                <th scope="col" className="w-1/4 pb-2 pr-4 text-xs font-medium text-zinc-500"><span className="sr-only">Tipo de impresión</span></th>
                                <th scope="col" className="pb-2 pr-4 text-xs font-medium text-zinc-500">Cantidades incluidas</th>
                                <th scope="col" className="pb-2 pr-4 text-xs font-medium text-zinc-500">Costo por copia</th>
                                <th scope="col" className="pb-2 text-xs font-medium text-zinc-500">Costo por excedente</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr>
                                <th scope="row" className="py-1.5 pr-4 text-left text-[13px] font-medium text-zinc-700">Impresión B/N</th>
                                <td className="py-1.5 pr-4">
                                    <label htmlFor="contrato-bn-incluidas" className="sr-only">Cantidades incluidas, impresión B/N</label>
                                    <input
                                        id="contrato-bn-incluidas"
                                        name="impresiones_bn_incluidas"
                                        className="pf-input text-right tabular-nums"
                                        placeholder="0"
                                        value={formData.impresiones_bn_incluidas ?? ''}
                                        {...numerico}
                                    />
                                </td>
                                <td className="py-1.5 pr-4">
                                    <label htmlFor="contrato-costo-bn" className="sr-only">Costo por copia, impresión B/N</label>
                                    <CampoDinero
                                        id="contrato-costo-bn"
                                        name="costo_impresion_bn"
                                        placeholder="0.0000"
                                        value={formData.costo_impresion_bn ?? ''}
                                        {...numerico}
                                    />
                                </td>
                                <td className="py-1.5">
                                    <label htmlFor="contrato-excedente-bn" className="sr-only">Costo por excedente, impresión B/N</label>
                                    <CampoDinero
                                        id="contrato-excedente-bn"
                                        name="costo_excedente_impresion_bn"
                                        placeholder="0.0000"
                                        value={formData.costo_excedente_impresion_bn ?? ''}
                                        {...numerico}
                                    />
                                </td>
                            </tr>
                            <tr>
                                <th scope="row" className="py-1.5 pr-4 text-left text-[13px] font-medium text-zinc-700">Impresión color</th>
                                <td className="py-1.5 pr-4">
                                    <label htmlFor="contrato-color-incluidas" className="sr-only">Cantidades incluidas, impresión color</label>
                                    <input
                                        id="contrato-color-incluidas"
                                        name="impresiones_color_incluidas"
                                        className="pf-input text-right tabular-nums"
                                        placeholder="0"
                                        value={formData.impresiones_color_incluidas ?? ''}
                                        {...numerico}
                                    />
                                </td>
                                <td className="py-1.5 pr-4">
                                    <label htmlFor="contrato-costo-color" className="sr-only">Costo por copia, impresión color</label>
                                    <CampoDinero
                                        id="contrato-costo-color"
                                        name="costo_impresion_color"
                                        placeholder="0.0000"
                                        value={formData.costo_impresion_color ?? ''}
                                        {...numerico}
                                    />
                                </td>
                                <td className="py-1.5">
                                    <label htmlFor="contrato-excedente-color" className="sr-only">Costo por excedente, impresión color</label>
                                    <CampoDinero
                                        id="contrato-excedente-color"
                                        name="costo_excedente_impresion_color"
                                        placeholder="0.0000"
                                        value={formData.costo_excedente_impresion_color ?? ''}
                                        {...numerico}
                                    />
                                </td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </Seccion>
        </div>
    );
};

export default ContractDetailsFields;
