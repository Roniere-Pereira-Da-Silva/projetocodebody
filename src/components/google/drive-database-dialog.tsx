'use client';

import * as React from 'react';
import {
  CheckCircle2,
  Cloud,
  CloudDownload,
  CloudOff,
  CloudUpload,
  Download,
  ExternalLink,
  HardDrive,
  Loader2,
  LogOut,
  RefreshCw,
  Upload,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { GoogleSignInButton } from '@/components/google/google-signin-button';
import { useDriveDatabase } from '@/components/google/drive-database-provider';
import { DRIVE_DB_FILENAME } from '@/lib/google-drive-db';
import { cn } from '@/lib/utils';

/**
 * Compact, high-contrast header button displaying the user's Google Drive DB status
 * and opening the Google Drive Database Center modal.
 */
export function DriveDatabaseHeaderButton() {
  const { syncStatus, diff, openDialog, hasToken } = useDriveDatabase();

  const pendingCount = diff.changedKeys.length;

  let label = 'Google Drive DB';
  let toneClass =
    'border-border bg-muted/40 text-foreground hover:bg-muted/80';

  if (syncStatus === 'syncing') {
    label = 'Sincronizando...';
  } else if (syncStatus === 'synced') {
    label = 'Drive sincronizado';
    toneClass =
      'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/15';
  } else if (syncStatus === 'pending') {
    label = `Salvar no Drive (${pendingCount})`;
    toneClass =
      'border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300 hover:bg-amber-500/20';
  } else if (syncStatus === 'no-remote-file') {
    label = 'Criar banco no Drive';
    toneClass =
      'border-accent/40 bg-accent/10 text-accent hover:bg-accent/15';
  } else if (!hasToken && pendingCount > 0) {
    label = `Drive DB (${pendingCount})`;
    toneClass =
      'border-amber-500/35 bg-amber-500/10 text-amber-800 dark:text-amber-300 hover:bg-amber-500/15';
  }

  return (
    <Button
      type="button"
      variant="outline"
      onClick={openDialog}
      data-testid="header-drive-db-button"
      className={cn(
        'h-9 rounded-lg px-2.5 sm:px-3 text-xs font-medium gap-2 transition-colors',
        toneClass
      )}
      aria-label="Abrir banco de dados no Google Drive"
    >
      {syncStatus === 'syncing' ? (
        <Loader2 className="h-3.5 w-3.5 animate-spin shrink-0" />
      ) : syncStatus === 'synced' ? (
        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
      ) : hasToken ? (
        <Cloud className="h-3.5 w-3.5 shrink-0" />
      ) : (
        <HardDrive className="h-3.5 w-3.5 shrink-0" />
      )}
      <span className="hidden sm:inline whitespace-nowrap">{label}</span>
    </Button>
  );
}

/**
 * Full Google Drive User Database Dialog accessible from anywhere in the dashboard.
 */
export function DriveDatabaseDialog() {
  const {
    googleEmail,
    hasToken,
    authLoading,
    syncing,
    syncStatus,
    driveFile,
    summary,
    diff,
    isDialogOpen,
    setDialogOpen,
    connectGoogleDrive,
    disconnectGoogleDrive,
    refreshDriveStatus,
    requestSaveToDrive,
    requestLoadFromDrive,
    exportLocalBackup,
    importLocalBackup,
  } = useDriveDatabase();

  const fileInputRef = React.useRef<HTMLInputElement | null>(null);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      void importLocalBackup(file);
    }
    event.target.value = '';
  };

  return (
    <Dialog open={isDialogOpen} onOpenChange={setDialogOpen}>
      <DialogContent
        className="sm:max-w-2xl rounded-xl border-border p-0 gap-0 overflow-hidden"
        data-testid="drive-db-dialog"
      >
        <DialogHeader className="border-b border-border px-6 py-5 space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-accent">
            <HardDrive className="h-4 w-4" />
            <span>Banco de Dados dos Usuários · Google Drive</span>
          </div>
          <DialogTitle className="font-headline text-xl font-bold text-foreground">
            Armazenamento Gratuito no seu Google Drive
          </DialogTitle>
          <DialogDescription className="text-xs sm:text-sm text-muted-foreground">
            Todos os cadastros, turmas, notas, horários e progresso do Prédio 3D
            &amp; Interland são salvos no arquivo{' '}
            <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-[11px] text-foreground">
              {DRIVE_DB_FILENAME}
            </code>{' '}
            diretamente na sua conta Google.
          </DialogDescription>
        </DialogHeader>

        <div className="max-h-[56vh] overflow-y-auto px-6 py-4 space-y-4">
          {/* Connection Status Card */}
          <div className="rounded-xl border border-border bg-muted/35 p-4 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="flex items-start gap-3 min-w-0">
                <div
                  className={cn(
                    'mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border',
                    hasToken
                      ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                      : 'border-border bg-card text-muted-foreground'
                  )}
                >
                  {hasToken ? (
                    <Cloud className="h-4 w-4" />
                  ) : (
                    <CloudOff className="h-4 w-4" />
                  )}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-foreground truncate">
                    {hasToken
                      ? googleEmail || 'Conta Google conectada'
                      : 'Google Drive ainda não conectado'}
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {hasToken
                      ? driveFile?.modifiedTime
                        ? `Última sincronização: ${new Date(
                            driveFile.modifiedTime
                          ).toLocaleString('pt-BR')}`
                        : 'Conectado — clique em Salvar para criar o banco inicial no Drive.'
                      : 'Conecte sua conta Google para manter seus dados na nuvem gratuitamente e acessá-los de qualquer dispositivo.'}
                  </p>
                </div>
              </div>

              {hasToken && (
                <div className="flex items-center gap-1.5 shrink-0">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => void refreshDriveStatus()}
                    disabled={syncing}
                    aria-label="Verificar arquivo no Google Drive"
                    className="h-8 w-8 text-muted-foreground hover:text-foreground"
                  >
                    <RefreshCw
                      className={cn('h-3.5 w-3.5', syncing && 'animate-spin')}
                    />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => void disconnectGoogleDrive()}
                    aria-label="Desconectar Google Drive"
                    className="h-8 w-8 text-muted-foreground hover:text-destructive"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                  </Button>
                </div>
              )}
            </div>

            {driveFile?.webViewLink && (
              <div className="flex items-center justify-between border-t border-border/70 pt-2.5 text-xs">
                <span className="text-muted-foreground truncate">
                  Arquivo ativo:{' '}
                  <span className="font-mono text-foreground">
                    {driveFile.name}
                  </span>
                </span>
                <a
                  href={driveFile.webViewLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-medium text-accent hover:underline shrink-0"
                >
                  <span>Abrir no Google Drive</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            )}

            {diff.hasChanges && (
              <div className="rounded-lg border border-amber-500/35 bg-amber-500/10 px-3 py-2 text-xs text-amber-900 dark:text-amber-200">
                <span className="font-semibold">
                  {hasToken
                    ? 'Alterações pendentes para o Google Drive: '
                    : 'Alterações locais detectadas nesta sessão: '}
                </span>
                <span>{diff.changedLabels.join(', ')}.</span>
              </div>
            )}

            {/* Primary Sync Actions */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 pt-1">
              {!hasToken ? (
                <GoogleSignInButton
                  onClick={() => void connectGoogleDrive()}
                  loading={authLoading}
                  label="Conectar conta Google Drive"
                  className="h-10"
                />
              ) : (
                <>
                  <Button
                    type="button"
                    onClick={requestSaveToDrive}
                    disabled={syncStatus === 'syncing'}
                    className="flex-1 h-10 bg-accent text-accent-foreground hover:bg-accent/90 gap-2 text-xs font-semibold"
                  >
                    <CloudUpload className="h-4 w-4" />
                    <span>
                      {driveFile
                        ? 'Salvar alterações no Google Drive'
                        : 'Criar banco no Google Drive'}
                    </span>
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={requestLoadFromDrive}
                    disabled={syncStatus === 'syncing'}
                    className="h-10 gap-2 text-xs font-medium"
                  >
                    <CloudDownload className="h-4 w-4" />
                    <span>Carregar do Drive</span>
                  </Button>
                </>
              )}
            </div>
          </div>

          {/* Live User Database Collections Breakdown */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-foreground">
                Coleções incluídas no banco dos usuários
              </h3>
              <span className="text-xs font-mono text-muted-foreground">
                {summary.totalRecords} registros · {summary.populatedCollections}{' '}
                coleções ativas
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {summary.collections.map((col, idx) => {
                const isChanged = diff.changedKeys.includes(col.key);
                const isLastOdd =
                  summary.collections.length % 2 === 1 &&
                  idx === summary.collections.length - 1;
                return (
                  <div
                    key={col.key}
                    className={cn(
                      'flex items-center justify-between gap-3 rounded-lg border px-3 py-2 text-left transition-colors',
                      isChanged
                        ? 'border-amber-500/40 bg-amber-500/5'
                        : 'border-border bg-card',
                      isLastOdd && 'sm:col-span-2'
                    )}
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-foreground truncate">
                        {col.label}
                      </p>
                      <p className="text-[11px] text-muted-foreground truncate">
                        {col.description}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="font-mono text-sm font-bold text-foreground tabular-nums">
                        {col.count}
                      </span>
                      <p className="text-[10px] text-muted-foreground">
                        {col.unitLabel}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Pinned Offline JSON Export / Import Footer */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-t border-border bg-muted/25 px-6 py-3.5">
          <p className="text-xs text-muted-foreground">
            Precisa de uma cópia offline ou migrar entre contas?
          </p>
          <div className="flex items-center gap-2 shrink-0">
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleFileChange}
              className="hidden"
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={exportLocalBackup}
              className="h-8 gap-1.5 text-xs bg-card"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Exportar JSON</span>
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => fileInputRef.current?.click()}
              className="h-8 gap-1.5 text-xs bg-card"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>Importar JSON</span>
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
