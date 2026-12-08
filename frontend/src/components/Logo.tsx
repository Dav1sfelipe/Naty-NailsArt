export function Lotus({ size = 40 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M32 12c5 6 7 12 0 23-7-11-5-17 0-23z" />
      <path d="M32 35c-3-9-11-12-18-10 1 10 9 16 18 10z" />
      <path d="M32 35c3-9 11-12 18-10-1 10-9 16-18 10z" />
      <path d="M19 45c8 6 18 6 26 0" />
    </svg>
  );
}

export function Logo() {
  return (
    <span className="logo">
      <Lotus />
      <span className="logo-texto">
        <span className="logo-nome">NATYELLE</span>
        <span className="logo-sub">NAIL DESIGNER</span>
      </span>
    </span>
  );
}
