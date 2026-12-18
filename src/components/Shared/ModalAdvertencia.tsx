import { AlertTriangle } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useDialogoAccesible } from '@hooks/useDialogoAccesible';
import MarcoDialogo from './MarcoDialogo';

interface ModalAdvertenciaProps {
    isOpen: boolean;
    onClose: () => void;
    title?: string;
    message: string;
    buttonText?: string;
}

export default function ModalAdvertencia({
    isOpen,
    onClose,
    title = 'Datos incompletos',
    message,
    buttonText = 'Entendido'
}: Readonly<ModalAdvertenciaProps>) {
    // Sigue montado 200 ms después de cerrar, para la animación de salida
    const [isRendered, setIsRendered] = useState(isOpen);
    if (isOpen && !isRendered) setIsRendered(true);
    const dialogoRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (isOpen) return;
        const timer = setTimeout(() => setIsRendered(false), 200);
        return () => clearTimeout(timer);
    }, [isOpen]);

    useDialogoAccesible(isOpen && isRendered, onClose, dialogoRef);

    if (!isRendered) return null;

    return (
        <MarcoDialogo
            isOpen={isOpen}
            onClose={onClose}
            dialogoRef={dialogoRef}
            icono={<AlertTriangle className="w-5 h-5" />}
            iconoClase="bg-amber-50 text-amber-600 ring-1 ring-amber-100"
            titulo={title}
            mensaje={message}
        >
            <div className="flex justify-end">
                <button
                    onClick={onClose}
                    type="button"
                    className="pf-boton-primario"
                >
                    {buttonText}
                </button>
            </div>
        </MarcoDialogo>
    );
}
