function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

const PALETTES = [
  ["#ea580c", "#fb923c"],
  ["#0f766e", "#14b8a6"],
  ["#b45309", "#f59e0b"],
  ["#be123c", "#fb7185"],
  ["#4338ca", "#818cf8"],
  ["#15803d", "#4ade80"],
  ["#7c2d12", "#f97316"],
  ["#0369a1", "#38bdf8"],
];

function hashIndex(seed: string): number {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return hash % PALETTES.length;
}

export function createFoodArtwork(
  title: string,
  subtitle: string,
  badge?: string
): string {
  const [from, to] = PALETTES[hashIndex(title)];
  const safeTitle = escapeXml(title.slice(0, 26));
  const safeSubtitle = escapeXml(subtitle.slice(0, 32));
  const safeBadge = badge ? escapeXml(badge.slice(0, 18)) : "";

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="400" viewBox="0 0 640 400">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${from}"/>
        <stop offset="100%" stop-color="${to}"/>
      </linearGradient>
    </defs>
    <rect width="640" height="400" fill="url(#g)"/>
    <circle cx="540" cy="70" r="90" fill="rgba(255,255,255,0.12)"/>
    <circle cx="90" cy="340" r="110" fill="rgba(255,255,255,0.10)"/>
    <circle cx="320" cy="155" r="56" fill="rgba(255,255,255,0.18)"/>
    <circle cx="320" cy="155" r="38" fill="rgba(255,255,255,0.22)"/>
    ${
      safeBadge
        ? `<rect x="28" y="24" rx="14" width="160" height="30" fill="rgba(15,23,42,0.55)"/><text x="108" y="44" text-anchor="middle" font-family="system-ui,sans-serif" font-size="13" font-weight="600" fill="#ffffff">${safeBadge}</text>`
        : ""
    }
    <text x="320" y="268" text-anchor="middle" font-family="system-ui,sans-serif" font-size="28" font-weight="700" fill="#ffffff">${safeTitle}</text>
    <text x="320" y="302" text-anchor="middle" font-family="system-ui,sans-serif" font-size="16" font-weight="500" fill="rgba(255,255,255,0.9)">${safeSubtitle}</text>
  </svg>`;

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}
