import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LimiteDeError } from '@components/Shared/LimiteDeError';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let contenedor: HTMLDivElement;
let raiz: Root;
let falla = true;

// Una pantalla que se rompe al dibujarse (como un dato null inesperado del backend)
const PantallaRota = () => {
    if (falla) throw new Error('cambio.maquina_entrante es null');
    return <p>Pantalla bien</p>;
};

beforeEach(() => {
    falla = true;
    contenedor = document.createElement('div');
    document.body.appendChild(contenedor);
    raiz = createRoot(contenedor);
    // React y el límite registran el error en la consola: aquí es lo esperado
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
});

afterEach(() => {
    act(() => raiz.unmount());
    contenedor.remove();
    vi.restoreAllMocks();
});

describe('LimiteDeError', () => {
    it('una pantalla que falla muestra un aviso con salida en vez de dejar la página en blanco', () => {
        act(() => raiz.render(<LimiteDeError><PantallaRota /></LimiteDeError>));
        const aviso = contenedor.querySelector('[role="alert"]');
        expect(aviso?.textContent).toContain('No se pudo mostrar esta pantalla');
        expect(contenedor.querySelector('a[href="/"]')?.textContent).toBe('Volver al inicio');
    });

    it('«Reintentar» vuelve a dibujar la pantalla', () => {
        act(() => raiz.render(<LimiteDeError><PantallaRota /></LimiteDeError>));
        falla = false;
        const boton = [...contenedor.querySelectorAll('button')].find((b) => b.textContent === 'Reintentar');
        act(() => boton?.click());
        expect(contenedor.textContent).toBe('Pantalla bien');
        expect(contenedor.querySelector('[role="alert"]')).toBeNull();
    });

    it('sin error, muestra la pantalla tal cual', () => {
        falla = false;
        act(() => raiz.render(<LimiteDeError><PantallaRota /></LimiteDeError>));
        expect(contenedor.textContent).toBe('Pantalla bien');
    });
});
