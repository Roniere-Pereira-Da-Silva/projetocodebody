'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  Check,
  CheckCircle2,
  Chrome,
  Code2,
  Copy,
  Download,
  ExternalLink,
  FolderArchive,
  Keyboard,
  LayoutPanelLeft,
  Loader2,
  PanelRight,
  Sliders,
  Sparkles,
} from 'lucide-react';
import {
  buildExtensionFilesMap,
  DEFAULT_CHROME_EXTENSION_CONFIG,
  generateExtensionZipUint8Array,
  GOOGLE_SURFACE_SPECS,
  normalizeAppUrl,
  type ChromeExtensionConfig,
  type ExtensionDefaultTab,
  type ExtensionGoogleSurface,
} from '@/lib/chrome-extension-builder';
import { ExtensionSidePanelView } from '@/components/extension/extension-side-panel-view';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Logo } from '@/components/logo';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

type PreviewMode = 'sidepanel' | 'popup' | 'files';

const DEFAULT_TAB_OPTIONS: { value: ExtensionDefaultTab; label: string }[] = [
  { value: 'home', label: 'Painel Geral' },
  { value: 'timetable', label: 'Central de Horários' },
  { value: 'gemini', label: 'Assistente Gemini' },
  { value: 'building', label: 'Meu Prédio 3D' },
  { value: 'interland', label: 'Interland' },
];

export default function ChromeExtensionHubPage() {
  const { toast } = useToast();
  const [config, setConfig] = React.useState<ChromeExtensionConfig>(
    DEFAULT_CHROME_EXTENSION_CONFIG
  );
  const [previewMode, setPreviewMode] =
    React.useState<PreviewMode>('sidepanel');
  const [previewGoogleSurface, setPreviewGoogleSurface] = React.useState<
    'classroom' | 'drive' | 'docs'
  >('classroom');
  const [selectedFile, setSelectedFile] = React.useState<string>('manifest.json');
  const [downloading, setDownloading] = React.useState(false);
  const [copiedKey, setCopiedKey] = React.useState<string | null>(null);

  // Sync default appUrl to current origin once mounted on client
  React.useEffect(() => {
    if (typeof window !== 'undefined' && window.location.origin) {
      setConfig((prev) => ({
        ...prev,
        appUrl: window.location.origin,
      }));
    }
  }, []);

  const bundle = React.useMemo(() => buildExtensionFilesMap(config), [config]);
  const fileNames = React.useMemo(
    () => Object.keys(bundle.files),
    [bundle.files]
  );

  React.useEffect(() => {
    if (!bundle.files[selectedFile]) {
      setSelectedFile('manifest.json');
    }
  }, [bundle.files, selectedFile]);

  const activeSurfaceCount = Object.values(config.enabledSurfaces).filter(
    Boolean
  ).length;

  const toggleSurface = (id: ExtensionGoogleSurface, checked: boolean) => {
    setConfig((prev) => ({
      ...prev,
      enabledSurfaces: {
        ...prev.enabledSurfaces,
        [id]: checked,
      },
    }));
  };

  const handleCopyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
      toast({
        title: 'Copiado para a área de transferência',
        description:
          key === 'chrome-url'
            ? 'Cole na barra de endereços do Google Chrome.'
            : `Conteúdo de ${key} copiado.`,
      });
    } catch {
      toast({
        title: 'Não foi possível copiar automaticamente',
        variant: 'destructive',
      });
    }
  };

  const handleDownloadZip = async () => {
    setDownloading(true);
    try {
      let blob: Blob;
      try {
        const res = await fetch('/api/extension/download/', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(config),
        });
        if (!res.ok) throw new Error('API download failed');
        blob = await res.blob();
      } catch {
        const zipBytes = await generateExtensionZipUint8Array(config);
        blob = new Blob([zipBytes], { type: 'application/zip' });
      }

      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'codebody-chrome-extension.zip';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      toast({
        title: 'Extensão Google Chrome baixada (.ZIP)',
        description:
          'Descompacte o arquivo e carregue a pasta em chrome://extensions (Modo do desenvolvedor).',
      });
    } catch {
      toast({
        title: 'Erro ao gerar o pacote da extensão',
        description: 'Verifique a URL configurada e tente novamente.',
        variant: 'destructive',
      });
    } finally {
      setDownloading(false);
    }
  };

  const normalizedOrigin = normalizeAppUrl(config.appUrl);

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 md:px-8 md:py-8 space-y-6">
      {/* Editorial Header */}
      <header className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between border-b border-border pb-5">
        <div className="space-y-1.5 max-w-2xl">
          <p className="text-xs font-medium text-muted-foreground">
            Google Chrome & Chromebooks · Manifest V3 Completo
          </p>
          <h1 className="font-headline text-2xl sm:text-3xl font-bold tracking-tight text-foreground flex items-center gap-2.5">
            <Chrome className="h-7 w-7 text-[#1d4ed8]" />
            Extensão Google do Codebody
          </h1>
          <p className="text-sm text-muted-foreground">
            Transforme a plataforma em uma extensão oficial do Google Chrome com{' '}
            <strong className="text-foreground">Painel Lateral (Side Panel)</strong>,
            Popup rápido, atalho de teclado e integração direta dentro do{' '}
            <strong className="text-foreground">Google Gemini (sem API)</strong>,
            Drive, Sala de Aula, Docs, Planilhas e Meet.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <Button variant="outline" asChild className="h-10 text-xs font-medium">
            <Link href="/dashboard/gemini">
              <Sparkles className="mr-1.5 h-4 w-4 text-[#1d4ed8]" />
              Gemini &amp; Plugin Antigravity
            </Link>
          </Button>
          <Button variant="outline" asChild className="h-10 text-xs font-medium">
            <Link href="/extension-panel?context=gemini" target="_blank" rel="noopener noreferrer">
              <PanelRight className="mr-1.5 h-4 w-4 text-[#1d4ed8]" />
              Abrir Painel Compacto
              <ExternalLink className="ml-1.5 h-3.5 w-3.5" />
            </Link>
          </Button>
          <Button
            type="button"
            onClick={() => void handleDownloadZip()}
            disabled={downloading}
            data-testid="download-extension-zip"
            className="h-10 px-5 text-xs font-semibold bg-[#1d4ed8] text-white hover:bg-[#1e40af]"
          >
            {downloading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Empacotando ZIP...
              </>
            ) : (
              <>
                <Download className="mr-2 h-4 w-4" />
                Baixar Extensão Completa (.ZIP)
              </>
            )}
          </Button>
        </div>
      </header>

      {/* Single-Elevation Capability Strip */}
      <section
        aria-label="Resumo do pacote da extensão"
        className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-border rounded-xl border border-border overflow-hidden"
      >
        <div className="bg-card p-4">
          <p className="text-xs text-muted-foreground">Padrão Google Chrome</p>
          <p className="mt-1 font-mono text-lg font-bold text-foreground">
            Manifest V3
          </p>
          <p className="text-[11px] text-muted-foreground mt-0.5">
            Pronto para Chrome Web Store
          </p>
        </div>
        <div className="bg-card p-4">
          <p className="text-xs text-muted-foreground">Arquivos no pacote</p>
          <p className="mt-1 font-mono text-lg font-bold tabular-nums text-foreground">
            {fileNames.length + 3} itens
          </p>
          <p className="text-[11px] text-muted-foreground mt-0.5">
            Scripts + 3 ícones PNG reais
          </p>
        </div>
        <div className="bg-card p-4">
          <p className="text-xs text-muted-foreground">Sites Google ativos</p>
          <p className="mt-1 font-mono text-lg font-bold tabular-nums text-foreground">
            {activeSurfaceCount}/{GOOGLE_SURFACE_SPECS.length}
          </p>
          <p className="text-[11px] text-muted-foreground mt-0.5">
            Gemini, Drive, Classroom, Docs, Meet
          </p>
        </div>
        <div className="bg-card p-4">
          <p className="text-xs text-muted-foreground">Atalho no navegador</p>
          <p className="mt-1 font-mono text-lg font-bold text-foreground">
            Ctrl+Shift+Y
          </p>
          <p className="text-[11px] text-muted-foreground mt-0.5">
            Abre o Side Panel em 1 toque
          </p>
        </div>
      </section>

      {/* Main 12-Column Workspace: Left = Configurator | Right = Interactive Chrome Preview */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left 5 Cols: Extension Builder Configurator */}
        <section
          aria-label="Configuração da extensão Chrome"
          className="xl:col-span-5 rounded-2xl border border-border bg-card p-5 space-y-5"
        >
          <div className="flex items-center gap-2 border-b border-border pb-3">
            <Sliders className="h-4 w-4 text-[#1d4ed8]" />
            <h2 className="font-headline text-base font-semibold text-foreground">
              Personalizar Pacote da Extensão
            </h2>
          </div>

          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="ext-name" className="text-xs font-semibold">
                Nome exibido no Google Chrome
              </Label>
              <Input
                id="ext-name"
                value={config.extensionName}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    extensionName: e.target.value,
                  }))
                }
                className="h-9 text-xs"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="ext-url" className="text-xs font-semibold">
                URL do seu servidor Codebody
              </Label>
              <Input
                id="ext-url"
                type="url"
                value={config.appUrl}
                onChange={(e) =>
                  setConfig((prev) => ({ ...prev, appUrl: e.target.value }))
                }
                placeholder="https://seu-dominio-escolar.run.app"
                className="h-9 text-xs font-mono"
              />
              <p className="text-[11px] text-muted-foreground">
                Origem normalizada:{' '}
                <code className="text-foreground">{normalizedOrigin}</code>
              </p>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="ext-default-tab" className="text-xs font-semibold">
                Aba inicial ao abrir o Painel Lateral
              </Label>
              <select
                id="ext-default-tab"
                value={config.defaultTab}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    defaultTab: e.target.value as ExtensionDefaultTab,
                  }))
                }
                className="w-full h-9 rounded-md border border-input bg-background px-3 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-[#1d4ed8]/30"
              >
                {DEFAULT_TAB_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Google Workspace Surfaces */}
          <div className="space-y-2.5 pt-2 border-t border-border">
            <p className="text-xs font-semibold text-foreground">
              Onde a extensão aparece automaticamente
            </p>
            <div className="space-y-2">
              {GOOGLE_SURFACE_SPECS.map((surface) => (
                <div
                  key={surface.id}
                  className="flex items-start justify-between gap-3 rounded-lg border border-border bg-background/60 p-3"
                >
                  <div className="space-y-0.5">
                    <Label
                      htmlFor={`surface-${surface.id}`}
                      className="text-xs font-semibold text-foreground cursor-pointer"
                    >
                      {surface.label}
                    </Label>
                    <p className="text-[11px] text-muted-foreground leading-snug">
                      {surface.description}
                    </p>
                  </div>
                  <Switch
                    id={`surface-${surface.id}`}
                    checked={config.enabledSurfaces[surface.id]}
                    onCheckedChange={(checked) =>
                      toggleSurface(surface.id, checked)
                    }
                    aria-label={`Ativar extensão em ${surface.label}`}
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Extra Chrome Native Features */}
          <div className="space-y-2.5 pt-2 border-t border-border">
            <p className="text-xs font-semibold text-foreground">
              Recursos nativos do navegador
            </p>
            <div className="flex items-center justify-between gap-3 rounded-lg border border-border p-3">
              <div className="space-y-0.5">
                <Label
                  htmlFor="toggle-floating"
                  className="text-xs font-semibold cursor-pointer"
                >
                  Botão flutuante nas abas do Google
                </Label>
                <p className="text-[11px] text-muted-foreground">
                  Exibe um atalho discreto “Codebody” no canto inferior direito.
                </p>
              </div>
              <Switch
                id="toggle-floating"
                checked={config.enableFloatingLauncher}
                onCheckedChange={(checked) =>
                  setConfig((prev) => ({
                    ...prev,
                    enableFloatingLauncher: checked,
                  }))
                }
              />
            </div>

            <div className="flex items-center justify-between gap-3 rounded-lg border border-border p-3">
              <div className="space-y-0.5">
                <Label
                  htmlFor="toggle-context-menu"
                  className="text-xs font-semibold cursor-pointer"
                >
                  Botão direito: Perguntar ao Gemini
                </Label>
                <p className="text-[11px] text-muted-foreground">
                  Selecione qualquer texto no Docs/Classroom e envie direto à IA.
                </p>
              </div>
              <Switch
                id="toggle-context-menu"
                checked={config.enableGeminiContextMenu}
                onCheckedChange={(checked) =>
                  setConfig((prev) => ({
                    ...prev,
                    enableGeminiContextMenu: checked,
                  }))
                }
              />
            </div>
          </div>
        </section>

        {/* Right 7 Cols: Live Interactive Chrome Preview (Side Panel / Popup / Files) */}
        <section
          aria-label="Pré-visualização interativa da extensão"
          className="xl:col-span-7 space-y-4"
        >
          {/* Preview Mode Switcher */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-2.5">
            <div className="flex flex-wrap items-center gap-1">
              {(
                [
                  {
                    id: 'sidepanel',
                    label: 'Painel Lateral (Side Panel)',
                    icon: PanelRight,
                  },
                  {
                    id: 'popup',
                    label: 'Popup do Chrome',
                    icon: LayoutPanelLeft,
                  },
                  {
                    id: 'files',
                    label: 'Arquivos MV3',
                    icon: Code2,
                  },
                ] as const
              ).map((tab) => {
                const Icon = tab.icon;
                const active = previewMode === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setPreviewMode(tab.id)}
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors',
                      active
                        ? 'bg-[#1d4ed8] text-white'
                        : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                    )}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {previewMode === 'sidepanel' && (
              <div className="flex items-center gap-1">
                {(
                  [
                    { id: 'classroom', label: 'Classroom' },
                    { id: 'drive', label: 'Drive' },
                    { id: 'docs', label: 'Docs' },
                  ] as const
                ).map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setPreviewGoogleSurface(s.id)}
                    className={cn(
                      'rounded-md px-2 py-1 text-[11px] font-medium transition-colors',
                      previewGoogleSurface === s.id
                        ? 'bg-muted text-foreground font-semibold'
                        : 'text-muted-foreground hover:text-foreground'
                    )}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Live Chrome Browser Side Panel Preview */}
          {previewMode === 'sidepanel' && (
            <div
              className="rounded-2xl border border-border bg-card overflow-hidden shadow-sm"
              data-testid="extension-live-sidepanel-preview"
            >
              {/* Simulated Chrome Address Bar */}
              <div className="flex items-center justify-between gap-3 border-b border-border bg-muted/60 px-4 py-2.5">
                <div className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-red-400" />
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                </div>
                <div className="flex-1 max-w-md rounded-md border border-border bg-background px-3 py-1 font-mono text-[11px] text-muted-foreground truncate">
                  {previewGoogleSurface === 'classroom'
                    ? 'https://classroom.google.com/u/0/h'
                    : previewGoogleSurface === 'drive'
                      ? 'https://drive.google.com/drive/my-drive'
                      : 'https://docs.google.com/document/d/plano-de-aula'}
                </div>
                <div className="inline-flex items-center gap-1.5 rounded-md border border-[#1d4ed8]/30 bg-[#eff6ff] px-2 py-1 text-[10px] font-semibold text-[#1d4ed8]">
                  <Logo className="h-3.5 w-3.5" />
                  <span>Side Panel</span>
                </div>
              </div>

              {/* Split Workspace: Simulated Google Tab (Left) + Real Live Side Panel (Right) */}
              <div className="grid grid-cols-1 md:grid-cols-12 h-[560px]">
                <div className="hidden md:flex md:col-span-5 flex-col justify-between border-r border-border bg-muted/20 p-5">
                  <div className="space-y-4">
                    <div className="space-y-1">
                      <p className="font-mono text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                        Aba aberta no Google Chrome
                      </p>
                      <h3 className="font-headline text-lg font-bold text-foreground">
                        {previewGoogleSurface === 'classroom'
                          ? 'Google Sala de Aula'
                          : previewGoogleSurface === 'drive'
                            ? 'Google Drive da Escola'
                            : 'Google Documentos'}
                      </h3>
                      <p className="text-xs text-muted-foreground leading-relaxed">
                        Enquanto o professor ou aluno trabalha no Google
                        Workspace, o Codebody permanece fixo ao lado com acesso
                        instantâneo aos horários, Gemini AI e Prédio 3D.
                      </p>
                    </div>

                    <div className="space-y-2">
                      {(previewGoogleSurface === 'classroom'
                        ? [
                            '9º Ano A — Tecnologia · 2 atividades ativas',
                            '1º Ano B — Informática Aplicada',
                            'Mural de entregas sincronizado',
                          ]
                        : previewGoogleSurface === 'drive'
                          ? [
                              'codebody-database.json (Banco gratuito)',
                              'Horários_Semanal.gsheet',
                              'Plano_de_Aula_Gemini.gdoc',
                            ]
                          : [
                              'Plano de Aula: Lógica e Algoritmos',
                              'Selecione um trecho → Botão direito → Gemini',
                              'Exportação automática para Google Drive',
                            ]
                      ).map((line) => (
                        <div
                          key={line}
                          className="rounded-lg border border-border bg-card px-3 py-2 text-xs text-foreground"
                        >
                          {line}
                        </div>
                      ))}
                    </div>
                  </div>

                  {config.enableFloatingLauncher && (
                    <div className="flex justify-end">
                      <span className="inline-flex items-center gap-2 rounded-full bg-[#0f172a] px-3.5 py-2 text-[11px] font-bold text-white shadow-md">
                        <span className="h-2 w-2 rounded-full bg-[#60a5fa]" />
                        Codebody
                      </span>
                    </div>
                  )}
                </div>

                {/* Live Interactive Side Panel Component */}
                <div className="col-span-1 md:col-span-7 h-full overflow-hidden">
                  <ExtensionSidePanelView
                    initialTab={config.defaultTab}
                    googleContext={previewGoogleSurface}
                    embeddedPreview
                  />
                </div>
              </div>
            </div>
          )}

          {/* Chrome Toolbar Popup Preview */}
          {previewMode === 'popup' && (
            <div
              className="rounded-2xl border border-border bg-muted/30 p-6 sm:p-10 flex flex-col items-center justify-center min-h-[520px]"
              data-testid="extension-popup-preview"
            >
              <div className="w-[340px] max-w-full rounded-2xl border border-border bg-card shadow-lg overflow-hidden">
                <div className="flex items-center gap-3 border-b border-border bg-background px-4 py-3.5">
                  <Logo className="h-8 w-8 shrink-0" />
                  <div className="min-w-0">
                    <p className="font-headline text-sm font-bold text-foreground truncate">
                      {config.extensionName.split('—')[0].trim() || 'Codebody'}
                    </p>
                    <p className="text-[11px] text-emerald-600 font-medium">
                      Google Sala de Aula detectado
                    </p>
                  </div>
                </div>

                <div className="p-4 space-y-3">
                  <Button
                    type="button"
                    onClick={() => setPreviewMode('sidepanel')}
                    className="w-full h-9 text-xs font-semibold bg-[#1d4ed8] text-white hover:bg-[#1e40af]"
                  >
                    Abrir Painel Lateral (Side Panel)
                  </Button>

                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { title: 'Central de Horários', sub: 'Mapa mental e Trello' },
                      { title: 'Assistente Gemini', sub: 'IA pedagógica' },
                      { title: 'Meu Prédio 3D', sub: 'Evolução do aluno' },
                      { title: 'Interland', sub: 'Cidadania digital' },
                    ].map((tile) => (
                      <div
                        key={tile.title}
                        className="rounded-lg border border-border bg-background p-2.5"
                      >
                        <p className="text-xs font-semibold text-foreground">
                          {tile.title}
                        </p>
                        <p className="text-[10px] text-muted-foreground">
                          {tile.sub}
                        </p>
                      </div>
                    ))}
                  </div>

                  <div className="border-t border-border pt-3 space-y-1.5">
                    <p className="text-[11px] font-medium text-muted-foreground">
                      Servidor conectado
                    </p>
                    <p className="rounded-md border border-border bg-muted/40 px-2.5 py-1.5 font-mono text-[11px] text-foreground truncate">
                      {normalizedOrigin}
                    </p>
                  </div>
                </div>
              </div>
              <p className="text-xs text-muted-foreground mt-4 text-center max-w-md">
                Este popup aparece ao clicar no ícone do Codebody fixado na barra
                superior do Google Chrome.
              </p>
            </div>
          )}

          {/* MV3 Generated Files Inspector */}
          {previewMode === 'files' && (
            <div
              className="rounded-2xl border border-border bg-card overflow-hidden"
              data-testid="extension-files-inspector"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-muted/40 px-3 py-2">
                <div className="flex flex-wrap items-center gap-1">
                  {fileNames.map((fileName) => (
                    <button
                      key={fileName}
                      type="button"
                      onClick={() => setSelectedFile(fileName)}
                      className={cn(
                        'rounded-md px-2.5 py-1 font-mono text-[11px] transition-colors',
                        selectedFile === fileName
                          ? 'bg-[#1d4ed8] text-white font-semibold'
                          : 'text-muted-foreground hover:bg-background hover:text-foreground'
                      )}
                    >
                      {fileName}
                    </button>
                  ))}
                </div>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    void handleCopyText(
                      selectedFile,
                      bundle.files[selectedFile] || ''
                    )
                  }
                  className="h-7 text-[11px]"
                >
                  {copiedKey === selectedFile ? (
                    <>
                      <Check className="mr-1 h-3 w-3 text-emerald-600" />
                      Copiado
                    </>
                  ) : (
                    <>
                      <Copy className="mr-1 h-3 w-3" />
                      Copiar
                    </>
                  )}
                </Button>
              </div>

              <pre className="p-4 text-[11px] font-mono leading-relaxed text-foreground bg-muted/15 overflow-auto max-h-[480px]">
                {bundle.files[selectedFile]}
              </pre>
            </div>
          )}

          {/* Step-by-Step Chrome Installation Guide */}
          <div className="rounded-2xl border border-border bg-card p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <FolderArchive className="h-4 w-4 text-[#1d4ed8]" />
                <h2 className="font-headline text-base font-semibold text-foreground">
                  Como instalar no Google Chrome em 4 passos
                </h2>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void handleCopyText('chrome-url', 'chrome://extensions')}
                className="h-7 text-[11px] font-mono"
              >
                {copiedKey === 'chrome-url' ? (
                  <>
                    <Check className="mr-1 h-3 w-3 text-emerald-600" />
                    chrome://extensions copiado
                  </>
                ) : (
                  <>
                    <Copy className="mr-1 h-3 w-3" />
                    Copiar chrome://extensions
                  </>
                )}
              </Button>
            </div>

            <ol className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              {[
                {
                  step: '1',
                  title: 'Baixe e descompacte o .ZIP',
                  body: 'Clique em "Baixar Extensão Completa (.ZIP)" e extraia os arquivos em uma pasta (ou use a pasta chrome-extension/ do projeto).',
                },
                {
                  step: '2',
                  title: 'Abra chrome://extensions',
                  body: 'Cole chrome://extensions na barra de endereços do Google Chrome ou do Chromebook escolar.',
                },
                {
                  step: '3',
                  title: 'Ative o Modo do desenvolvedor',
                  body: 'Ligue a opção "Modo do desenvolvedor" no canto superior direito da tela de extensões.',
                },
                {
                  step: '4',
                  title: 'Carregar sem compactação',
                  body: 'Selecione a pasta descompactada, fixe o ícone do Codebody e aperte Ctrl+Shift+Y em qualquer aba Google.',
                },
              ].map((item) => (
                <li
                  key={item.step}
                  className="rounded-xl border border-border bg-background/70 p-3.5 flex items-start gap-3"
                >
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#1d4ed8] font-mono text-xs font-bold text-white">
                    {item.step}
                  </span>
                  <div className="space-y-0.5">
                    <p className="font-semibold text-foreground">{item.title}</p>
                    <p className="text-[11px] text-muted-foreground leading-relaxed">
                      {item.body}
                    </p>
                  </div>
                </li>
              ))}
            </ol>

            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-muted/40 px-3.5 py-2.5 text-[11px] text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                Compatível com Chrome Web Store e distribuição gerenciada via
                Google Admin Console para Chromebooks.
              </span>
              <span className="inline-flex items-center gap-1 font-mono text-foreground">
                <Keyboard className="h-3.5 w-3.5 text-[#1d4ed8]" />
                Ctrl+Shift+Y
              </span>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
