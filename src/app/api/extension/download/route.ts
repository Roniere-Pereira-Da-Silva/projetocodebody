import { NextRequest, NextResponse } from 'next/server';
import {
  DEFAULT_CHROME_EXTENSION_CONFIG,
  generateExtensionZipUint8Array,
  normalizeAppUrl,
  type ChromeExtensionConfig,
  type ExtensionDefaultTab,
} from '@/lib/chrome-extension-builder';

const ALLOWED_TABS: ExtensionDefaultTab[] = [
  'home',
  'timetable',
  'gemini',
  'building',
  'interland',
];

function sanitizeConfig(
  raw: Partial<ChromeExtensionConfig> | null | undefined,
  fallbackOrigin: string
): ChromeExtensionConfig {
  const base = {
    ...DEFAULT_CHROME_EXTENSION_CONFIG,
    appUrl: normalizeAppUrl(fallbackOrigin),
  };

  if (!raw || typeof raw !== 'object') {
    return base;
  }

  const defaultTab = ALLOWED_TABS.includes(raw.defaultTab as ExtensionDefaultTab)
    ? (raw.defaultTab as ExtensionDefaultTab)
    : base.defaultTab;

  return {
    appUrl: normalizeAppUrl(
      typeof raw.appUrl === 'string' && raw.appUrl.trim()
        ? raw.appUrl
        : base.appUrl
    ),
    extensionName:
      typeof raw.extensionName === 'string' && raw.extensionName.trim()
        ? raw.extensionName.trim().slice(0, 75)
        : base.extensionName,
    defaultTab,
    enabledSurfaces: {
      drive: raw.enabledSurfaces?.drive ?? base.enabledSurfaces.drive,
      classroom:
        raw.enabledSurfaces?.classroom ?? base.enabledSurfaces.classroom,
      docs: raw.enabledSurfaces?.docs ?? base.enabledSurfaces.docs,
      calendar: raw.enabledSurfaces?.calendar ?? base.enabledSurfaces.calendar,
      meet: raw.enabledSurfaces?.meet ?? base.enabledSurfaces.meet,
    },
    enableFloatingLauncher:
      typeof raw.enableFloatingLauncher === 'boolean'
        ? raw.enableFloatingLauncher
        : base.enableFloatingLauncher,
    enableGeminiContextMenu:
      typeof raw.enableGeminiContextMenu === 'boolean'
        ? raw.enableGeminiContextMenu
        : base.enableGeminiContextMenu,
  };
}

function makeZipResponse(zipBytes: Uint8Array) {
  return new NextResponse(Buffer.from(zipBytes), {
    status: 200,
    headers: {
      'Content-Type': 'application/zip',
      'Content-Disposition':
        'attachment; filename="codebody-chrome-extension.zip"',
      'Cache-Control': 'no-store',
    },
  });
}

export async function GET(req: NextRequest) {
  const requestedUrl =
    req.nextUrl.searchParams.get('appUrl') || req.nextUrl.origin;
  const config = sanitizeConfig({ appUrl: requestedUrl }, req.nextUrl.origin);
  const zipBytes = await generateExtensionZipUint8Array(config);
  return makeZipResponse(zipBytes);
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as Partial<ChromeExtensionConfig>;
    const config = sanitizeConfig(body, req.nextUrl.origin);
    const zipBytes = await generateExtensionZipUint8Array(config);
    return makeZipResponse(zipBytes);
  } catch {
    return NextResponse.json(
      { error: 'Configuração inválida para gerar a extensão.' },
      { status: 400 }
    );
  }
}
