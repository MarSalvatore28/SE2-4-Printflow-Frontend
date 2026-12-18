/** @type {import('tailwindcss').Config} */
// Paleta de PrintFlow: neutros (zinc) para casi todo y el granate de DOX como único acento.
// Los nombres viejos (primary, secondary, edit, accent…) se conservan para no romper
// pantallas, pero ahora apuntan a valores sobrios.
export default {
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx}",
    ],
    theme: {
        extend: {
            fontFamily: {
                sans: ['"Inter Variable"', 'Inter', 'system-ui', '-apple-system', '"Segoe UI"', 'Roboto', 'sans-serif'],
            },
            fontSize: {
                '2xs': ['0.6875rem', { lineHeight: '1rem' }],
            },
            colors: {
                granate: {
                    50: '#fdf3f4',
                    100: '#fbe5e7',
                    200: '#f6ccd0',
                    300: '#eea3aa',
                    400: '#e06b77',
                    500: '#c93a49',
                    600: '#a8192a',
                    700: '#8C0813',
                    800: '#740a14',
                    900: '#5f0c15',
                    950: '#350307',
                },
                primary: '#8C0813',
                'primary-hover': '#740a14',
                // Antes un granate casi negro; ahora el texto fuerte de la interfaz
                secondary: '#27272a',
                text: '#18181b',
                background: '#fafafa',
                // Antes un rosado saturado; ahora el fondo suave del acento
                accent: '#fbe5e7',
                'accent-hover': '#f6ccd0',
                // Acción secundaria: neutro oscuro en vez de azul
                edit: '#3f3f46',
                'edit-hover': '#27272a',
                complement: '#15803d',
                'complement-hover': '#166534',
            },
            boxShadow: {
                tarjeta: '0 1px 2px 0 rgb(24 24 27 / 0.04), 0 1px 3px 0 rgb(24 24 27 / 0.04)',
                flotante: '0 10px 30px -8px rgb(24 24 27 / 0.18), 0 2px 6px -2px rgb(24 24 27 / 0.08)',
            },
        },
    },
    plugins: [],
}
