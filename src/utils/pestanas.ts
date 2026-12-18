// Pestañas de las pantallas de catálogos («Listado / Nuevo / …»): subrayado granate en la activa.
// La barra que las contiene usa CLASE_BARRA_PESTANAS.
export const CLASE_BARRA_PESTANAS = 'flex gap-6 overflow-x-auto border-b border-zinc-200 mb-6 -mt-1';

export const clasePestana = (activa: boolean): string =>
    `relative -mb-px inline-flex items-center gap-2 h-10 whitespace-nowrap border-b-2 text-sm transition-colors ${activa
        ? 'border-granate-700 text-zinc-900 font-medium'
        : 'border-transparent text-zinc-500 hover:text-zinc-800 hover:border-zinc-300'}`;
