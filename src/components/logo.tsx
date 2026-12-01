/** Marca do RAP-LRE: um robozinho simples + nome. */
export function Logo({ claro = false, tamanho = "md" }: { claro?: boolean; tamanho?: "md" | "lg" }) {
  const lado = tamanho === "lg" ? 40 : 28;
  return (
    <span className="flex items-center gap-2">
      <svg width={lado} height={lado} viewBox="0 0 40 40" aria-hidden="true">
        <rect width="40" height="40" rx="11" fill={claro ? "#ffffff" : "#4f46e5"} />
        <line x1="20" y1="7" x2="20" y2="11" stroke={claro ? "#4f46e5" : "#c7d2fe"} strokeWidth="2.5" strokeLinecap="round" />
        <circle cx="20" cy="6.5" r="2.5" fill={claro ? "#f59e0b" : "#fbbf24"} />
        <rect x="9" y="12" width="22" height="18" rx="6" fill={claro ? "#4f46e5" : "#ffffff"} />
        <circle cx="15.5" cy="20" r="2.6" fill={claro ? "#ffffff" : "#4f46e5"} />
        <circle cx="24.5" cy="20" r="2.6" fill={claro ? "#ffffff" : "#4f46e5"} />
        <path d="M16 25.5 q4 2.5 8 0" stroke={claro ? "#ffffff" : "#4f46e5"} strokeWidth="2" fill="none" strokeLinecap="round" />
        <rect x="13" y="31" width="14" height="3" rx="1.5" fill={claro ? "#ffffff" : "#c7d2fe"} />
      </svg>
      <span className={`font-extrabold tracking-tight ${tamanho === "lg" ? "text-2xl" : "text-base"} ${claro ? "text-white" : ""}`}>
        RAP-LRE
      </span>
    </span>
  );
}
