// Лис «Квестовичка» (поле 200×200): голова — шапка сайта и иконки, с запиской — нижний призыв и аватары.
const ORANGE = '#e4622a';
const DARK = '#1e2227';
const CREAM = '#fff4e6';

export const FOX_HEAD_VIEWBOX = '20 17 160 160';
export const FOX_HEAD = `<path d="M42 92C34 60 36 34 46 22C62 28 78 42 86 58ZM158 92C166 60 164 34 154 22C138 28 122 42 114 58Z" fill="${ORANGE}"/><path d="M51 70C47 54 48 44 52 37C61 42 69 50 74 59ZM149 70C153 54 152 44 148 37C139 42 131 50 126 59Z" fill="${DARK}"/><path d="M100 48C140 48 164 74 170 108C160 136 128 168 100 172C72 168 40 136 30 108C36 74 60 48 100 48Z" fill="${ORANGE}"/><path d="M30 108C52 100 78 106 90 130C94 138 97 146 100 146C103 146 106 138 110 130C122 106 148 100 170 108C160 136 128 168 100 172C72 168 40 136 30 108Z" fill="${CREAM}"/><ellipse cx="100" cy="147" rx="11" ry="8.5" fill="${DARK}"/><ellipse cx="73" cy="101" rx="7" ry="9" fill="${DARK}"/><ellipse cx="127" cy="101" rx="7" ry="9" fill="${DARK}"/><circle cx="75.500" cy="97.500" r="2.500" fill="#fff"/><circle cx="129.500" cy="97.500" r="2.500" fill="#fff"/>`;

export const FOX_NOTE_VIEWBOX = '10 2 180 212';
export const FOX_NOTE = `<g transform="translate(0 -14)">${FOX_HEAD}</g><g transform="translate(0 8) rotate(-3 100 160)"><rect x="26" y="128" width="148" height="130" rx="4" fill="#fffdf7"/><path d="M26 128h148" stroke="#e5dcc6" stroke-width="3"/><path d="M84 152Q84 139 100 139Q116 139 116 152Q116 161 100 166V172" fill="none" stroke="${ORANGE}" stroke-width="8" stroke-linecap="round"/><circle cx="100" cy="186" r="5" fill="${ORANGE}"/></g><ellipse cx="46" cy="138" rx="14" ry="10" fill="${DARK}"/><ellipse cx="154" cy="134" rx="14" ry="10" fill="${DARK}"/>`;
