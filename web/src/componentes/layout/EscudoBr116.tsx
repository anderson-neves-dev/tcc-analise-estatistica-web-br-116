// Escudo das rodovias federais brasileiras, com o número da BR-116.
export function EscudoBr116({ className = "h-9 w-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 46" className={className} role="img" aria-label="Escudo da BR-116">
      <path d="M3 3h34v22c0 10-8 16-17 19C11 41 3 35 3 25z" fill="#fff" stroke="#15191b" strokeWidth="3" />
      <text x="20" y="18" fontWeight="800" fontSize="11" textAnchor="middle" fill="#15191b" fontFamily="inherit">
        BR
      </text>
      <text x="20" y="33" fontWeight="800" fontSize="12.5" textAnchor="middle" fill="#15191b" fontFamily="inherit">
        116
      </text>
    </svg>
  );
}
