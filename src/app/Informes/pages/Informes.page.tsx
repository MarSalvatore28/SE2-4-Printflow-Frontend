import { FiltrosBusqueda } from '@app/Informes/components/FiltrosBusqueda';
import { useInformes } from '@hooks/useInformes';
import { TablaDetalleConsolidado } from '@app/Clientes/components/TablaDetalleConsolidado';
import { TablaDetalleUsuario } from '@app/Informes/components/TablaDetalleUsuario';
import { AlertaHistorialCliente } from '@app/Informes/components/Alertahistorialcliente';
import { ResumenConsolidadoCard } from '@app/Informes/components/ResumenConsolidadoCard';
import { FacturacionPeriodoCard } from '@app/Informes/components/FacturacionPeriodoCard';
import { exportToExcel, exportToPDF } from '@utils/exportUtils';
import { AlertCircle, ArrowRight, CalendarDays, FileSpreadsheet, FileText, Loader2 } from 'lucide-react';
import { Boton } from '@components/ui/Boton';
import { EncabezadoPagina } from '@components/ui/EncabezadoPagina';
import { EstadoVacio } from '@components/ui/EstadoVacio';

const InformesPage = () => {
    const {
        clientes,
        maquinas,
        selectedCliente,
        setSelectedCliente,
        selectedMaquina,
        setSelectedMaquina,
        selectedArea,
        setSelectedArea,
        selectedMes,
        setSelectedMes,
        selectedAño,
        setSelectedAño,
        reportes,
        resumen,
        loading,
        error,
        vistaActual,
        meses,
        años,
        handleLimpiarFiltros,
        filtrosCompletos,
        transacciones,
        generadoEn,
    } = useInformes();

    const clienteActual = clientes.find(c => c.id_cliente === selectedCliente);

    // --- Cálculo de fechas del periodo ---
    // Fecha de inicio del periodo: la fecha más grande entre los contadores del periodo ANTERIOR
    // (fecha_corte_anterior en la data del consolidado)
    const fechaInicioRaw = reportes.length > 0
        ? reportes.reduce((maxFecha, m) => {
            const f = m.info.fecha_corte_anterior;
            if (!f) return maxFecha;
            return (!maxFecha || f > maxFecha) ? f : maxFecha;
        }, null as string | null)
        : null;

    // Fecha de fin del periodo: la fecha más grande entre los conteos del periodo ACTUAL
    // (fecha_corte_actual en la data del consolidado)
    const fechaFinRaw = reportes.length > 0
        ? reportes.reduce((maxFecha, m) => {
            const f = m.info.fecha_corte_actual;
            if (!f) return maxFecha;
            return (!maxFecha || f > maxFecha) ? f : maxFecha;
        }, null as string | null)
        : null;

    const formatFechaCabecera = (fechaStr: string | null): string => {
        if (!fechaStr) return 'N/A';
        const parte = fechaStr.substring(0, 10);
        const [anio, mes, dia] = parte.split('-');
        if (!anio || !mes || !dia) return parte;
        return `${anio}/${mes}/${dia}`;
    };

    const exportParams = {
        fechaInicio: formatFechaCabecera(fechaInicioRaw),
        fechaFin: formatFechaCabecera(fechaFinRaw)
    };

    const periodoLabel = `${meses.find(m => m.value === selectedMes)?.label ?? selectedMes} ${selectedAño}`;
    const hayConsolidado = vistaActual === 'consolidado' && !loading && resumen && reportes.length > 0;

    return (
        <div>
            <EncabezadoPagina
                titulo="Informes"
                descripcion="El consolidado mensual de contadores de un cliente, con su facturación y el detalle por usuario."
                acciones={hayConsolidado ? (
                    <>
                        <Boton
                            variante="secundario"
                            icono={<FileSpreadsheet aria-hidden="true" className="h-4 w-4 text-zinc-500" />}
                            onClick={() => exportToExcel(reportes, clienteActual, `${selectedAño}-${selectedMes}`, { resumen, transacciones, fechaInicio: exportParams.fechaInicio, fechaFin: exportParams.fechaFin, generadoEn })}
                            title="Exportar en Excel"
                        >
                            Exportar en XLSX
                        </Boton>
                        <Boton
                            variante="secundario"
                            icono={<FileText aria-hidden="true" className="h-4 w-4 text-zinc-500" />}
                            onClick={() => exportToPDF(reportes, clienteActual, `${selectedAño}-${selectedMes}`, { resumen, transacciones, fechaInicio: exportParams.fechaInicio, fechaFin: exportParams.fechaFin })}
                            title="Exportar en PDF"
                        >
                            Exportar en PDF
                        </Boton>
                    </>
                ) : undefined}
            />

            <FiltrosBusqueda
                clientes={clientes}
                selectedCliente={selectedCliente}
                onClienteChange={setSelectedCliente}
                meses={meses}
                selectedMes={selectedMes}
                onMesChange={setSelectedMes}
                años={años}
                selectedAño={selectedAño}
                onAñoChange={setSelectedAño}
                maquinas={maquinas}
                selectedMaquina={selectedMaquina}
                onMaquinaChange={setSelectedMaquina}
                selectedArea={selectedArea}
                onAreaChange={setSelectedArea}
                onLimpiarFiltros={handleLimpiarFiltros}
                autoLoad
            />

            {selectedCliente && (
                <AlertaHistorialCliente
                    clienteId={selectedCliente}
                    periodo={selectedMes && selectedAño ? `${selectedAño}-${selectedMes}` : null}
                />
            )}

            {loading && (
                <div role="status" className="pf-tarjeta mb-6 flex items-center justify-center gap-2 py-16 text-sm text-zinc-500">
                    <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
                    Cargando consolidado…
                </div>
            )}

            {error && (
                <div role="alert" className="mb-6 flex items-center gap-2 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
                    <AlertCircle aria-hidden="true" className="h-4 w-4 flex-shrink-0" />
                    {error}
                </div>
            )}

            {vistaActual === 'consolidado' && !loading && resumen && reportes.length === 0 && (
                <div className="pf-tarjeta">
                    <EstadoVacio
                        icono={CalendarDays}
                        titulo={`No hay lecturas aprobadas para este cliente en ${meses.find(m => m.value === selectedMes)?.label} de ${selectedAño}.`}
                        descripcion="Prueba con otro período o revisa que los lotes del mes estén aprobados."
                    />
                </div>
            )}

            {hayConsolidado && (
                <>
                    {/* Fechas del período: de la lectura anterior a la actual */}
                    <div className="pf-tarjeta mb-6 flex flex-wrap items-center gap-x-6 gap-y-3 px-5 py-4">
                        <CalendarDays aria-hidden="true" className="h-4 w-4 text-zinc-400" />
                        <div>
                            <p className="text-xs text-zinc-500">Inicio del período</p>
                            <p className="text-sm font-medium text-zinc-900 tabular-nums">{formatFechaCabecera(fechaInicioRaw)}</p>
                        </div>
                        <ArrowRight aria-hidden="true" className="h-4 w-4 text-zinc-300" />
                        <div>
                            <p className="text-xs text-zinc-500">Fin del período</p>
                            <p className="text-sm font-medium text-zinc-900 tabular-nums">{formatFechaCabecera(fechaFinRaw)}</p>
                        </div>
                    </div>

                    {generadoEn && (
                        <ResumenConsolidadoCard
                            periodoLabel={periodoLabel}
                            resumen={resumen}
                            generadoEn={generadoEn}
                        />
                    )}

                    <FacturacionPeriodoCard
                        facturacion={resumen.facturacion}
                        montoTotalGeneral={resumen.monto_total_general}
                    />

                    <h2 className="mb-3 text-sm font-semibold text-zinc-900">Resumen del consolidado</h2>
                    <TablaDetalleConsolidado data={reportes} />

                    <h2 className="mt-8 mb-3 text-sm font-semibold text-zinc-900">Detalles por dispositivo y usuario</h2>
                    {transacciones.length > 0 && (
                        <TablaDetalleUsuario
                            data={transacciones}
                            consolidado={reportes}
                        />
                    )}
                </>
            )}

            {!filtrosCompletos && (
                <div className="rounded-lg border border-dashed border-zinc-300">
                    <EstadoVacio
                        icono={FileText}
                        titulo="Selecciona filtros para ver el consolidado"
                        descripcion="Elige un cliente, un mes y un año. El consolidado se genera solo, sin presionar ningún botón."
                    />
                </div>
            )}
        </div>
    );
};

export default InformesPage;
