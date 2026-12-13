/**
 * Iconos de la raíz de la web que piden los navegadores y rastreadores aunque la página no los enlace, para que no den
 * 404: favicon.ico (16, 32 y 48 px, del favicon.svg en modo claro) y apple-touch-icon.png (180 px, el logo sobre el
 * fondo de la app: iOS pinta de negro lo transparente). Los dibuja Chromium a partir de los SVG de apps/web/public.
 *
 *   npx tsx scripts/iconos.ts
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { chromium, type Page } from '@playwright/test';

const PUBLICO = new URL('../apps/web/public/', import.meta.url).pathname;
const FONDO = '#0a0c11'; // --bg de apps/web/src/styles/tokens.css
const svg = (nombre: string) => `data:image/svg+xml;base64,${readFileSync(PUBLICO + nombre).toString('base64')}`;

async function png(pagina: Page, src: string, lado: number, fondo: string | null, margen = 0): Promise<Buffer> {
  await pagina.setViewportSize({ width: lado, height: lado });
  const dentro = lado - 2 * margen;
  await pagina.setContent(
    `<body style="margin:0;background:${fondo ?? 'transparent'}"><img src="${src}" style="display:block;margin:${margen}px;width:${dentro}px;height:${dentro}px"></body>`,
  );
  await pagina.waitForFunction(() => document.images[0]?.complete);
  return pagina.screenshot({ omitBackground: fondo === null });
}

/** ICO con las imágenes en PNG (lo admiten todos los navegadores actuales). */
function ico(imagenes: { lado: number; datos: Buffer }[]): Buffer {
  const cabecera = Buffer.alloc(6 + 16 * imagenes.length);
  cabecera.writeUInt16LE(0, 0);
  cabecera.writeUInt16LE(1, 2); // icono
  cabecera.writeUInt16LE(imagenes.length, 4);
  let desplazamiento = cabecera.length;
  imagenes.forEach(({ lado, datos }, i) => {
    const e = 6 + 16 * i;
    cabecera.writeUInt8(lado % 256, e);
    cabecera.writeUInt8(lado % 256, e + 1);
    cabecera.writeUInt16LE(1, e + 4); // planos
    cabecera.writeUInt16LE(32, e + 6); // bits por píxel
    cabecera.writeUInt32LE(datos.length, e + 8);
    cabecera.writeUInt32LE(desplazamiento, e + 12);
    desplazamiento += datos.length;
  });
  return Buffer.concat([cabecera, ...imagenes.map((i) => i.datos)]);
}

const navegador = await chromium.launch();
try {
  const pagina = await navegador.newPage({ colorScheme: 'light', deviceScaleFactor: 1 });
  const favicon = [];
  for (const lado of [16, 32, 48]) favicon.push({ lado, datos: await png(pagina, svg('favicon.svg'), lado, null) });
  writeFileSync(PUBLICO + 'favicon.ico', ico(favicon));
  writeFileSync(PUBLICO + 'apple-touch-icon.png', await png(pagina, svg('logo.svg'), 180, FONDO, 22));
  console.log(`favicon.ico y apple-touch-icon.png guardados en ${PUBLICO}`);
} finally {
  await navegador.close();
}
