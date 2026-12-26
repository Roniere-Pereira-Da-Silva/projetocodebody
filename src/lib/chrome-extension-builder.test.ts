import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import JSZip from 'jszip';
import {
  buildExtensionFilesMap,
  buildExtensionManifest,
  DEFAULT_CHROME_EXTENSION_CONFIG,
  generateCodebodyIconPng,
  generateExtensionZipUint8Array,
  normalizeAppUrl,
} from './chrome-extension-builder';

describe('chrome-extension-builder', () => {
  it('normalizes app URLs cleanly with protocol and origin', () => {
    assert.equal(
      normalizeAppUrl('codebody.escola.edu.br/dashboard/'),
      'https://codebody.escola.edu.br'
    );
    assert.equal(
      normalizeAppUrl('http://localhost:3000/dashboard/timetable'),
      'http://localhost:3000'
    );
    assert.equal(normalizeAppUrl('   '), DEFAULT_CHROME_EXTENSION_CONFIG.appUrl);
  });

  it('generates a valid Manifest V3 respecting enabled Google surfaces and optional features', () => {
    const manifest = buildExtensionManifest({
      ...DEFAULT_CHROME_EXTENSION_CONFIG,
      appUrl: 'https://escola.codebody.app',
      enabledSurfaces: {
        gemini: true,
        drive: true,
        classroom: true,
        docs: false,
        calendar: false,
        meet: false,
      },
      enableFloatingLauncher: true,
      enableGeminiContextMenu: false,
    });

    assert.equal(manifest.manifest_version, 3);
    assert.deepEqual(manifest.host_permissions, [
      'https://gemini.google.com/*',
      'https://drive.google.com/*',
      'https://classroom.google.com/*',
      'https://escola.codebody.app/*',
    ]);

    const permissions = manifest.permissions as string[];
    assert.ok(permissions.includes('sidePanel'));
    assert.ok(!permissions.includes('contextMenus'));

    const contentScripts = manifest.content_scripts as { matches: string[] }[];
    assert.equal(contentScripts.length, 1);
    assert.deepEqual(contentScripts[0].matches, [
      'https://gemini.google.com/*',
      'https://drive.google.com/*',
      'https://classroom.google.com/*',
    ]);
  });

  it('produces valid PNG icons with PNG signature and matching IHDR dimensions', () => {
    for (const size of [16, 48, 128]) {
      const png = generateCodebodyIconPng(size);
      assert.equal(png[0], 137);
      assert.equal(png[1], 80);
      assert.equal(png[2], 78);
      assert.equal(png[3], 71);
      // IHDR width & height at offsets 16..23
      const view = new DataView(png.buffer, png.byteOffset, png.byteLength);
      assert.equal(view.getUint32(16, false), size);
      assert.equal(view.getUint32(20, false), size);
    }
  });

  it('packs every manifest-referenced script, HTML, CSS, and PNG icon into a valid ZIP archive', async () => {
    const { files } = buildExtensionFilesMap(DEFAULT_CHROME_EXTENSION_CONFIG);
    assert.ok(files['manifest.json']);
    assert.ok(files['background.js']);
    assert.ok(files['background.js'].includes('/api/gemini/inbox/'));
    assert.ok(files['background.js'].includes('CODEBODY_PUSH_GEMINI_REPLY'));
    assert.ok(files['sidepanel.html']);
    assert.ok(files['popup.html']);
    assert.ok(files['content-google.js']);
    assert.ok(files['content-google.js'].includes('CODEBODY_PUSH_GEMINI_REPLY'));
    assert.ok(files['content-google.js'].includes('codebody-google-dock'));

    const zipBytes = await generateExtensionZipUint8Array(
      DEFAULT_CHROME_EXTENSION_CONFIG
    );
    // ZIP magic bytes PK\x03\x04
    assert.equal(zipBytes[0], 0x50);
    assert.equal(zipBytes[1], 0x4b);

    const parsedZip = await JSZip.loadAsync(zipBytes);
    const expectedFiles = [
      'manifest.json',
      'background.js',
      'sidepanel.html',
      'sidepanel.js',
      'sidepanel.css',
      'popup.html',
      'popup.js',
      'popup.css',
      'content-google.js',
      'content-google.css',
      'README.md',
      'icons/icon-16.png',
      'icons/icon-48.png',
      'icons/icon-128.png',
    ];
    for (const fileName of expectedFiles) {
      assert.ok(parsedZip.file(fileName), `Missing ${fileName} in extension ZIP`);
    }

    const icon48 = await parsedZip.file('icons/icon-48.png')!.async('uint8array');
    assert.equal(icon48[0], 137);
    assert.equal(icon48[1], 80);
  });
});
