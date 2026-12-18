import React from 'react';
import { Boton } from '@components/ui/Boton';

interface AsignacionMaquinaFormActionProps {
    onSave: () => void;
    onCancel: () => void;
    isSubmitting?: boolean;
    isEditing?: boolean;
    isDisabled?: boolean;
    submitLabel?: string;
    loadingLabel?: string;
}

export const AsignacionMaquinaFormAction: React.FC<AsignacionMaquinaFormActionProps> = ({
    onSave,
    onCancel,
    isSubmitting = false,
    isEditing = false,
    isDisabled = false,
    submitLabel,
    loadingLabel
}) => {
    const buttonText = submitLabel || (isEditing ? 'Actualizar' : 'Asignar');
    const loadingText = loadingLabel || (isEditing ? 'Actualizando…' : 'Asignando…');

    return (
        <div className="mt-6 -mx-5 -mb-5 flex flex-col-reverse gap-2 border-t border-zinc-200 bg-zinc-50/60 px-5 py-4 rounded-b-lg sm:flex-row sm:justify-end">
            <Boton onClick={onCancel} disabled={isSubmitting}>
                Cancelar
            </Boton>
            <Boton variante="primario" onClick={onSave} disabled={isDisabled} cargando={isSubmitting}>
                {isSubmitting ? loadingText : buttonText}
            </Boton>
        </div>
    );
};

export default AsignacionMaquinaFormAction;
