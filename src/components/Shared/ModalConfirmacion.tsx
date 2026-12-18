import { AlertCircle, CheckCircle, Info, Trash2 } from 'lucide-react';
import { useState, useEffect, useRef } from 'react';
import { useDialogoAccesible } from '@hooks/useDialogoAccesible';
import MarcoDialogo from './MarcoDialogo';

interface ModalConfirmacionProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (inputValue?: string) => void;
  title: string;
  message: string | React.ReactNode;
  type?: 'delete' | 'activate' | 'warning' | 'info';
  confirmText?: string;
  cancelText?: string;
  showInput?: boolean;
  inputPlaceholder?: string;
  showCancel?: boolean;
}

export default function ModalConfirmacion({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  type = 'warning',
  confirmText = 'Confirmar',
  cancelText = 'Cancelar',
  showInput = false,
  inputPlaceholder = '',
  showCancel = true,
}: Readonly<ModalConfirmacionProps>) {
  const [inputValue, setInputValue] = useState('');

  // Al cerrar (cancelar, Escape, fondo o X) se borra lo escrito: el próximo modal empieza vacío
  const [abiertoAntes, setAbiertoAntes] = useState(isOpen);
  if (isOpen !== abiertoAntes) {
    setAbiertoAntes(isOpen);
    if (!isOpen) setInputValue('');
  }

  // Sigue montado 200 ms después de cerrar, para la animación de salida
  const [isRendered, setIsRendered] = useState(isOpen);
  if (isOpen && !isRendered) setIsRendered(true);
  const dialogoRef = useRef<HTMLDivElement>(null);
  // Con campo de texto, el foco empieza en él (en vez de autoFocus)
  const campoRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (isOpen) return;
    const timer = setTimeout(() => setIsRendered(false), 200);
    return () => clearTimeout(timer);
  }, [isOpen]);

  useDialogoAccesible(isOpen && isRendered, onClose, dialogoRef, campoRef);

  if (!isRendered) return null;

  const getTypeStyles = () => {
    switch (type) {
      case 'delete':
        return { icon: <Trash2 className="w-5 h-5" />, iconoClase: 'bg-red-50 text-red-600 ring-1 ring-red-100', boton: 'pf-boton-peligro' };
      case 'activate':
        return { icon: <CheckCircle className="w-5 h-5" />, iconoClase: 'bg-emerald-50 text-emerald-600 ring-1 ring-emerald-100', boton: 'pf-boton-primario' };
      case 'info':
        return { icon: <Info className="w-5 h-5" />, iconoClase: 'bg-sky-50 text-sky-600 ring-1 ring-sky-100', boton: 'pf-boton-primario' };
      default:
        return { icon: <AlertCircle className="w-5 h-5" />, iconoClase: 'bg-amber-50 text-amber-600 ring-1 ring-amber-100', boton: 'pf-boton-primario' };
    }
  };

  const styles = getTypeStyles();

  const handleConfirm = () => {
    onConfirm(inputValue);
    setInputValue('');
    onClose();
  };

  return (
    <MarcoDialogo
      isOpen={isOpen}
      onClose={onClose}
      dialogoRef={dialogoRef}
      icono={styles.icon}
      iconoClase={styles.iconoClase}
      titulo={title}
      mensaje={message}
    >
      {showInput && (
        <div className="mb-5">
          <textarea
            ref={campoRef}
            aria-label={inputPlaceholder || title}
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            placeholder={inputPlaceholder}
            className="pf-input resize-none"
            rows={3}
          />
        </div>
      )}

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        {showCancel && (
          <button
            onClick={onClose}
            type="button"
            className="pf-boton-secundario"
          >
            {cancelText}
          </button>
        )}
        <button
          onClick={handleConfirm}
          type="button"
          className={styles.boton}
        >
          {confirmText}
        </button>
      </div>
    </MarcoDialogo>
  );
}
