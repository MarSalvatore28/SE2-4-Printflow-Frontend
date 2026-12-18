import { Eye } from 'lucide-react';
import { usePermisos } from '@hooks/usePermisos';

interface AvisoSoloLecturaProps {
    // Qué no se puede hacer, p. ej. «crear, editar o desactivar clientes»
    acciones?: string;
    // Rol que sí puede hacerlo
    rolNecesario?: string;
}

// Aviso de que la pantalla está en modo consulta para el rol de la sesión
export const AvisoSoloLectura = ({
    acciones = 'crear, editar o desactivar registros',
    rolNecesario = 'Administrador'
}: AvisoSoloLecturaProps) => {
    const { etiquetaRol } = usePermisos();
    return (
        <div role="note" className="mb-5 flex items-start gap-2.5 rounded-md border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-[13px] text-zinc-600">
            <Eye aria-hidden="true" className="w-4 h-4 mt-0.5 text-zinc-400 flex-shrink-0" />
            <span>
                <span className="font-medium text-zinc-900">Modo consulta.</span> Tu rol ({etiquetaRol}) puede ver esta información,
                pero para {acciones} se necesita el rol {rolNecesario}.
            </span>
        </div>
    );
};

export default AvisoSoloLectura;
