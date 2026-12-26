'use client';

import * as React from 'react';
import { useSearchParams } from 'next/navigation';
import { ExtensionSidePanelView } from '@/components/extension/extension-side-panel-view';
import type { ExtensionDefaultTab } from '@/lib/chrome-extension-builder';

const VALID_TABS: ExtensionDefaultTab[] = [
  'home',
  'timetable',
  'gemini',
  'building',
  'interland',
];

function ExtensionPanelContent() {
  const searchParams = useSearchParams();
  const rawTab = searchParams.get('tab') as ExtensionDefaultTab | null;
  const tab: ExtensionDefaultTab =
    rawTab && VALID_TABS.includes(rawTab) ? rawTab : 'home';
  const context = searchParams.get('context') || 'chrome';
  const prompt = searchParams.get('prompt') || '';

  return (
    <ExtensionSidePanelView
      initialTab={tab}
      googleContext={context}
      initialPrompt={prompt}
    />
  );
}

export default function ExtensionPanelPage() {
  return (
    <React.Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-background text-xs text-muted-foreground">
          Carregando painel da extensão...
        </div>
      }
    >
      <ExtensionPanelContent />
    </React.Suspense>
  );
}
