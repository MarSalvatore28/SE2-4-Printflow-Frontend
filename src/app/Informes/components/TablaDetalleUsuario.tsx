import React, { useState, useMemo } from 'react';
import { formatNumber } from '@utils/formatUtils';
import type { DetalleTransaccion, MaquinaConsolidada } from '@models/Reporte/reporte.types';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { ordenarTransacciones, type OrdenTabla } from '@app/Informes/utils/ordenTransacciones';



// Formatea fecha con hora: YYYY/MM/DD HH:MM
const formatFechaHora = (fechaStr: string | null | undefined): string => {
    if (!fechaStr) return 'N/A';
    const dStr = typeof fechaStr === 'string' ? fechaStr : (fechaStr as Date).toISOString();
    return dStr.substring(0, 16).replace('T', ' ').replaceAll('-', '/');
};

interface TablaDetalleUsuarioProps {
    data: DetalleTransaccion[];
    consolidado?: MaquinaConsolidada[];
}

interface MaquinaTablaProps {
    ip: string;
    maquina: DetalleTransaccion['maquina'];
    transacciones: DetalleTransaccion[];
    fechaToma: string | null | undefined;
    sortConfig: OrdenTabla;
    onSort: (key: string) => void;
}

interface EncabezadoOrdenableProps {
    clave: string;
    etiqueta: string;
    alineacion: 'left' | 'right';
    clase?: string;
    orden: OrdenTabla;
    onSort: (key: string) => void;
}

// Encabezado que ordena la tabla por su columna; la flecha solo se ve en la columna activa
const EncabezadoOrdenable = ({ clave, etiqueta, alineacion, clase = '', orden, onSort }: EncabezadoOrdenableProps) => {
    const activa = orden.key === clave;
    const derecha = alineacion === 'right';
    const claseExtra = clase ? ` ${clase}` : '';
    return (
        <th className={`${derecha ? 'text-right' : 'text-left'} cursor-pointer select-none hover:!text-zinc-900${activa ? ' !text-zinc-900' : ''}${claseExtra}`} onClick={() => onSort(clave)}>
            <div className={`flex items-center ${derecha ? 'justify-end gap-1' : 'gap-1'}`}>
                {etiqueta}
                <span aria-hidden="true" className={`transition-opacity ${activa ? 'opacity-100' : 'opacity-0'}`}>
                    {activa && orden.direction === 'desc' ? <ChevronDown className="w-3 h-3" /> : <ChevronUp className="w-3 h-3" />}
                </span>
            </div>
        </th>
    );
};

const MaquinaTabla: React.FC<MaquinaTablaProps> = ({ maquina, transacciones, fechaToma, sortConfig, onSort }) => {
    const totalesMaquina = transacciones.reduce((acc, t) => ({
        copia_bn: acc.copia_bn + t.contadores.copia_bn,
        copia_color: acc.copia_color + t.contadores.copia_color,
        print_bn: acc.print_bn + t.contadores.print_bn,
        print_color: acc.print_color + t.contadores.print_color,
        total_impresiones: acc.total_impresiones + t.contadores.print_bn + t.contadores.print_color,
        total_copias: acc.total_copias + t.contadores.copia_bn + t.contadores.copia_color,
        total_general: acc.total_general + t.totales.general
    }), {
        copia_bn: 0,
        copia_color: 0,
        print_bn: 0,
        print_color: 0,
        total_impresiones: 0,
        total_copias: 0,
        total_general: 0
    });

    const sortedTransacciones = ordenarTransacciones(transacciones, sortConfig);

    // Celdas numéricas: a la derecha y con cifras del mismo ancho
    const celdaNumero = 'text-right tabular-nums';
    const celdaPie = 'h-11 px-4 text-right tabular-nums';

    return (
        <section className="pf-tarjeta overflow-hidden">
            <div className="flex items-start justify-between gap-4 border-b border-zinc-200 px-5 py-4">
                <div className="min-w-0">
                    <h3 className="text-sm font-semibold text-zinc-900">{maquina.area}</h3>
                    <p className="mt-0.5 text-xs text-zinc-500">
                        {maquina.modelo} &nbsp;·&nbsp; Serie: <span className="font-mono text-zinc-700">{maquina.serie}</span> &nbsp;·&nbsp; IP: <span className="font-mono text-zinc-700">{maquina.ip}</span>
                    </p>
                    <p className="mt-0.5 text-xs text-zinc-500 tabular-nums">
                        Tomado el: {formatFechaHora(fechaToma)}
                    </p>
                </div>
                <div className="shrink-0 text-right">
                    <div className="text-xs text-zinc-500">Registros</div>
                    <div className="text-lg font-semibold text-zinc-900 tabular-nums">{transacciones.length}</div>
                </div>
            </div>

            <div className="overflow-x-auto">
                <table className="pf-tabla">
                    <thead>
                        <tr>
                            <EncabezadoOrdenable clave="usuario.id" etiqueta="Cuenta ID" alineacion="left" orden={sortConfig} onSort={onSort} />
                            <EncabezadoOrdenable clave="usuario.nombre" etiqueta="Nombre" alineacion="left" orden={sortConfig} onSort={onSort} />
                            <EncabezadoOrdenable clave="totales.general" etiqueta="Total" alineacion="right" orden={sortConfig} onSort={onSort} />
                            <EncabezadoOrdenable clave="total.impresiones" etiqueta="Imprimir" alineacion="right" orden={sortConfig} onSort={onSort} />
                            <EncabezadoOrdenable clave="total.copias" etiqueta="Copia" alineacion="right" orden={sortConfig} onSort={onSort} />
                            <EncabezadoOrdenable clave="contadores.copia_bn" etiqueta="Copia B/N" alineacion="right" orden={sortConfig} onSort={onSort} />
                            <EncabezadoOrdenable clave="contadores.copia_color" etiqueta="Copia color" alineacion="right" orden={sortConfig} onSort={onSort} />
                            <EncabezadoOrdenable clave="contadores.print_bn" etiqueta="Imprimir B/N" alineacion="right" orden={sortConfig} onSort={onSort} />
                            <EncabezadoOrdenable clave="contadores.print_color" etiqueta="Imprimir color" alineacion="right" orden={sortConfig} onSort={onSort} />
                        </tr>
                    </thead>
                    <tbody>
                        {sortedTransacciones.map((transaccion) => {
                            const totalCopias = transaccion.contadores.copia_bn + transaccion.contadores.copia_color;
                            const totalImpresiones = transaccion.contadores.print_bn + transaccion.contadores.print_color;

                            return (
                                <tr key={transaccion.id}>
                                    <td className="font-mono text-[13px] text-zinc-600">{transaccion.usuario.id}</td>
                                    <td className="!text-zinc-900">{transaccion.usuario.nombre}</td>
                                    <td className={`${celdaNumero} font-medium !text-zinc-900`}>
                                        {formatNumber(transaccion.totales.general)}
                                    </td>
                                    <td className={celdaNumero}>{formatNumber(totalImpresiones)}</td>
                                    <td className={celdaNumero}>{formatNumber(totalCopias)}</td>
                                    <td className={celdaNumero}>{formatNumber(transaccion.contadores.copia_bn)}</td>
                                    <td className={celdaNumero}>{formatNumber(transaccion.contadores.copia_color)}</td>
                                    <td className={celdaNumero}>{formatNumber(transaccion.contadores.print_bn)}</td>
                                    <td className={celdaNumero}>{formatNumber(transaccion.contadores.print_color)}</td>
                                </tr>
                            );
                        })}
                    </tbody>
                    <tfoot className="border-t border-zinc-200 bg-zinc-50 font-medium text-zinc-900">
                        <tr>
                            <td colSpan={2} className="h-11 px-4 text-right text-zinc-600">
                                Subtotal
                            </td>
                            <td className={celdaPie}>{formatNumber(totalesMaquina.total_general)}</td>
                            <td className={celdaPie}>{formatNumber(totalesMaquina.total_impresiones)}</td>
                            <td className={celdaPie}>{formatNumber(totalesMaquina.total_copias)}</td>
                            <td className={celdaPie}>{formatNumber(totalesMaquina.copia_bn)}</td>
                            <td className={celdaPie}>{formatNumber(totalesMaquina.copia_color)}</td>
                            <td className={celdaPie}>{formatNumber(totalesMaquina.print_bn)}</td>
                            <td className={celdaPie}>{formatNumber(totalesMaquina.print_color)}</td>
                        </tr>
                    </tfoot>
                </table>
            </div>
        </section>
    );
};

export const TablaDetalleUsuario: React.FC<TablaDetalleUsuarioProps> = ({
    data,
    consolidado
}) => {
    const [globalSortConfig, setGlobalSortConfig] = useState<{
        key: string;
        direction: 'asc' | 'desc';
    }>({ key: 'usuario.id', direction: 'asc' });

    const transaccionesPorMaquina = useMemo(() => {
        return data.reduce((acc, transaccion) => {
            const key = transaccion.maquina.ip;
            if (!acc[key]) {
                acc[key] = {
                    maquina: transaccion.maquina,
                    transacciones: []
                };
            }
            acc[key].transacciones.push(transaccion);
            return acc;
        }, {} as Record<string, { maquina: DetalleTransaccion['maquina']; transacciones: DetalleTransaccion[] }>);
    }, [data]);

    const handleSort = (key: string) => {
        let direction: 'asc' | 'desc' = 'asc';
        if (globalSortConfig.key === key && globalSortConfig.direction === 'asc') {
            direction = 'desc';
        }
        setGlobalSortConfig({ key, direction });
    };

    return (
        <div className="space-y-4" style={{ overflowAnchor: 'none' }}>
            {Object.entries(transaccionesPorMaquina).map(([ip, { maquina, transacciones }]) => {
                const maquinaConsolidada = consolidado?.find(m => m.info.ip === ip);
                const fechaCorteData = maquinaConsolidada?.info.fecha_corte_actual ?? maquinaConsolidada?.info.fecha_corte;
                const fechaToma = fechaCorteData ?? transacciones[0]?.transaccion.fecha;

                return (
                    <MaquinaTabla 
                        key={ip}
                        ip={ip}
                        maquina={maquina}
                        transacciones={transacciones}
                        fechaToma={fechaToma}
                        sortConfig={globalSortConfig}
                        onSort={handleSort}
                    />
                );
            })}
        </div>
    );
};