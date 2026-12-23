// Builds the SVG images used by README.md into assets/.
// Icons come from @lobehub/icons-static-svg (AI brands) and simple-icons
// (everything else) and are inlined, because GitHub renders README images
// through <img>, which cannot load anything external.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as si from 'simple-icons';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const lobeDir = join(root, 'node_modules/@lobehub/icons-static-svg/icons');
const outDir = join(root, 'assets');

// The T. Bento brand: a near-black ground that sits well on both of GitHub's modes, and four colours.
const C = {
  ground: '#101013',
  tile: '#1D1D22',
  ink: '#FFFFFF',
  soft: '#B9B9C2',
  line: '#4A4A54',
  accent: '#FF5D4D',
  coral: '#FF5D4D',
  maiz: '#FFD84A',
  menta: '#74E0B0',
  lila: '#C6B3FF',
};
const FONT = "Figtree, 'Segoe UI', -apple-system, BlinkMacSystemFont, 'Helvetica Neue', Arial, sans-serif";

// Figtree goes inside every image: the variable font cut down to the characters used here.
// To add a character: pyftsubset figtree-latin-wght-normal.woff2 --unicodes=... --flavor=woff2
const FIGTREE = readFileSync(join(root, 'scripts/fonts/figtree-subset.woff2')).toString('base64');
const COVERED = /^[\x20-\x7E·×–áéíóúñ\s]*$/;

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// --- colour helpers -------------------------------------------------------

function luminance(hex) {
  const v = hex.replace('#', '');
  const full = v.length === 3 ? [...v].map((c) => c + c).join('') : v;
  const [r, g, b] = [0, 2, 4].map((i) => {
    const c = parseInt(full.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

const readable = (hex) => contrast(hex, C.tile) >= 3;

// --- icons ----------------------------------------------------------------

// Returns the inner markup of a 24x24 icon, recoloured to stay legible on a tile.
function lobe(id) {
  const colorFile = join(lobeDir, `${id}-color.svg`);
  if (existsSync(colorFile)) {
    const svg = readFileSync(colorFile, 'utf8');
    const hexes = [...svg.matchAll(/fill="(#[0-9a-fA-F]{3,6})"/g)].map((m) => m[1]);
    // the group's fill is for shapes that name none (the AWS letters), which would be black
    if (hexes.every(readable)) return `<g fill="${C.ink}">${inner(svg).replace(/currentColor/g, C.ink)}</g>`;
  }
  return `<g fill="${C.ink}">${inner(readFileSync(join(lobeDir, `${id}.svg`), 'utf8')).replace(/currentColor/g, C.ink)}</g>`;
}

function simple(slug) {
  const icon = si[`si${slug[0].toUpperCase()}${slug.slice(1)}`];
  if (!icon) throw new Error(`simple-icons has no ${slug}`);
  const fill = readable(`#${icon.hex}`) ? `#${icon.hex}` : C.ink;
  return `<path fill="${fill}" d="${icon.path}"/>`;
}

function inner(svg) {
  return svg
    .replace(/^[\s\S]*?<svg[^>]*>/, '')
    .replace(/<\/svg>\s*$/, '')
    .replace(/<title>[\s\S]*?<\/title>/, '');
}

// --- frame ----------------------------------------------------------------

function frame({ w, h, label, css = '', body, ground = C.ground }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(label)}">
<title>${esc(label)}</title>
<style>
  @font-face { font-family: Figtree; font-weight: 300 900; src: url(data:font/woff2;base64,${FIGTREE}) format('woff2'); }
  text { font-family: ${FONT}; font-size-adjust: .5; }
  @keyframes rise { from { opacity: 0; transform: translateY(14px); } }
  .rise { animation: rise .7s cubic-bezier(.2,.7,.2,1) backwards; }
  ${css}
  @media (prefers-reduced-motion: reduce) { * { animation: none !important; } }
</style>
<rect width="${w}" height="${h}" rx="24" fill="${ground}"/>
${body}
</svg>
`;
}

// --- banner ---------------------------------------------------------------

function banner() {
  const phrases = [
    'I ship LLM agents to production.',
    'Multi-agent systems on Databricks.',
    'Guardrails and a judge on every answer.',
    'Self-hosted AI on zero-trust infra.',
    'From firmware in C to GenAI.',
  ];
  const cycle = phrases.length * 4;
  const share = 100 / phrases.length;
  // Each phrase types in, holds, then disappears while the next one starts.
  const css = `
  @keyframes type {
    0% { transform: scaleX(0); }
    ${(share * 0.45).toFixed(2)}% { transform: scaleX(1); }
    ${(share * 0.97).toFixed(2)}% { transform: scaleX(1); }
    ${share.toFixed(2)}%, 100% { transform: scaleX(0); }
  }
  .typer { transform-origin: 56px 0; transform: scaleX(0);
           animation: type ${cycle}s steps(36, end) infinite backwards; }`;

  const typed = phrases
    .map(
      (p, i) => `<clipPath id="t${i}"><rect class="typer" style="animation-delay:${i * 4}s" x="56" y="196" width="540" height="40"/></clipPath>
<text clip-path="url(#t${i})" x="56" y="224" font-size="24" font-weight="700" fill="${C.accent}">${esc(p)}</text>`,
    )
    .join('\n');

  // The logo: four tiles that make a G, each rising into place after the last.
  const tiles = [
    `<rect width="30" height="100" rx="9" fill="${C.coral}"/>`,
    `<rect x="35" width="65" height="28" rx="9" fill="${C.maiz}"/>`,
    `<rect x="35" y="72" width="30" height="28" rx="9" fill="${C.menta}"/>`,
    `<path d="M61 44H91A9 9 0 0 1 100 53V91A9 9 0 0 1 91 100H79A9 9 0 0 1 70 91V67H61A9 9 0 0 1 52 58V53A9 9 0 0 1 61 44Z" fill="${C.lila}"/>`,
  ];
  const logo = `<svg x="654" y="50" width="190" height="190" viewBox="0 0 100 100" overflow="visible">
${tiles.map((t, i) => `<g class="rise" style="animation-delay:${(i * 0.06).toFixed(2)}s">${t}</g>`).join('\n')}
</svg>`;

  return frame({
    w: 900,
    h: 290,
    label: 'Gerardo Vilchis, AI/ML Engineer and Data Scientist',
    css,
    body: `
<text x="56" y="120" font-size="66" font-weight="900" letter-spacing="-3.6" fill="${C.ink}">Gerardo Vilchis</text>
<text x="56" y="162" font-size="21" fill="${C.soft}">AI/ML Engineer · Data Scientist</text>
${typed}
${logo}`,
  });
}

// --- impact numbers -------------------------------------------------------

function impact() {
  const items = [
    ['40+', 'countries where analysts', 'use my AI data agent'],
    ['8 yrs', 'of engineering, from', 'firmware to GenAI'],
    ['2×', 'Databricks certified,', 'ML and GenAI'],
    ['M.Sc.', 'in Computer Science,', 'completed 2023'],
  ];
  const fills = [C.coral, C.maiz, C.menta, C.lila];
  const body = items
    .map(
      ([n, a, b], i) => `<g class="rise" style="animation-delay:${(0.1 + i * 0.06).toFixed(2)}s">
  <rect x="${16 + i * 220}" y="16" width="208" height="138" rx="16" fill="${fills[i]}"/>
  <text x="${32 + i * 220}" y="74" font-size="50" font-weight="900" letter-spacing="-2.7" fill="${C.ground}">${esc(n)}</text>
  <text x="${32 + i * 220}" y="112" font-size="15" font-weight="700" fill="${C.ground}">${esc(a)}</text>
  <text x="${32 + i * 220}" y="132" font-size="15" font-weight="700" fill="${C.ground}">${esc(b)}</text>
</g>`,
    )
    .join('\n');
  return frame({ w: 900, h: 170, label: 'analysts in 40+ countries use my AI data agent; 8 years of engineering; 2 Databricks certifications; M.Sc. in Computer Science', body });
}

// --- career path ----------------------------------------------------------

function journey() {
  const stops = [
    ['2018', 'Computer vision', 'Automotive light-', 'guide inspection'],
    ['2019', 'Firmware & PCBs', 'Beacons and', 'industrial RFID'],
    ['2021', 'IoT freelance', 'LoRaWAN, LTE,', 'MQTT telemetry'],
    ['2022', 'Robotics', 'FPGA + neural nets,', 'ANA Avatar XPRIZE'],
    ['2023', 'Quant developer', 'DeFi strategies,', 'Singapore'],
    ['2024', 'AI/ML Engineer', 'GenAI in production', 'and self-hosted infra'],
  ];
  const x = (i) => 48 + i * 140;
  const last = stops.length - 1;
  const body = `
<path id="road" d="M${x(0)} 92 H852" fill="none" stroke="${C.line}" stroke-width="3"/>
<path d="M842 84 L852 92 L842 100" fill="none" stroke="${C.line}" stroke-width="3" stroke-linejoin="round"/>
<circle r="4" fill="${C.ink}"><animateMotion dur="6s" repeatCount="indefinite"><mpath href="#road"/></animateMotion></circle>
${stops
  .map(
    ([year, title, a, b], i) => `<g class="rise" style="animation-delay:${(0.1 + i * 0.09).toFixed(2)}s">
  <text x="${x(i)}" y="66" font-size="16" font-weight="700" fill="${C.accent}">${year}</text>
  <circle cx="${x(i) + 8}" cy="92" r="8" fill="${i === last ? C.accent : C.ground}" stroke="${C.accent}" stroke-width="3"/>
  <text x="${x(i)}" y="134" font-size="15" font-weight="900" letter-spacing="-.3" fill="${C.ink}">${esc(title)}</text>
  <text x="${x(i)}" y="158" font-size="14" fill="${C.soft}">${esc(a)}</text>
  <text x="${x(i)}" y="178" font-size="14" fill="${C.soft}">${esc(b)}</text>
</g>`,
  )
  .join('\n')}`;
  return frame({ w: 900, h: 210, label: 'Career path from computer vision and firmware in 2018 to production GenAI in 2024', body });
}

// --- stack walls ----------------------------------------------------------

const L = (id, label) => ({ label, art: lobe(id) });
const S = (slug, label) => ({ label, art: simple(slug) });
const T = (text, label = text) => ({ label, text });

function wall(label, groups) {
  const left = 40;
  const tilesX = 214;
  const pitch = 72;
  const perRow = Math.floor((900 - tilesX - 24) / pitch);
  let y = 32;
  let n = 0;
  const parts = [];
  for (const [name, items] of groups) {
    const rows = Math.ceil(items.length / perRow);
    parts.push(`<text x="${left}" y="${y + 30}" font-size="18" font-weight="900" letter-spacing="-.5" fill="${C.ink}">${esc(name)}</text>`);
    items.forEach((item, i) => {
      const tx = tilesX + (i % perRow) * pitch;
      const ty = y + Math.floor(i / perRow) * 88;
      const glyph = item.text
        ? `<text x="${tx + 25}" y="${ty + 30}" text-anchor="middle" font-size="${item.text.length > 3 ? 12 : 15}" font-weight="700" fill="${C.ink}">${esc(item.text)}</text>`
        : `<svg x="${tx + 12}" y="${ty + 12}" width="26" height="26" viewBox="0 0 24 24">${item.art}</svg>`;
      parts.push(`<g class="rise" style="animation-delay:${(0.05 + n++ * 0.015).toFixed(3)}s">
  <rect x="${tx}" y="${ty}" width="50" height="50" rx="12" fill="${C.tile}"/>
  ${glyph}
  <text x="${tx + 25}" y="${ty + 68}" text-anchor="middle" font-size="12" fill="${C.soft}">${esc(item.label)}</text>
</g>`);
    });
    y += rows * 88 + 18;
  }
  return frame({ w: 900, h: y + 8, label, body: parts.join('\n') });
}

function genaiStack() {
  return wall('GenAI stack: models, agent frameworks, coding agents and platforms', [
    ['Models', [
      L('claude', 'Claude'), L('openai', 'GPT'), L('gemini', 'Gemini'), L('meta', 'Llama'),
      L('qwen', 'Qwen'), L('deepseek', 'DeepSeek'), L('kimi', 'Kimi'), L('zhipu', 'GLM'),
    ]],
    ['Agent frameworks', [
      T('DSPy'), L('langgraph', 'LangGraph'), L('langchain', 'LangChain'), T('DA', 'Deep Agents'),
      L('crewai', 'CrewAI'), L('mcp', 'MCP'), L('n8n', 'n8n'),
    ]],
    ['Coding agents', [
      L('claudecode', 'Claude Code'), L('codex', 'Codex'), L('opencode', 'OpenCode'),
      S('databricks', 'Genie Code'), S('databricks', 'Omnigent'), L('hermesagent', 'Hermes'),
      L('openclaw', 'OpenClaw'),
    ]],
    ['Platforms', [
      S('databricks', 'Databricks'), S('mlflow', 'MLflow'), L('azureai', 'Foundry'),
      L('azure', 'Azure'), L('aws', 'AWS'), L('bedrock', 'Bedrock'),
    ]],
  ]);
}

function engineeringStack() {
  return wall('Engineering stack: ML, languages, backend and infrastructure', [
    ['ML & data', [
      S('pytorch', 'PyTorch'), S('tensorflow', 'TensorFlow'), S('keras', 'Keras'),
      S('scikitlearn', 'scikit-learn'), S('opencv', 'OpenCV'), S('numpy', 'NumPy'),
      S('pandas', 'pandas'), S('plotly', 'Plotly'),
    ]],
    ['Languages', [
      S('python', 'Python'), T('SQL'), S('gnubash', 'Bash'), S('typescript', 'TypeScript'),
      S('c', 'C'), S('cplusplus', 'C++'), S('go', 'Go'), T('M', 'MATLAB'), T('ASM', 'Assembly'),
    ]],
    ['Backend', [
      S('fastapi', 'FastAPI'), S('flask', 'Flask'), S('streamlit', 'Streamlit'), S('dash', 'Dash'),
      S('react', 'React'),
    ]],
    ['Databases', [
      S('postgresql', 'Postgres'), S('mysql', 'MySQL'), S('mongodb', 'MongoDB'), S('redis', 'Redis'),
      T('CDB', 'ChromaDB'), S('elasticsearch', 'Elastic'),
    ]],
    ['Infra', [
      S('docker', 'Docker'), S('linux', 'Linux'), S('hetzner', 'Hetzner'), S('coolify', 'Coolify'),
      S('tailscale', 'Tailscale'), S('cloudflare', 'Cloudflare'), S('opentofu', 'OpenTofu'),
      S('ansible', 'Ansible'), T('SOPS'),
    ]],
  ]);
}

// --- certifications -------------------------------------------------------

// Yellow marks what is verified, here as on the website.
function cert(title) {
  const body = `<g class="rise">
<rect x="28" y="34" width="64" height="64" rx="16" fill="${C.ground}"/>
<svg x="44" y="50" width="32" height="32" viewBox="0 0 24 24">${simple('databricks')}</svg>
<text x="112" y="50" font-size="15" fill="${C.ground}">Databricks Certified</text>
<text x="112" y="78" font-size="19" font-weight="900" letter-spacing="-.6" fill="${C.ground}">${esc(title)}</text>
<text x="112" y="104" font-size="14" font-weight="700" fill="${C.ground}">Valid 2026–2028 · Verify credential</text>
<path d="M402 34 L412 24 M404 24 H412 V32" fill="none" stroke="${C.ground}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
</g>`;
  return frame({ w: 440, h: 132, label: `Databricks Certified ${title}`, body, ground: C.maiz });
}

// --- checks ---------------------------------------------------------------

// These images are public: no city, nothing loaded from outside, no character the embedded font lacks.
function check(name, svg) {
  const text = [...svg.matchAll(/<(?:text|title)[^>]*>([^<]*)</g)].map((m) => m[1]).join(' ');
  if (/le[oó]n\b|guanajuato/i.test(text)) throw new Error(`${name}: names a city`);
  if (/(?:href|src)="(?!#)|url\((?!#|data:)/.test(svg)) throw new Error(`${name}: loads something external`);
  if (!COVERED.test(text)) throw new Error(`${name}: a character is missing from the embedded font`);
}

// --- write ----------------------------------------------------------------

mkdirSync(outDir, { recursive: true });
const files = {
  'banner.svg': banner(),
  'impact.svg': impact(),
  'journey.svg': journey(),
  'genai-stack.svg': genaiStack(),
  'engineering-stack.svg': engineeringStack(),
  'cert-ml-professional.svg': cert('Machine Learning Professional'),
  'cert-genai-associate.svg': cert('Generative AI Engineer Associate'),
};
for (const [name, svg] of Object.entries(files)) {
  check(name, svg);
  writeFileSync(join(outDir, name), svg);
  console.log(`assets/${name}`);
}
