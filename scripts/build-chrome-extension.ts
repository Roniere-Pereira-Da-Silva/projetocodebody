import * as fs from 'node:fs';
import * as path from 'node:path';
import {
  buildExtensionFilesMap,
  DEFAULT_CHROME_EXTENSION_CONFIG,
  generateCodebodyIconPng,
} from '../src/lib/chrome-extension-builder';

const outDir = path.resolve(process.cwd(), 'chrome-extension');
const iconsDir = path.join(outDir, 'icons');

fs.mkdirSync(iconsDir, { recursive: true });

const customUrl = process.env.CODEBODY_EXTENSION_URL;
const config = customUrl
  ? { ...DEFAULT_CHROME_EXTENSION_CONFIG, appUrl: customUrl }
  : DEFAULT_CHROME_EXTENSION_CONFIG;

const { files } = buildExtensionFilesMap(config);

for (const [relativePath, content] of Object.entries(files)) {
  const fullPath = path.join(outDir, relativePath);
  fs.mkdirSync(path.dirname(fullPath), { recursive: true });
  fs.writeFileSync(fullPath, content, 'utf8');
}

for (const size of [16, 48, 128]) {
  const pngBytes = generateCodebodyIconPng(size);
  fs.writeFileSync(path.join(iconsDir, `icon-${size}.png`), pngBytes);
}

console.log(
  `[codebody-extension] Pacote Manifest V3 gerado em ${outDir} (${Object.keys(files).length} arquivos + 3 ícones PNG)`
);
