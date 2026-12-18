import React from 'react';
import { Boton } from '@components/ui/Boton';

interface ClientesFormActionProps {
    onSave: () => void;
    onCancel: () => void;
    isSubmitting?: boolean;
    isEditing?: boolean;
    saveLabel?: string;
}

export const ClientesFormAction: React.FC<ClientesFormActionProps> = ({
    onSave,
    onCancel,
    isSubmitting = false,
    isEditing = false,
    saveLabel
}) => {
    const textoGuardar = saveLabel || (isEditing ? 'Actualizar cliente' : 'Guardar cliente');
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

export default ClientesFormAction;
