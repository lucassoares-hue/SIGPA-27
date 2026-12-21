// Uso: node ferramentas/gerar-tema-escuro.js style.css  (regenera a camada do tema escuro após mudar cores do style.css)
// Gera a camada do tema escuro a partir do style.css (sem dependências).
// Para cada regra com cores, emite a mesma regra (mesmo seletor, mesma @media) só com as cores
// trocadas pela paleta escura, dentro de @scope (html[data-tema="escuro"]) to (áreas excluídas).
const fs = require('fs');
const F = process.argv[2];
const MARCA = '/* ===== TEMA ESCURO — camada gerada (não editar à mão; ver gerar-tema) ===== */';
const FIM = '/* ===== FIM TEMA ESCURO — camada gerada ===== */';
let css = fs.readFileSync(F, 'utf8');
const ini = css.indexOf(MARCA);
const base = ini >= 0 ? css.slice(0, ini).replace(/\s+$/, '') : css.replace(/\s+$/, '');
const depois = ini >= 0 ? css.slice(css.indexOf(FIM) + FIM.length) : '';

// ---------- parser mínimo ----------
const src = base.replace(/\/\*[\s\S]*?\*\//g, (m) => ' '.repeat(m.length));
function parseBlock(s, i, fimChar) {
  const itens = [];
  while (i < s.length) {
    while (i < s.length && /\s/.test(s[i])) i++;
    if (s[i] === '}' ) return [itens, i + 1];
    if (i >= s.length) break;
    let j = i, prel = '';
    while (j < s.length && s[j] !== '{' && s[j] !== ';' && s[j] !== '}') j++;
    prel = s.slice(i, j).trim();
    if (s[j] === ';') { i = j + 1; continue; } // @import/@charset
    if (s[j] === '}') { i = j; continue; }
    if (prel.startsWith('@media') || prel.startsWith('@supports')) {
      const [filhos, k] = parseBlock(s, j + 1);
      itens.push({ tipo: 'at', prel, filhos });
      i = k;
    } else {
      // pula bloco balanceado
      let prof = 1, k = j + 1;
      while (k < s.length && prof) { if (s[k] === '{') prof++; else if (s[k] === '}') prof--; k++; }
      const corpo = s.slice(j + 1, k - 1);
      if (!prel.startsWith('@')) itens.push({ tipo: 'regra', sel: prel, corpo });
      i = k;
    }
  }
  return [itens, i];
}
const [arvore] = parseBlock(src, 0);
const VARS_RAIZ = {};
(function coletar(itens) { for (const it of itens) { if (it.tipo === 'at') { coletar(it.filhos); continue; } if (!/^:root$/.test(it.sel.trim())) continue; it.corpo.split(';').forEach((d) => { const m = d.match(/^\s*(--[\w-]+)\s*:\s*(.+?)\s*$/); if (m) VARS_RAIZ[m[1]] = m[2]; }); } })(arvore);

// ---------- cores ----------
const NOMES = { white: '#ffffff', black: '#000000' };
function parseCor(t) {
  t = t.trim().toLowerCase();
  if (NOMES[t]) t = NOMES[t];
  let m = t.match(/^#([0-9a-f]{3,8})$/);
  if (m) {
    let h = m[1];
    if (h.length === 3 || h.length === 4) h = h.split('').map((c) => c + c).join('');
    return { r: parseInt(h.slice(0, 2), 16), g: parseInt(h.slice(2, 4), 16), b: parseInt(h.slice(4, 6), 16), a: h.length === 8 ? parseInt(h.slice(6, 8), 16) / 255 : 1 };
  }
  m = t.match(/^rgba?\(\s*([\d.]+)[ ,]+([\d.]+)[ ,]+([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)$/);
  if (m) { let a = m[4] === undefined ? 1 : m[4].endsWith('%') ? parseFloat(m[4]) / 100 : +m[4]; return { r: +m[1], g: +m[2], b: +m[3], a }; }
  return null;
}
function hsl({ r, g, b }) {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2;
  let h = 0, s = 0;
  if (mx !== mn) {
    const d = mx - mn; s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
    h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60;
  }
  return { h, s, l };
}
const SEM = { vermelho: [248, 113, 113], verde: [85, 214, 162], azul: [130, 184, 255], amarelo: [234, 193, 93], roxo: [178, 163, 255], laranja: [251, 146, 60] };
const VAR = { vermelho: '--tm-vermelho', verde: '--tm-verde', azul: '--tm-azul', amarelo: '--tm-amarelo', roxo: '--tm-roxo', laranja: '--tm-laranja' };
function familia(h) {
  if (h < 14 || h >= 330) return 'vermelho';
  if (h < 38) return 'laranja';
  if (h < 65) return 'amarelo';
  if (h < 175) return 'verde';
  if (h < 245) return 'azul';
  return 'roxo';
}
const rgba = (f, a) => `rgba(${SEM[f].join(', ')}, ${a})`;

const croma = (c) => (Math.max(c.r, c.g, c.b) - Math.min(c.r, c.g, c.b)) / 255;
function mapFundo(c) {
  if (c.a < 0.5) return null;
  const { h, s, l } = hsl(c);
  if (l >= 0.9) {
    if (croma(c) < 0.055 || l >= 0.985) {
      if (l >= 0.985) return 'var(--tm-card)';
      if (l >= 0.955) return 'var(--tm-superficie)';
      return 'var(--tm-elevado)';
    }
    return rgba(familia(h), l >= 0.955 ? 0.1 : 0.16);
  }
  if (l >= 0.72) {
    if (s < 0.3) return 'var(--tm-trilho)';
    return rgba(familia(h), 0.3);
  }
  return null;
}
function mapTexto(c) {
  const { h, s, l } = hsl(c);
  if (c.a < 0.35) return null;
  if (l >= 0.62) return null; // já claro
  if (s < 0.22) return l < 0.3 ? 'var(--tm-texto)' : 'var(--tm-texto-2)';
  if (h >= 195 && h <= 235 && l < 0.33) return 'var(--tm-texto)'; // azul-marinho de títulos
  if (h >= 195 && h <= 235 && s < 0.45) return 'var(--tm-texto-2)';
  return `var(${VAR[familia(h)]})`;
}
function mapBorda(c) {
  if (c.a < 0.5) return null;
  const { h, s, l } = hsl(c);
  if (l >= 0.7) return croma(c) < 0.1 || l >= 0.97 ? 'var(--tm-borda)' : rgba(familia(h), 0.45);
  return null;
}
const RE_COR = /#[0-9a-fA-F]{3,8}\b|rgba?\([^)]*\)|\bwhite\b/g;
function trocar(valor, fn, resolverVars) {
  let mudou = false;
  if (resolverVars) {
    valor = valor.replace(/var\((--[\w-]+)(?:\s*,\s*([^()]*(?:\([^()]*\))?[^()]*))?\)/g, (todo, nome) => {
      const bruto = VARS_RAIZ[nome]; const c = bruto && parseCor(bruto); if (!c) return todo;
      const r = fn(c); if (r) { mudou = true; return r; } return todo;
    });
  }
  const novo = valor.replace(RE_COR, (t) => { const c = parseCor(t); if (!c) return t; const r = fn(c); if (r) { mudou = true; return r; } return t; });
  return mudou || novo !== valor ? novo : null;
}
function mapDecl(prop, valor, raiz) {
  prop = prop.toLowerCase();
  if (/^(background|background-color|background-image)$/.test(prop)) return trocar(valor, mapFundo);
  if (prop === 'color' || prop === 'caret-color' || prop === 'text-decoration-color' || prop === '-webkit-text-fill-color') return trocar(valor, mapTexto, true);
  if (/^(border|border-(top|right|bottom|left|block|inline)(-(start|end))?(-color)?|border-color|outline|outline-color|column-rule(-color)?)$/.test(prop)) return trocar(valor, mapBorda, true);
  if (prop === 'fill' || prop === 'stroke') return trocar(valor, (c) => { if (c.a < 0.5) return null; const { s, l } = hsl(c); if (l >= 0.97) return null; if (l >= 0.72) return croma(c) < 0.1 ? 'var(--tm-trilho)' : mapFundo(c); if (s < 0.22) return l < 0.3 ? 'var(--tm-texto)' : 'var(--tm-texto-2)'; return l < 0.62 ? `var(${VAR[familia(hsl(c).h)]})` : null; }, true);
  if (prop.startsWith('--') && raiz) return trocar(valor, (c) => { const { s, l } = hsl(c); return l >= 0.72 ? mapFundo(c) : s < 0.22 ? mapTexto(c) : null; });
  if (prop.startsWith('--')) return trocar(valor, (c) => { const { l } = hsl(c); return l >= 0.72 ? mapFundo(c) : mapTexto(c); });
  return null;
}
function splitDecls(corpo) {
  const out = []; let prof = 0, ini = 0;
  for (let i = 0; i <= corpo.length; i++) {
    const ch = corpo[i];
    if (ch === '(') prof++; else if (ch === ')') prof--;
    if ((ch === ';' || i === corpo.length) && prof === 0) { const d = corpo.slice(ini, i).trim(); if (d) out.push(d); ini = i + 1; }
  }
  return out;
}
// Áreas que não entram no tema: login, splash, boas-vindas, sidebar/cabeçalho (já escuros)
const EXCLUIR = /(^|[\s>+~,(])(\.lg\b|\.lg_|\.lg-|\.login|\.splash|\.bv\b|\.bv_|\.bv-|#loginScreen|#splashScreen|#boasVindas|#bvToast|\.sidebar|\.app-header|\.mobile-menu-btn|\bhtml\b)/;
let total = 0, decls = 0;
function emitir(itens) {
  let out = '';
  for (const it of itens) {
    if (it.tipo === 'at') {
      if (/print/.test(it.prel) && !/screen/.test(it.prel)) continue;
      const dentro = emitir(it.filhos);
      if (dentro.trim()) out += `${it.prel} {\n${dentro}}\n`;
      continue;
    }
    const sels = it.sel.split(/,(?![^(]*\))/).map((x) => x.trim()).filter((x) => x && !EXCLUIR.test(x));
    if (!sels.length) continue;
    const novas = [];
    for (const d of splitDecls(it.corpo)) {
      const k = d.indexOf(':'); if (k < 0) continue;
      const prop = d.slice(0, k).trim(); let valor = d.slice(k + 1).trim();
      const imp = /!important\s*$/i.test(valor); if (imp) valor = valor.replace(/!important\s*$/i, '').trim();
      const nv = mapDecl(prop, valor, /^:root$/.test(it.sel.trim()));
      if (nv) novas.push(`  ${prop}: ${nv}${imp ? ' !important' : ''};`);
    }
    if (!novas.length) continue;
    total++; decls += novas.length;
    out += `${sels.map((x) => x.replace(/:root\b/g, ':scope')).join(',\n')} {\n${novas.join('\n')}\n}\n`;
  }
  return out;
}
const corpo = emitir(arvore);
const ESCOPO = '@scope (html[data-tema="escuro"]) to ([id$="-print-area"], #loginScreen, #splashScreen, #boasVindas, #bvToast)';
// @scope dentro de @media: reabre o escopo em cada bloco de nível superior
function envolver(texto) {
  // separa blocos de nível superior
  const blocos = []; let prof = 0, ini = 0;
  for (let i = 0; i < texto.length; i++) { if (texto[i] === '{') prof++; else if (texto[i] === '}') { prof--; if (!prof) { blocos.push(texto.slice(ini, i + 1).trim()); ini = i + 1; } } }
  let out = '', soltas = [];
  const flush = () => { if (soltas.length) { out += `${ESCOPO} {\n${soltas.join('\n')}\n}\n`; soltas = []; } };
  for (const b of blocos) {
    if (b.startsWith('@media') || b.startsWith('@supports')) {
      flush();
      const k = b.indexOf('{');
      out += `${b.slice(0, k).trim()} {\n${ESCOPO} {\n${b.slice(k + 1, -1)}\n}\n}\n`;
    } else soltas.push(b);
  }
  flush();
  return out;
}
const gerado = `@media screen {\n${envolver(corpo)}}\n`;
const resultado = `${base}\n\n${MARCA}\n${gerado}${FIM}${depois}`;
fs.writeFileSync(F, resultado.replace(/\r?\n/g, '\r\n'));
console.log('regras', total, 'declarações', decls, 'bytes', gerado.length);
