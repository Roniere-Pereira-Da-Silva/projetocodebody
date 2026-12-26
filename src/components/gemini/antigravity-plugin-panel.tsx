'use client';

import * as React from 'react';
import {
  Check,
  Code2,
  Copy,
  Cpu,
  Download,
  FolderArchive,
  Loader2,
  Terminal,
  Wand2,
} from 'lucide-react';
import {
  ANTIGRAVITY_SKILL_SPECS,
  buildAntigravityPluginFiles,
  DEFAULT_ANTIGRAVITY_PLUGIN_CONFIG,
  generateAntigravityPluginZip,
  sanitizePluginSlug,
  type AntigravityPluginConfig,
  type AntigravitySkillId,
} from '@/lib/antigravity-plugin-builder';
import type { ClassData, TimetableLesson, User } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

interface AntigravityPluginPanelProps {
  schoolName: string;
  authorName: string;
  users: User[];
  classes: ClassData[];
  lessons: TimetableLesson[];
}

export function AntigravityPluginPanel({
  schoolName,
  authorName,
  users,
  classes,
  lessons,
}: AntigravityPluginPanelProps) {
  const { toast } = useToast();
  const [config, setConfig] = React.useState<AntigravityPluginConfig>(() => ({
    ...DEFAULT_ANTIGRAVITY_PLUGIN_CONFIG,
    schoolName: schoolName || DEFAULT_ANTIGRAVITY_PLUGIN_CONFIG.schoolName,
    authorName: authorName || DEFAULT_ANTIGRAVITY_PLUGIN_CONFIG.authorName,
  }));
  const [selectedFile, setSelectedFile] = React.useState<string>('plugin.json');
  const [downloading, setDownloading] = React.useState(false);
  const [copiedKey, setCopiedKey] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (typeof window !== 'undefined' && window.location.origin) {
      setConfig((prev) => ({
        ...prev,
        appUrl: window.location.origin,
      }));
    }
  }, []);

  React.useEffect(() => {
    setConfig((prev) => ({
      ...prev,
      schoolName: schoolName || prev.schoolName,
      authorName: authorName || prev.authorName,
    }));
  }, [schoolName, authorName]);

  const files = React.useMemo(
    () =>
      buildAntigravityPluginFiles(config, {
        users,
        classes,
        timetableLessons: lessons,
      }),
    [config, users, classes, lessons]
  );

  const fileNames = React.useMemo(() => Object.keys(files), [files]);

  React.useEffect(() => {
    if (!files[selectedFile]) {
      setSelectedFile('plugin.json');
    }
  }, [files, selectedFile]);

  const toggleSkill = (id: AntigravitySkillId, checked: boolean) => {
    setConfig((prev) => ({
      ...prev,
      enabledSkills: {
        ...prev.enabledSkills,
        [id]: checked,
      },
    }));
  };

  const handleCopy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
      toast({
        title: 'Copiado',
        description: `${key} pronto para colar no Google Antigravity.`,
      });
    } catch {
      toast({
        title: 'Não foi possível copiar automaticamente',
        variant: 'destructive',
      });
    }
  };

  const handleDownloadPluginZip = async () => {
    setDownloading(true);
    try {
      const zipBytes = await generateAntigravityPluginZip(config, {
        users,
        classes,
        timetableLessons: lessons,
      });
      const blob = new Blob([zipBytes], { type: 'application/zip' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${sanitizePluginSlug(config.pluginSlug)}-antigravity-plugin.zip`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      toast({
        title: 'Plugin Google Antigravity baixado (.ZIP)',
        description:
          'Descompacte e valide com "agy plugin validate --strict ." ou instale localmente no Antigravity.',
      });
    } catch {
      toast({
        title: 'Erro ao gerar o plugin Antigravity',
        variant: 'destructive',
      });
    } finally {
      setDownloading(false);
    }
  };

  const activeSkillCount = Object.values(config.enabledSkills).filter(
    Boolean
  ).length;

  return (
    <div className="space-y-6">
      {/* Top Action Strip */}
      <div className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <span>Google Antigravity</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{fileNames.length} arquivos no pacote</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{activeSkillCount} skills ativas</span>
            <span aria-hidden="true">·</span>
            <span>Sem chave de API</span>
          </div>
          <h2 className="text-lg font-semibold tracking-tight text-foreground">
            Empacotador de Plugin para Google Antigravity
          </h2>
          <p className="max-w-2xl text-sm text-muted-foreground">
            Transforme o Codebody em um plugin nativo (plugin.json + Skills + MCP local) para
            que professores e gestores usem a própria IA do Antigravity para planejar aulas,
            validar horários e criar novas automações personalizadas.
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="gap-2 whitespace-nowrap"
            onClick={() =>
              handleCopy('Comando CLI', 'agy plugin validate --strict .')
            }
          >
            {copiedKey === 'Comando CLI' ? (
              <Check className="h-4 w-4 text-emerald-600" />
            ) : (
              <Terminal className="h-4 w-4" />
            )}
            Copiar validação CLI
          </Button>
          <Button
            type="button"
            onClick={handleDownloadPluginZip}
            disabled={downloading}
            className="gap-2 whitespace-nowrap"
          >
            {downloading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Download className="h-4 w-4" />
            )}
            Baixar Plugin Antigravity (.ZIP)
          </Button>
        </div>
      </div>

      {/* Main 2-column Configurator + File Inspector */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Config & Skills */}
        <div className="space-y-6 lg:col-span-5">
          <div className="rounded-xl border border-border bg-card p-5 space-y-4">
            <h3 className="text-sm font-semibold text-foreground">
              Identidade do Plugin
            </h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="agy-display-name" className="text-xs">
                  Nome exibido no Antigravity
                </Label>
                <Input
                  id="agy-display-name"
                  value={config.displayName}
                  onChange={(e) =>
                    setConfig((prev) => ({ ...prev, displayName: e.target.value }))
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="agy-slug" className="text-xs">
                  Identificador (slug)
                </Label>
                <Input
                  id="agy-slug"
                  value={config.pluginSlug}
                  onChange={(e) =>
                    setConfig((prev) => ({ ...prev, pluginSlug: e.target.value }))
                  }
                  className="font-mono text-xs"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="agy-author" className="text-xs">
                  Autor / Escola
                </Label>
                <Input
                  id="agy-author"
                  value={config.authorName}
                  onChange={(e) =>
                    setConfig((prev) => ({ ...prev, authorName: e.target.value }))
                  }
                />
              </div>
            </div>

            <div className="border-t border-border pt-4 space-y-3">
              <h4 className="text-xs font-semibold text-foreground">
                Módulos incluídos no pacote
              </h4>
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-medium text-foreground">
                    Servidor MCP local (mcp_config.json)
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Expõe ferramentas reais de turmas, horários e planos em Node.js puro.
                  </p>
                </div>
                <Switch
                  aria-label="Incluir servidor MCP local"
                  checked={config.includeMcpServer}
                  onCheckedChange={(checked) =>
                    setConfig((prev) => ({ ...prev, includeMcpServer: checked }))
                  }
                />
              </div>
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-medium text-foreground">
                    Incluir snapshot real da escola
                  </p>
                  <p className="text-xs text-muted-foreground tabular-nums">
                    Embute {classes.length} turma(s) e {lessons.length} aula(s) em data/codebody-database.json.
                  </p>
                </div>
                <Switch
                  aria-label="Incluir snapshot real da escola"
                  checked={config.includeSchoolDataSnapshot}
                  onCheckedChange={(checked) =>
                    setConfig((prev) => ({
                      ...prev,
                      includeSchoolDataSnapshot: checked,
                    }))
                  }
                />
              </div>
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-medium text-foreground">
                    Subagente Coordenador Pedagógico
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Persona dedicada em agents/coordenador-pedagogico.md.
                  </p>
                </div>
                <Switch
                  aria-label="Incluir subagente coordenador pedagógico"
                  checked={config.includeSubagent}
                  onCheckedChange={(checked) =>
                    setConfig((prev) => ({ ...prev, includeSubagent: checked }))
                  }
                />
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-border bg-card p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-foreground">
                Skills (/comandos) do Professor
              </h3>
              <span className="text-xs text-muted-foreground tabular-nums">
                {activeSkillCount}/{ANTIGRAVITY_SKILL_SPECS.length} ativas
              </span>
            </div>
            <div className="divide-y divide-border">
              {ANTIGRAVITY_SKILL_SPECS.map((skill) => (
                <div
                  key={skill.id}
                  className="flex items-start justify-between gap-3 py-3 first:pt-1 last:pb-0"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex items-center gap-2">
                      <code className="font-mono text-xs font-semibold text-primary">
                        {skill.command}
                      </code>
                      <span className="text-sm font-medium text-foreground">
                        {skill.title}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {skill.description}
                    </p>
                  </div>
                  <Switch
                    aria-label={`Ativar skill ${skill.command}`}
                    checked={config.enabledSkills[skill.id]}
                    onCheckedChange={(checked) => toggleSkill(skill.id, checked)}
                  />
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Live File Inspector & Install Steps */}
        <div className="space-y-6 lg:col-span-7">
          <div className="rounded-xl border border-border bg-card overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-muted/30 px-4 py-3">
              <div className="flex items-center gap-2 text-sm font-medium text-foreground">
                <FolderArchive className="h-4 w-4 text-primary" />
                <span>Estrutura gerada do plugin</span>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-8 gap-1.5 text-xs"
                onClick={() => handleCopy(selectedFile, files[selectedFile] || '')}
              >
                {copiedKey === selectedFile ? (
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                Copiar arquivo
              </Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12">
              <div className="border-b border-border md:col-span-4 md:border-b-0 md:border-r p-2 space-y-1 bg-muted/15">
                {fileNames.map((name) => (
                  <button
                    key={name}
                    type="button"
                    onClick={() => setSelectedFile(name)}
                    className={cn(
                      'flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left font-mono text-xs transition-colors',
                      selectedFile === name
                        ? 'bg-primary text-primary-foreground font-medium'
                        : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                    )}
                  >
                    <Code2 className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{name}</span>
                  </button>
                ))}
              </div>
              <div className="md:col-span-8 p-4 bg-slate-950 text-slate-100 overflow-x-auto max-h-[420px] overflow-y-auto">
                <pre className="font-mono text-xs leading-relaxed whitespace-pre-wrap break-words">
                  {files[selectedFile]}
                </pre>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-border bg-card p-5 space-y-4">
            <h3 className="text-sm font-semibold text-foreground">
              Como usar no Google Antigravity (3 passos)
            </h3>
            <ol className="grid grid-cols-1 gap-4 sm:grid-cols-3 text-sm">
              <li className="space-y-1">
                <p className="font-semibold text-foreground">01. Baixe e extraia</p>
                <p className="text-xs text-muted-foreground">
                  Clique em Baixar Plugin (.ZIP) e descompacte a pasta com{' '}
                  <code className="font-mono">plugin.json</code> e{' '}
                  <code className="font-mono">mcp_config.json</code>.
                </p>
              </li>
              <li className="space-y-1">
                <p className="font-semibold text-foreground">02. Instale no Antigravity</p>
                <p className="text-xs text-muted-foreground">
                  No Google Antigravity, abra <strong>Plugins &gt; Install Local Plugin</strong> ou
                  valide no terminal com <code className="font-mono">agy plugin validate --strict .</code>.
                </p>
              </li>
              <li className="space-y-1">
                <p className="font-semibold text-foreground">03. Evolua com a IA</p>
                <p className="text-xs text-muted-foreground">
                  Use <code className="font-mono">/planejar-aula</code>,{' '}
                  <code className="font-mono">/organizar-horarios</code> ou{' '}
                  <code className="font-mono">/personalizar-codebody</code> para criar suas próprias automações.
                </p>
              </li>
            </ol>
            <div className="flex flex-wrap items-center gap-4 border-t border-border pt-3 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <Cpu className="h-3.5 w-3.5 text-primary" />
                MCP stdio em Node.js puro (zero dependências externas)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Wand2 className="h-3.5 w-3.5 text-primary" />
                Compatível com codebody-database.json do Google Drive
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
