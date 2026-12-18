// «María José Pérez» → «MP»; si no hay nombre, un signo neutro
export const iniciales = (nombre?: string | null, apellido?: string | null) => {
    const a = (nombre ?? '').trim().charAt(0);
    const b = (apellido ?? '').trim().charAt(0);
    return `${a}${b}`.toUpperCase() || '·';
};
