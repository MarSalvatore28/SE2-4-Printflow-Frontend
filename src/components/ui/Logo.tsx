// Marca de PrintFlow: dos hojas superpuestas sobre el granate de DOX
export const LogoMarca = ({ className = 'h-8 w-8' }: Readonly<{ className?: string }>) => (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
        <rect width="32" height="32" rx="8" fill="#8C0813" />
        <rect x="11" y="7" width="13" height="16" rx="2" fill="#ffffff" fillOpacity="0.45" />
        <rect x="8" y="10" width="13" height="16" rx="2" fill="#ffffff" />
        <rect x="11" y="15" width="7" height="1.6" rx="0.8" fill="#8C0813" />
        <rect x="11" y="18.5" width="5" height="1.6" rx="0.8" fill="#8C0813" fillOpacity="0.55" />
    </svg>
);

export const Logo = ({ claro = false }: Readonly<{ claro?: boolean }>) => (
    <span className="flex items-center gap-2.5">
        <LogoMarca />
        <span className="flex flex-col leading-none">
            <span className={`text-[15px] font-semibold tracking-tight ${claro ? 'text-white' : 'text-zinc-900'}`}>PrintFlow</span>
            <span className={`mt-0.5 text-2xs font-medium ${claro ? 'text-white/60' : 'text-zinc-500'}`}>DOX S.A.</span>
        </span>
    </span>
);
