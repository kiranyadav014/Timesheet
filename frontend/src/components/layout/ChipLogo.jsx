/** Stylised IC package mark used as the product logo. */
export function ChipLogo({ size = 32 }) {
  const pins = [8, 14, 20, 26];
  return (
    <svg width={size} height={size} viewBox="0 0 34 34" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="chipGrad" x1="0" y1="0" x2="34" y2="34">
          <stop offset="0" stopColor="#2563EB" />
          <stop offset="1" stopColor="#06B6D4" />
        </linearGradient>
      </defs>
      {pins.map((p) => (
        <g key={p} stroke="#94A3B8" strokeWidth="1.6" strokeLinecap="round">
          <line x1={p} y1="1.5" x2={p} y2="5" />
          <line x1={p} y1="29" x2={p} y2="32.5" />
          <line x1="1.5" y1={p} x2="5" y2={p} />
          <line x1="29" y1={p} x2="32.5" y2={p} />
        </g>
      ))}
      <rect x="5" y="5" width="24" height="24" rx="5" fill="url(#chipGrad)" />
      <rect x="11" y="11" width="12" height="12" rx="2" fill="none" stroke="white" strokeWidth="1.6" />
      <path d="M14 17h6M17 14v6" stroke="white" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

/** Decorative wafer illustration for the sign-in screen. */
export function WaferArt() {
  const dies = [];
  const r = 170;
  const step = 26;
  for (let x = -r; x < r; x += step) {
    for (let y = -r; y < r; y += step) {
      const cx = x + step / 2;
      const cy = y + step / 2;
      if (cx * cx + cy * cy < (r - 14) * (r - 14)) dies.push([x, y]);
    }
  }
  const tone = (x, y) => {
    const s = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
    const h = s - Math.floor(s); // deterministic pseudo-random in [0, 1)
    if (h > 0.94) return "#F59E0B";
    if (h > 0.62) return "#BAE6FD";
    return "#DBEAFE";
  };
  return (
    <svg viewBox="-200 -200 400 400" className="w-full h-full" aria-hidden="true">
      <defs>
        <radialGradient id="waferGlow" cx="0" cy="0" r="200" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset="1" stopColor="#E0ECFF" />
        </radialGradient>
      </defs>
      <circle r="178" fill="url(#waferGlow)" stroke="#93C5FD" strokeWidth="2" />
      <path d="M-30 176 L30 176" stroke="#F5F7FB" strokeWidth="8" />
      {dies.map(([x, y]) => (
        <rect key={`${x}-${y}`} x={x + 2} y={y + 2} width={step - 4} height={step - 4} rx="3" fill={tone(x, y)} stroke="#93C5FD" strokeWidth="0.6" />
      ))}
      <circle r="178" fill="none" stroke="#2563EB" strokeOpacity="0.25" strokeWidth="1" strokeDasharray="4 6" />
    </svg>
  );
}
