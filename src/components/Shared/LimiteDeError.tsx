import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
    children: ReactNode;
}

interface Estado {
    error: Error | null;
}

/**
 * Atrapa un error al dibujar una pantalla (por ejemplo, un dato que el backend no mandó como se
 * esperaba) y muestra un aviso con salida, en vez de dejar la página en blanco sin forma de volver.
 * Layout lo pone alrededor de cada pantalla con la ruta como `key`: al cambiar de pantalla se
 * vuelve a intentar desde cero.
 */
export class LimiteDeError extends Component<Props, Estado> {
    state: Estado = { error: null };

    static getDerivedStateFromError(error: Error): Estado {
        return { error };
    }

    componentDidCatch(error: Error, info: ErrorInfo) {
        console.error('Error al mostrar la pantalla:', error, info.componentStack);
    }

    private readonly reintentar = () => this.setState({ error: null });

    render() {
        if (!this.state.error) return this.props.children;
        return (
            <div role="alert" className="max-w-xl mx-auto mt-12 rounded-lg border border-red-200 bg-red-50 p-6 text-center">
                <h2 className="text-lg font-semibold text-red-800 mb-2">No se pudo mostrar esta pantalla</h2>
                <p className="text-sm text-red-700 mb-6">
                    Ocurrió un error inesperado. Puedes intentarlo de nuevo o volver al inicio; si se repite,
                    avisa al administrador con lo que estabas haciendo.
                </p>
                <div className="flex justify-center gap-3">
                    <button
                        type="button"
                        onClick={this.reintentar}
                        className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary-hover"
                    >
                        Reintentar
                    </button>
                    <a
                        href="/"
                        className="rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                    >
                        Volver al inicio
                    </a>
                </div>
            </div>
        );
    }
}

export default LimiteDeError;
