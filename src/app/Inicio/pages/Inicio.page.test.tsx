import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Lote } from '@app/Notificaciones/types/notificaciones';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const fetchLotes = vi.fn<() => Promise<Lote[]>>();
vi.mock('@services/Notificaciones/Lotes.service', () => ({ fetchLotes: () => fetchLotes() }));
vi.mock('@context/AuthContext', () => ({ useAuth: () => ({ user: { nombre: 'Ana', apellido: 'Paz', rol: { nombre: 'admin' } } }) }));
vi.mock('@context/NotificationContext', () => ({ useNotification: () => ({ unreadCount: 3, version: 0 }) }));

const { default: InicioPage } = await import('./Inicio.page');

const lote = (id: number, estado: Lote['estado'], fecha_aprobacion: string | null = null): Lote => ({
    id_lote: id, codigo_referencia: `L-${id}`, periodo: '2026-12', estado, motivo: null,
    fecha_carga: '2026-12-01T15:00:00Z', fecha_procesamiento: null, fecha_aprobacion, fecha_corte: null,
    total_registros_cargados: 1, reportes_staging: 1, reportes_con_error: 0, reportes_oficiales: 0,
    notificaciones_no_leidas: 0, usuario_aprobacion_id: null, usuario_aprobacion_nombre: null,
    clientes: [{ id_cliente: 1, nombre: 'Colegio Demo' }],
});

let contenedor: HTMLDivElement;
let raiz: Root;

beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-15T17:00:00Z'));
    contenedor = document.createElement('div');
    document.body.appendChild(contenedor);
    raiz = createRoot(contenedor);
});

afterEach(() => {
    act(() => raiz.unmount());
    contenedor.remove();
    vi.useRealTimers();
    fetchLotes.mockReset();
});

const montar = async () => {
    await act(async () => {
        raiz.render(<MemoryRouter><InicioPage /></MemoryRouter>);
    });
};
const valorDe = (id: string) => contenedor.querySelector(`[data-testid="${id}"] p.text-2xl`)?.textContent;

describe('Inicio', () => {
    it('cuenta los lotes por estado y solo los aprobados en el mes en curso', async () => {
        fetchLotes.mockResolvedValue([
            lote(1, 'PENDIENTE'), lote(2, 'PENDIENTE'), lote(3, 'ERROR'),
            lote(4, 'PROCESADO', '2026-12-02T15:00:00Z'),
            lote(5, 'PROCESADO', '2026-11-30T15:00:00Z'),
            // 1 de diciembre a las 02:00 UTC es todavía 30 de noviembre en Ecuador
            lote(6, 'PROCESADO', '2026-12-01T02:00:00Z'),
            lote(7, 'DESCARTADO'),
        ]);
        await montar();
        expect(valorDe('indicador-pendientes')).toBe('2');
        expect(valorDe('indicador-errores')).toBe('1');
        expect(valorDe('indicador-procesados')).toBe('1');
        expect(valorDe('indicador-avisos')).toBe('3');
        expect(contenedor.querySelectorAll('[data-testid="tabla-ultimos-lotes"] tbody tr')).toHaveLength(6);
    });

    it('si la API falla lo dice y no muestra ceros que parezcan reales', async () => {
        vi.spyOn(console, 'error').mockImplementation(() => undefined);
        fetchLotes.mockRejectedValue(new Error('Error al cargar los lotes (500)'));
        await montar();
        expect(contenedor.querySelector('[role="alert"]')?.textContent).toContain('Error al cargar los lotes');
        expect(valorDe('indicador-pendientes')).toBe('—');
        expect(valorDe('indicador-errores')).toBe('—');
    });
});
