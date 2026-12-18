import React from 'react';
import { Boton } from '@components/ui/Boton';

interface AreasFormActionProps {
    onSave: () => void;
    onCancel: () => void;
    isSubmitting?: boolean;
    isEditing?: boolean;
}

// Pie del formulario: Cancelar a la izquierda, Guardar (la acción principal) a la derecha
export const AreasFormAction: React.FC<AreasFormActionProps> = ({
    onSave,
    onCancel,
    isSubmitting = false,
    isEditing = false
}) => {
    const textoGuardar = isEditing ? 'Actualizar área' : 'Guardar área';
    return (
        <div className="mt-6 -mx-5 -mb-5 flex flex-col-reverse gap-2 border-t border-zinc-200 bg-zinc-50/60 px-5 py-4 rounded-b-lg sm:flex-row sm:justify-end">
            <Boton onClick={onCancel} disabled={isSubmitting}>
                Cancelar
            </Boton>
            <Boton variante="primario" onClick={onSave} cargando={isSubmitting}>
                {isSubmitting ? 'Guardando…' : textoGuardar}
            </Boton>
        </div>
    );
};

export default AreasFormAction;
