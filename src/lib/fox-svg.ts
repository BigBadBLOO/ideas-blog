// Лис-сыщик «Квестовичок» — объёмная SVG-версия (эскиз: research/design/mascots-3d.png).
// Градиенты и фильтры получают уникальный префикс: на странице может быть несколько лисов,
// а ссылка на градиент из скрытого (display: none) SVG в браузерах не работает.

const mat = (id: string, light: string, base: string, dark: string, cx = '35%', cy = '28%') =>
    `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="80%"><stop offset="0" stop-color="${light}"/><stop offset=".55" stop-color="${base}"/><stop offset="1" stop-color="${dark}"/></radialGradient>`;

const DEFS = `
${mat('orange', '#ffb27a', '#ff7a35', '#c84a12')}
${mat('orangeDeep', '#ff9a5c', '#e8601f', '#a83a0a')}
${mat('white', '#ffffff', '#f6f1ea', '#d9cfc3')}
${mat('ink', '#6a5646', '#2e2219', '#120c08')}
${mat('teal', '#5bb3cf', '#2a86a6', '#155a72')}
${mat('brown', '#b98a5c', '#8a6038', '#583a1e')}
${mat('glass', '#ffffff', '#cdeeff', '#8cc8ea', '30%', '25%')}
${mat('irisAmber', '#ffd58a', '#c27a1e', '#6b3c08', '40%', '35%')}
<filter id="soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="5"/></filter>
<filter id="softer" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2.5"/></filter>
<filter id="drop" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="3" stdDeviation="3" flood-color="#3a2410" flood-opacity=".28"/></filter>`;

const eye = (x: number, y: number, r: number) => {
    const [lx, ly] = [2, 1.5];
    return `
  <ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 1.08}" fill="url(#white)"/>
  <circle cx="${x + lx}" cy="${y + ly}" r="${r * 0.68}" fill="url(#irisAmber)"/>
  <circle cx="${x + lx}" cy="${y + ly}" r="${r * 0.36}" fill="#140d08"/>
  <ellipse cx="${x + lx - r * 0.28}" cy="${y + ly - r * 0.32}" rx="${r * 0.22}" ry="${r * 0.18}" fill="#fff"/>
  <circle cx="${x + lx + r * 0.25}" cy="${y + ly + r * 0.25}" r="${r * 0.09}" fill="#fff" opacity=".8"/>`;
};

const shine = (cx: number, cy: number, rx: number, ry: number, o = 0.45) =>
    `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#fff" opacity="${o}" filter="url(#soft)"/>`;

const FOX = `<g filter="url(#drop)">
  <ellipse cx="100" cy="228" rx="54" ry="8" fill="#3a2410" opacity=".22" filter="url(#softer)"/>
  <path d="M126 200 C 176 206, 198 158, 178 114 C 172 138, 160 160, 130 170 Z" fill="url(#orange)"/>
  <path d="M178 114 C 188 130, 188 148, 181 158 C 169 151, 167 132, 178 114 Z" fill="url(#white)"/>
  <ellipse cx="100" cy="180" rx="37" ry="42" fill="url(#orange)"/>
  ${shine(86, 160, 12, 16, 0.35)}
  <ellipse cx="100" cy="190" rx="21" ry="27" fill="url(#white)"/>
  <ellipse cx="84" cy="219" rx="14" ry="9" fill="url(#ink)"/>
  <ellipse cx="116" cy="219" rx="14" ry="9" fill="url(#ink)"/>
  ${shine(80, 215, 5, 2.5, 0.5)}${shine(112, 215, 5, 2.5, 0.5)}
  <ellipse cx="100" cy="142" rx="34" ry="8" fill="#5a2a08" opacity=".35" filter="url(#softer)"/>
  <path d="M66 136 Q100 152 134 136 L136 151 Q100 168 64 151 Z" fill="url(#teal)"/>
  <path d="M116 150 L133 188 L118 190 L105 156 Z" fill="url(#teal)"/>
  ${shine(84, 142, 10, 3, 0.5)}
  <!--lens-->
  <path d="M70 166 Q50 160 47 140" stroke="url(#orangeDeep)" stroke-width="14" stroke-linecap="round" fill="none"/>
  <line x1="46" y1="132" x2="39" y2="152" stroke="url(#brown)" stroke-width="8" stroke-linecap="round"/>
  <circle cx="50" cy="113" r="20" fill="url(#glass)" stroke="url(#ink)" stroke-width="5.5"/>
  <path d="M40 104 Q45 97 54 98" stroke="#fff" stroke-width="4" stroke-linecap="round" fill="none"/>
  <!--/lens-->
  <path d="M57 74 L64 20 L96 60 Z" fill="url(#orange)"/>
  <path d="M143 74 L136 20 L104 60 Z" fill="url(#orangeDeep)"/>
  <path d="M65 64 L68 33 L87 58 Z" fill="url(#ink)"/>
  <path d="M135 64 L132 33 L113 58 Z" fill="url(#ink)"/>
  <path d="M100 50 C 142 50, 160 80, 158 100 C 156 118, 132 134, 100 140 C 68 134, 44 118, 42 100 C 40 80, 58 50, 100 50 Z" fill="url(#orange)"/>
  ${shine(74, 68, 18, 9, 0.4)}
  <path d="M44 102 C 60 104, 80 112, 100 140 C 120 112, 140 104, 156 102 C 152 120, 128 136, 100 142 C 72 136, 48 120, 44 102 Z" fill="url(#white)"/>
  ${eye(80, 92, 12)}${eye(120, 92, 12)}
  <path d="M66 90 Q80 78 94 87 L94 83 Q80 73 66 85 Z" fill="url(#orangeDeep)"/>
  <path d="M106 87 Q120 82 134 89 L134 84 Q120 78 106 83 Z" fill="url(#orangeDeep)"/>
  <path d="M110 70 Q121 62 134 68" stroke="url(#ink)" stroke-width="3.6" fill="none" stroke-linecap="round"/>
  <path d="M67 76 Q79 72 91 76" stroke="url(#ink)" stroke-width="3.6" fill="none" stroke-linecap="round"/>
  <ellipse cx="100" cy="114" rx="8" ry="6" fill="url(#ink)"/>
  <ellipse cx="97" cy="112" rx="3" ry="1.6" fill="#fff" opacity=".7"/>
  <path d="M92 124 Q102 130 112 120" stroke="#3a2418" stroke-width="2.8" fill="none" stroke-linecap="round"/>
  <ellipse cx="68" cy="112" rx="7" ry="4" fill="#ff8a8a" opacity=".35" filter="url(#softer)"/>
  <ellipse cx="132" cy="112" rx="7" ry="4" fill="#ff8a8a" opacity=".35" filter="url(#softer)"/>
</g>`;

// head — голова для шапки, аватара и маленьких значков; full — во весь рост
export const FOX_VIEWBOX = { head: '40 14 120 120', full: '0 0 200 240' } as const;

export function foxSvgInner(prefix: string, isLens = true) {
    const fox = isLens ? FOX : FOX.replace(/<!--lens-->[\s\S]*?<!--\/lens-->/, '');

    return `<defs>${DEFS}</defs>${fox}`
        .replace(/id="([^"]+)"/g, `id="${prefix}-$1"`)
        .replace(/url\(#([^)]+)\)/g, `url(#${prefix}-$1)`);
}
