import fs from 'node:fs';
import path from 'node:path';

const APP = '/app/apps/remix';
const BUILD = `${APP}/build`;
const BRAND = '/tungsten';
const NAME = 'Tungsten Media';

const problems = [];
const need = (ok, what) => { if (!ok) problems.push(what); };

const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
  const p = path.join(dir, e.name);
  return e.isDirectory() ? walk(p) : [p];
});
const read = (f) => fs.readFileSync(f, 'utf8');
const files = walk(BUILD).filter((f) => /\.(js|mjs|po|webmanifest|html)$/.test(f));

const wordmarkSvg = read(`${BRAND}/src/tungsten-media-wordmark-dark.svg`);
const mediaGroup = (wordmarkSvg.match(/<g fill="url\(#tng_media_grad\)">([\s\S]*?)<\/g>/) ?? [])[1] ?? '';
const tungstenGroup = (wordmarkSvg.match(/<g fill="#f4efe5">([\s\S]*?)<\/g>/) ?? [])[1] ?? '';
const mediaPaths = [...mediaGroup.matchAll(/<path d="([^"]+)"/g)].map((m) => m[1]);
const tungstenPaths = [...tungstenGroup.matchAll(/<path d="([^"]+)"/g)].map((m) => m[1]);
need(mediaPaths.length === 5 && tungstenPaths.length === 1, 'wordmark SVG: expected 5 media paths and 1 tungsten path');

const iconSvg = read(`${BRAND}/src/tungsten-logo-white.svg`);
const tPath = (iconSvg.match(/<path class="st0" d="([^"]+)"/) ?? [])[1]?.replace(/\s+/g, ' ');
need(Boolean(tPath), 'icon SVG: expected the "t" path');

const logoExpr = (jsx, jsxs, props, iconOnly) => {
  const s = JSON.stringify;
  if (iconOnly) {
    return `${jsx}("svg",{xmlns:"http://www.w3.org/2000/svg",viewBox:"-19.2 0 80.29 80.29",role:"img","aria-label":${s(NAME)},...${props},children:${jsx}("path",{fill:"#f57d20",d:${s(tPath)}})})`;
  }
  const mNodes = mediaPaths.map((d) => `${jsx}("path",{d:${s(d)}})`).join(',');
  const tNodes = tungstenPaths.map((d) => `${jsx}("path",{d:${s(d)}})`).join(',');
  const defs = `${jsx}("defs",{children:${jsxs}("linearGradient",{id:"tng_sign_media_grad",gradientUnits:"userSpaceOnUse",x1:"119.6",y1:"13",x2:"193.8",y2:"13",children:[${jsx}("stop",{offset:"0",stopColor:"#fec111"}),${jsx}("stop",{offset:"1",stopColor:"#f57d20"})]})})`;
  return `${jsxs}("svg",{xmlns:"http://www.w3.org/2000/svg",viewBox:"0 0 193.8 26",role:"img","aria-label":${s(NAME)},...${props},children:[${defs},${jsxs}("g",{fill:"url(#tng_sign_media_grad)",children:[${mNodes}]}),${jsx}("g",{fill:"#f4efe5",children:${tNodes}})]})`;
};

for (const [prefix, iconOnly] of [['branding-logo-icon-', true], ['branding-logo-', false]]) {
  const dir = `${BUILD}/client/assets`;
  const hits = fs.readdirSync(dir).filter((f) => f.startsWith(prefix) && f.endsWith('.js')
    && (iconOnly || !f.startsWith('branding-logo-icon-')));
  need(hits.length === 1, `client logo module ${prefix}*: found ${hits.length}`);
  for (const f of hits) {
    const src = read(`${dir}/${f}`);
    const m = src.match(/^import\{j as (\w+)\}from"(\.\/jsx-runtime-[\w-]+\.js)";[\s\S]*export\{(\w+) as (\w+)\};?\s*$/);
    need(m, `client logo module ${f}: unexpected shape`);
    if (!m) continue;
    const [, j, runtime, local, exported] = m;
    const body = logoExpr(`${j}.jsx`, `${j}.jsxs`, 'p', iconOnly);
    fs.writeFileSync(`${dir}/${f}`, `import{j as ${j}}from"${runtime}";const ${local}=({...p})=>${body};export{${local} as ${exported}};\n`);
  }
}

for (const f of files.filter((f) => /server\/assets\/server-build-[\w-]+\.js$/.test(f))) {
  let src = read(f);
  for (const [name, iconOnly] of [['BrandingLogo', false], ['BrandingLogoIcon', true]]) {
    const start = src.indexOf(`const ${name} = (`);
    const end = start < 0 ? -1 : src.indexOf('\n};\n', start);
    need(start >= 0 && end > start, `server bundle: ${name} not found in ${path.basename(f)}`);
    if (start < 0 || end < 0) continue;
    const body = logoExpr('jsx', 'jsxs', 'props', iconOnly);
    src = `${src.slice(0, start)}const ${name} = ({\n  ...props\n}) => {\n  return ${body};\n${src.slice(end + 1)}`;
  }
  fs.writeFileSync(f, src);
}

const phrases = [
  ['Documenso - The Open Source DocuSign Alternative', NAME],
  ['Documenso, open source, DocuSign alternative', 'Tungsten Media, document signing'],
  ['Documenso, Inc.', 'Tungsten Media Ltd'],
  ['Documenso Logo', 'Tungsten Media logo'],
  ['Welcome back, we are lucky to have you.', 'Tungsten Media staff sign-in.'],
  ['Sign in to your account', 'Tungsten Signing'],
  ['support@documenso.com', 'productionteam@tungstenmedia.co.uk'],
  ['hi@documenso.com', 'productionteam@tungstenmedia.co.uk'],
  ['"@documenso"', '""'],
];
const word = /(?<![\w$-])Documenso(?![\w$-])/g;
let renamed = 0;
for (const f of files) {
  const src = read(f);
  if (!src.includes('Documenso') && !src.includes('@documenso') && !phrases.some(([a]) => src.includes(a))) continue;
  let out = src;
  for (const [a, b] of phrases) out = out.split(a).join(b);
  out = out.replace(word, () => { renamed += 1; return NAME; });
  if (out !== src) fs.writeFileSync(f, out);
}
need(renamed > 1000, `name: only ${renamed} replacements (expected over 1000)`);

const copy = (from, to) => { need(fs.existsSync(to), `image target missing: ${to}`); fs.copyFileSync(`${BRAND}/assets/${from}`, to); };
for (const root of [`${APP}/public`, `${BUILD}/client`]) {
  copy('logo.png', `${root}/static/logo.png`);
  fs.copyFileSync(`${BRAND}/src/tungsten-media-wordmark-dark.svg`, `${root}/static/tungsten-wordmark-dark.svg`);
  copy('favicon.ico', `${root}/favicon.ico`);
  copy('mark-16.png', `${root}/favicon-16x16.png`);
  copy('mark-32.png', `${root}/favicon-32x32.png`);
  copy('icon-180.png', `${root}/apple-touch-icon.png`);
  copy('icon-192.png', `${root}/android-chrome-192x192.png`);
  copy('icon-512.png', `${root}/android-chrome-512x512.png`);
  copy('opengraph.jpg', `${root}/opengraph-image.jpg`);
}
const assetDir = `${BUILD}/client/assets`;
for (const [prefix, from] of [['logo-', 'logo.png'], ['logo_icon-', 'mark-48.png']]) {
  const hits = fs.readdirSync(assetDir).filter((f) => f.startsWith(prefix) && f.endsWith('.png'));
  need(hits.length === 1, `client image ${prefix}*.png: found ${hits.length}`);
  for (const f of hits) copy(from, `${assetDir}/${f}`);
}
for (const root of [`${APP}/public`, `${BUILD}/client`]) {
  const f = `${root}/site.webmanifest`;
  const m = JSON.parse(read(f));
  Object.assign(m, { name: NAME, short_name: NAME, theme_color: '#040507', background_color: '#040507' });
  fs.writeFileSync(f, `${JSON.stringify(m, null, 2)}\n`);
}

const fontFiles = [
  ['AutospawnSans-Regular.ttf', 'autospawn-sans-regular.ttf', 400, 'normal'],
  ['AutospawnSans-RegularItalic.ttf', 'autospawn-sans-italic.ttf', 400, 'italic'],
  ['AutospawnSans-Medium.ttf', 'autospawn-sans-medium.ttf', 500, 'normal'],
  ['AutospawnSans-Semibold.ttf', 'autospawn-sans-semibold.ttf', 600, 'normal'],
  ['AutospawnSans-Bold.ttf', 'autospawn-sans-bold.ttf', 700, 'normal'],
];
for (const [srcName, dstName] of fontFiles) {
  fs.copyFileSync(`${BRAND}/fonts/${srcName}`, `${BUILD}/client/fonts/${dstName}`);
}
const fontCss = fontFiles
  .map(([, dstName, weight, style]) => `@font-face{font-family:"Autospawn Sans";src:url(/fonts/${dstName}) format("truetype");font-weight:${weight};font-style:${style};font-display:block}`)
  .join('');

const ORANGE = '26 91% 54%';
const hslToRgb = (h, s, l) => {
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const f = (t) => {
    const u = (t + 1) % 1;
    if (u < 1 / 6) return p + (q - p) * 6 * u;
    if (u < 1 / 2) return q;
    if (u < 2 / 3) return p + (q - p) * (2 / 3 - u) * 6;
    return p;
  };
  return [f(h + 1 / 3), f(h), f(h - 1 / 3)].map((v) => Math.round(v * 255));
};
const colourRules = [
  [/--primary: 95\.08 71\.08% 67\.45%/g, `--primary: ${ORANGE}`],
  [/--ring: 95\.08 71\.08% 67\.45%/g, `--ring: ${ORANGE}`],
  [/--field-card-border: 95\.08 71\.08% 67\.45%/g, `--field-card-border: ${ORANGE}`],
  [/--primary-foreground: 95\.08 71\.08% 10%/g, '--primary-foreground: 220 16% 7%'],
  [/--field-card: 95 74% 90%/g, '--field-card: 32 100% 95%'],
  [/(--(?:secondary|accent)-foreground): 95\.08 71\.08% 67\.45%/g, `$1: ${ORANGE}`],
  [/(--new-primary-\d+): 9\d, 7\d%, ([\d.]+%)/g, '$1: 26, 91%, $2'],
  [/#a2e771/gi, '#F57D20'],
];
const obsidianCss = read(`${BRAND}/obsidian.css`);
const css = fs.readdirSync(assetDir).filter((f) => /^app-[\w-]+\.css$/.test(f));
need(css.length === 1, `app stylesheet: found ${css.length}`);
for (const f of css) {
  let src = read(`${assetDir}/${f}`);
  need(src.includes('--font-sans: "Inter"'), 'stylesheet: --font-sans not found');
  src = src.replace('--font-sans: "Inter"', '--font-sans: "Autospawn Sans", -apple-system, BlinkMacSystemFont, sans-serif');
  for (const [re, to] of colourRules) {
    const before = src;
    src = src.replace(re, to);
    need(src !== before, `stylesheet: no match for ${re}`);
  }
  need(!/95\.08 71\.08%/.test(src), 'stylesheet: green theme value left over');
  const scale = [...src.matchAll(/--documenso-\d+: (#[0-9A-Fa-f]{6});/g)].map((m) => m[1]);
  need(scale.length >= 8, `stylesheet: documenso colour scale not found (${scale.length})`);
  for (const hex of new Set([...scale, '#A2E771'])) {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
    if (Math.max(r, g, b) - Math.min(r, g, b) < 8) continue;
    const l = (Math.max(r, g, b) + Math.min(r, g, b)) / 510;
    const to = hslToRgb(26 / 360, 0.91, l);
    const toHex = `#${to.map((v) => v.toString(16).padStart(2, '0')).join('').toUpperCase()}`;
    src = src.split(new RegExp(hex, 'gi')).join(toHex).split(`rgb(${r} ${g} ${b} `).join(`rgb(${to.join(' ')} `);
  }
  need(!src.includes('rgb(162 231 113'), 'stylesheet: green rgb(162 231 113) left over');
  src = `${fontCss}${src}\n${obsidianCss}\n`;
  fs.writeFileSync(`${assetDir}/${f}`, src);
}

const docIndexHits = fs.readdirSync(assetDir).filter((f) => /^documents\._index-[\w-]+\.js$/.test(f));
let stabilizedDocTable = 0;
let fixedClientSkeleton = 0;
for (const f of docIndexHits) {
  const full = `${assetDir}/${f}`;
  const src = read(full);
  if (!src.includes('onMoveDocument:i?()=>i(d.original.envelopeId):void 0')) continue;
  let out = src
    .replace(
      'const{_:m,i18n:l}=Q(),u=Te(),[p,g]=C.useTransition(),c=_e(),E=C.useMemo(()=>{',
      'const{_:m,i18n:l}=Q(),u=Te(),__tngMove=C.useRef(i);__tngMove.current=i;const[p,g]=C.useTransition(),c=_e(),E=C.useMemo(()=>{',
    )
    .replace(
      'onMoveDocument:i?()=>i(d.original.envelopeId):void 0})]})}),f},[u,i,o])',
      'onMoveDocument:__tngMove.current?()=>__tngMove.current?.(d.original.envelopeId):void 0})]})}),f},[u?.url,u?.teamEmail?.email,Boolean(i),o])',
    );
  if (out !== src) stabilizedDocTable += 1;
  const oldClientSkel = 'o&&t.jsx(W,{children:t.jsx(z,{className:"h-4 w-4 rounded"})}),t.jsx(W,{children:t.jsx(z,{className:"h-4 w-40 rounded-full"})}),t.jsx(W,{children:t.jsx(z,{className:"h-4 w-20 rounded-full"})}),t.jsx(W,{className:"py-4",children:t.jsx("div",{className:"flex w-full flex-row items-center",children:t.jsx(z,{className:"h-10 w-10 flex-shrink-0 rounded-full"})})}),t.jsx(W,{children:t.jsx(z,{className:"h-4 w-20 rounded-full"})}),t.jsx(W,{children:t.jsx(z,{className:"h-10 w-24 rounded"})})';
  const newClientSkel = 'o&&t.jsx(W,{children:t.jsx(z,{className:"h-4 w-4 rounded"})}),t.jsx(W,{children:t.jsx(z,{className:"h-4 w-28 rounded-full"})}),t.jsx(W,{children:t.jsx(z,{className:"h-4 w-48 rounded-full"})}),u!==void 0&&t.jsx(W,{children:t.jsx(z,{className:"h-4 w-24 rounded-full"})}),t.jsx(W,{className:"py-4",children:t.jsx("div",{className:"flex w-full flex-row items-center",children:t.jsx(z,{className:"h-10 w-10 flex-shrink-0 rounded-full"})})}),t.jsx(W,{children:t.jsx(z,{className:"h-4 w-20 rounded-full"})}),t.jsx(W,{children:t.jsx(z,{className:"h-9 w-24 rounded"})})';
  if (out.includes(oldClientSkel)) {
    out = out.replace(oldClientSkel, newClientSkel);
    fixedClientSkeleton += 1;
  }
  if (out !== src) fs.writeFileSync(full, out);
}
need(stabilizedDocTable === 1, `documents table column memo fix: applied to ${stabilizedDocTable} files (expected 1)`);
need(fixedClientSkeleton === 1, `documents table client skeleton fix: applied to ${fixedClientSkeleton} files (expected 1)`);

let fixedServerSkeleton = 0;
for (const f of files.filter((f) => /server\/assets\/server-build-[\w-]+\.js$/.test(f))) {
  const src = read(f);
  const oldServerSkel = `        enableSelection && /* @__PURE__ */ jsx(TableCell, { children: /* @__PURE__ */ jsx(Skeleton, { className: "h-4 w-4 rounded" }) }),
        /* @__PURE__ */ jsx(TableCell, { children: /* @__PURE__ */ jsx(Skeleton, { className: "h-4 w-40 rounded-full" }) }),
        /* @__PURE__ */ jsx(TableCell, { children: /* @__PURE__ */ jsx(Skeleton, { className: "h-4 w-20 rounded-full" }) }),
        /* @__PURE__ */ jsx(TableCell, { className: "py-4", children: /* @__PURE__ */ jsx("div", { className: "flex w-full flex-row items-center", children: /* @__PURE__ */ jsx(Skeleton, { className: "h-10 w-10 flex-shrink-0 rounded-full" }) }) }),
        /* @__PURE__ */ jsx(TableCell, { children: /* @__PURE__ */ jsx(Skeleton, { className: "h-4 w-20 rounded-full" }) }),
        /* @__PURE__ */ jsx(TableCell, { children: /* @__PURE__ */ jsx(Skeleton, { className: "h-10 w-24 rounded" }) })`;
  const newServerSkel = `        enableSelection && /* @__PURE__ */ jsx(TableCell, { children: /* @__PURE__ */ jsx(Skeleton, { className: "h-4 w-4 rounded" }) }),
        /* @__PURE__ */ jsx(TableCell, { children: /* @__PURE__ */ jsx(Skeleton, { className: "h-4 w-28 rounded-full" }) }),
        /* @__PURE__ */ jsx(TableCell, { children: /* @__PURE__ */ jsx(Skeleton, { className: "h-4 w-48 rounded-full" }) }),
        team !== void 0 && /* @__PURE__ */ jsx(TableCell, { children: /* @__PURE__ */ jsx(Skeleton, { className: "h-4 w-24 rounded-full" }) }),
        /* @__PURE__ */ jsx(TableCell, { className: "py-4", children: /* @__PURE__ */ jsx("div", { className: "flex w-full flex-row items-center", children: /* @__PURE__ */ jsx(Skeleton, { className: "h-10 w-10 flex-shrink-0 rounded-full" }) }) }),
        /* @__PURE__ */ jsx(TableCell, { children: /* @__PURE__ */ jsx(Skeleton, { className: "h-4 w-20 rounded-full" }) }),
        /* @__PURE__ */ jsx(TableCell, { children: /* @__PURE__ */ jsx(Skeleton, { className: "h-9 w-24 rounded" }) })`;
  if (src.includes(oldServerSkel)) {
    fs.writeFileSync(f, src.replace(oldServerSkel, newServerSkel));
    fixedServerSkeleton += 1;
  }
}
need(fixedServerSkeleton === 1, `documents table server skeleton fix: applied to ${fixedServerSkeleton} files (expected 1)`);

if (problems.length) {
  console.error(`Tungsten rebrand failed:\n- ${problems.join('\n- ')}`);
  process.exit(1);
}
console.log(`Tungsten Obsidian Glass rebrand applied: ${renamed} name replacements.`);
