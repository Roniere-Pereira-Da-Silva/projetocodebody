'use client';

import * as React from 'react';
import {
  applyCodebodyDatabaseSnapshot,
  collectCodebodyDatabaseSnapshot,
  diffDatabaseSnapshots,
  DRIVE_DB_FILENAME,
  findDriveDatabaseFile,
  isValidCodebodySnapshot,
  loadDatabaseFromDrive,
  saveDatabaseToDrive,
  summarizeDatabaseSnapshot,
  type CodebodyDatabaseSnapshot,
  type DatabaseDiff,
  type DatabaseSummary,
  type DriveFileMeta,
} from '@/lib/google-drive-db';
import {
  getWorkspaceAccessToken,
  initWorkspaceAuth,
  signInWithGoogleWorkspace,
  signOutGoogleWorkspace,
  subscribeWorkspaceAuth,
} from '@/lib/google-workspace';
import {
  WorkspaceConfirmDialog,
  type WorkspaceConfirmAction,
} from '@/components/google/google-signin-button';
import { useToast } from '@/hooks/use-toast';

export type DriveSyncStatus =
  | 'disconnected'
  | 'syncing'
  | 'no-remote-file'
  | 'pending'
  | 'synced';

// Strictly in-memory handoff between login/signup Drive restore and Dashboard provider (never stores tokens).
let inMemorySyncedHandoff: {
  file: DriveFileMeta;
  snapshot: CodebodyDatabaseSnapshot;
} | null = null;

export function setInitialSyncedDriveState(
  file: DriveFileMeta,
  snapshot: CodebodyDatabaseSnapshot
) {
  inMemorySyncedHandoff = { file, snapshot };
}

interface DriveDatabaseContextValue {
  googleEmail: string | null;
  hasToken: boolean;
  authLoading: boolean;
  syncing: boolean;
  syncStatus: DriveSyncStatus;
  driveFile: DriveFileMeta | null;
  summary: DatabaseSummary;
  diff: DatabaseDiff;
  isDialogOpen: boolean;
  setDialogOpen: (open: boolean) => void;
  openDialog: () => void;
  connectGoogleDrive: () => Promise<void>;
  disconnectGoogleDrive: () => Promise<void>;
  refreshDriveStatus: () => Promise<void>;
  requestSaveToDrive: () => void;
  requestLoadFromDrive: () => void;
  exportLocalBackup: () => void;
  importLocalBackup: (file: File) => Promise<void>;
}

const DriveDatabaseContext =
  React.createContext<DriveDatabaseContextValue | null>(null);

export function DriveDatabaseProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const { toast } = useToast();

  const [googleEmail, setGoogleEmail] = React.useState<string | null>(null);
  const [hasToken, setHasToken] = React.useState(false);
  const [authLoading, setAuthLoading] = React.useState(false);
  const [syncing, setSyncing] = React.useState(false);
  const [isDialogOpen, setDialogOpen] = React.useState(false);

  const [driveFile, setDriveFile] = React.useState<DriveFileMeta | null>(
    () => inMemorySyncedHandoff?.file ?? null
  );
  const [syncedSnapshot, setSyncedSnapshot] =
    React.useState<CodebodyDatabaseSnapshot | null>(
      () => inMemorySyncedHandoff?.snapshot ?? null
    );
  const [baselineSnapshot, setBaselineSnapshot] =
    React.useState<CodebodyDatabaseSnapshot | null>(null);
  const [localSnapshot, setLocalSnapshot] =
    React.useState<CodebodyDatabaseSnapshot | null>(null);

  const [confirmAction, setConfirmAction] =
    React.useState<WorkspaceConfirmAction | null>(null);
  const [confirmBusy, setConfirmBusy] = React.useState(false);

  const refreshLocalSnapshot = React.useCallback(() => {
    const current = collectCodebodyDatabaseSnapshot(googleEmail || undefined);
    setLocalSnapshot(current);
    setBaselineSnapshot((prev) => prev ?? current);
  }, [googleEmail]);

  // Initial local snapshot + live listener for every local DB mutation across all pages
  React.useEffect(() => {
    refreshLocalSnapshot();

    const onLocalChange = () => {
      refreshLocalSnapshot();
    };

    window.addEventListener('local-storage-update', onLocalChange);
    window.addEventListener('db-update', onLocalChange);
    window.addEventListener('storage', onLocalChange);

    return () => {
      window.removeEventListener('local-storage-update', onLocalChange);
      window.removeEventListener('db-update', onLocalChange);
      window.removeEventListener('storage', onLocalChange);
    };
  }, [refreshLocalSnapshot]);

  // Subscribe to Google Workspace Auth state
  React.useEffect(() => {
    const unsubAuth = initWorkspaceAuth();
    const unsubState = subscribeWorkspaceAuth(({ user, hasToken: ready }) => {
      setGoogleEmail(user?.email || null);
      setHasToken(ready);
      if (!ready) {
        setDriveFile(null);
        setSyncedSnapshot(null);
      }
    });

    return () => {
      unsubAuth();
      unsubState();
    };
  }, []);

  const refreshDriveStatus = React.useCallback(async () => {
    const token = await getWorkspaceAccessToken();
    if (!token) return;
    setSyncing(true);
    try {
      const meta = await findDriveDatabaseFile(token);
      setDriveFile(meta);
      if (meta && !syncedSnapshot) {
        const loaded = await loadDatabaseFromDrive(token);
        if (loaded && isValidCodebodySnapshot(loaded.snapshot)) {
          setSyncedSnapshot(loaded.snapshot);
          setDriveFile(loaded.file);
        }
      }
    } catch {
      // Ignore silent status check errors; explicit actions surface errors via toast.
    } finally {
      setSyncing(false);
    }
  }, [syncedSnapshot]);

  // Check remote Drive metadata automatically (read-only) once token is active
  React.useEffect(() => {
    if (hasToken) {
      void refreshDriveStatus();
    }
  }, [hasToken, refreshDriveStatus]);

  const ensureToken = React.useCallback(async (): Promise<string | null> => {
    const existing = await getWorkspaceAccessToken();
    if (existing) return existing;
    const result = await signInWithGoogleWorkspace();
    return result.accessToken;
  }, []);

  const connectGoogleDrive = React.useCallback(async () => {
    setAuthLoading(true);
    try {
      const { user, accessToken } = await signInWithGoogleWorkspace();
      setGoogleEmail(user.email || null);
      setHasToken(true);

      // Read-only lookup to check if the user already has a database file in Google Drive
      const existing = await findDriveDatabaseFile(accessToken);
      setDriveFile(existing);

      if (existing) {
        const loaded = await loadDatabaseFromDrive(accessToken);
        if (loaded && isValidCodebodySnapshot(loaded.snapshot)) {
          setSyncedSnapshot(loaded.snapshot);
          setDriveFile(loaded.file);
        }
        toast({
          title: 'Google Drive conectado',
          description: `Encontramos seu banco "${DRIVE_DB_FILENAME}" na conta ${user.email || 'Google'}. Você pode restaurar ou atualizar seus dados.`,
        });
      } else {
        toast({
          title: 'Google Drive conectado',
          description: `Conectado como ${user.email || user.displayName}. Clique em "Salvar no Google Drive" para criar seu banco inicial.`,
        });
      }
    } catch (err: unknown) {
      toast({
        title: 'Não foi possível conectar ao Google Drive',
        description:
          err instanceof Error
            ? err.message
            : 'Verifique se os popups estão liberados no navegador.',
        variant: 'destructive',
      });
    } finally {
      setAuthLoading(false);
    }
  }, [toast]);

  const disconnectGoogleDrive = React.useCallback(async () => {
    await signOutGoogleWorkspace();
    inMemorySyncedHandoff = null;
    setDriveFile(null);
    setSyncedSnapshot(null);
    toast({
      title: 'Google Drive desconectado',
      description: 'Os dados continuam preservados localmente neste navegador.',
    });
  }, [toast]);

  const summary = React.useMemo(
    () => summarizeDatabaseSnapshot(localSnapshot),
    [localSnapshot]
  );

  const referenceSnapshot = hasToken ? syncedSnapshot : baselineSnapshot;
  const diff = React.useMemo(
    () => diffDatabaseSnapshots(localSnapshot, referenceSnapshot),
    [localSnapshot, referenceSnapshot]
  );

  const syncStatus: DriveSyncStatus = React.useMemo(() => {
    if (syncing || confirmBusy) return 'syncing';
    if (!hasToken) return 'disconnected';
    if (!driveFile) return 'no-remote-file';
    if (diff.hasChanges) return 'pending';
    return 'synced';
  }, [syncing, confirmBusy, hasToken, driveFile, diff.hasChanges]);

  const requestSaveToDrive = React.useCallback(() => {
    const latestSnapshot = collectCodebodyDatabaseSnapshot(
      googleEmail || undefined
    );
    const latestSummary = summarizeDatabaseSnapshot(latestSnapshot);
    const latestDiff = diffDatabaseSnapshots(latestSnapshot, syncedSnapshot);

    const changedText =
      latestDiff.hasChanges && syncedSnapshot
        ? `Alterações pendentes: ${latestDiff.changedLabels.join(', ')}.`
        : `${latestSummary.populatedCollections} coleções · ${latestSummary.totalRecords} registros prontos para sincronizar.`;

    setConfirmAction({
      title: driveFile
        ? 'Atualizar banco de dados no Google Drive?'
        : 'Criar banco de dados no Google Drive?',
      description: `Todos os dados dos usuários, turmas, notas, horários, Prédio 3D e Interland serão gravados em "${DRIVE_DB_FILENAME}" na sua conta do Google Drive.`,
      affectedSummary: `${driveFile ? 'Atualizará o arquivo existente' : 'Criará o novo arquivo'} ${DRIVE_DB_FILENAME}${googleEmail ? ` (${googleEmail})` : ''}. ${changedText}`,
      confirmLabel: 'Salvar no Google Drive',
      onConfirm: async () => {
        setConfirmBusy(true);
        try {
          const token = await ensureToken();
          if (!token) return;
          const freshSnapshot = collectCodebodyDatabaseSnapshot(
            googleEmail || undefined
          );
          const saved = await saveDatabaseToDrive(token, freshSnapshot);
          setDriveFile(saved);
          setSyncedSnapshot(freshSnapshot);
          setLocalSnapshot(freshSnapshot);
          inMemorySyncedHandoff = { file: saved, snapshot: freshSnapshot };
          toast({
            title: 'Banco salvo no Google Drive',
            description: `Arquivo ${saved.name} sincronizado com ${latestSummary.totalRecords} registros.`,
          });
          setConfirmAction(null);
        } catch (err: unknown) {
          toast({
            title: 'Erro ao salvar no Google Drive',
            description:
              err instanceof Error
                ? err.message
                : 'Verifique a conexão e tente novamente.',
            variant: 'destructive',
          });
        } finally {
          setConfirmBusy(false);
        }
      },
    });
  }, [driveFile, ensureToken, googleEmail, syncedSnapshot, toast]);

  const requestLoadFromDrive = React.useCallback(() => {
    setConfirmAction({
      title: 'Carregar banco de dados do Google Drive?',
      description: `O conteúdo de "${DRIVE_DB_FILENAME}" salvo no seu Google Drive substituirá os dados locais atuais deste navegador.`,
      affectedSummary:
        'Usuários, escolas, turmas, notas, horários, metas e progresso do Prédio 3D & Interland serão restaurados imediatamente.',
      confirmLabel: 'Carregar do Google Drive',
      onConfirm: async () => {
        setConfirmBusy(true);
        try {
          const token = await ensureToken();
          if (!token) return;
          const loaded = await loadDatabaseFromDrive(token);
          if (!loaded) {
            toast({
              title: 'Nenhum banco encontrado no Google Drive',
              description: `Salve primeiro o arquivo ${DRIVE_DB_FILENAME} para poder restaurá-lo.`,
            });
            setConfirmAction(null);
            return;
          }
          if (!isValidCodebodySnapshot(loaded.snapshot)) {
            toast({
              title: 'Arquivo de banco inválido',
              description: `O arquivo ${DRIVE_DB_FILENAME} no Drive não possui uma estrutura válida do Codebody.`,
              variant: 'destructive',
            });
            setConfirmAction(null);
            return;
          }

          const restoredCount = applyCodebodyDatabaseSnapshot(loaded.snapshot);
          setDriveFile(loaded.file);
          setSyncedSnapshot(loaded.snapshot);
          const fresh = collectCodebodyDatabaseSnapshot(
            googleEmail || undefined
          );
          setLocalSnapshot(fresh);
          inMemorySyncedHandoff = { file: loaded.file, snapshot: fresh };

          toast({
            title: 'Banco restaurado do Google Drive',
            description: `${restoredCount} coleção(ões) atualizada(s) em tempo real.`,
          });
          setConfirmAction(null);
        } catch (err: unknown) {
          toast({
            title: 'Erro ao carregar do Google Drive',
            description:
              err instanceof Error
                ? err.message
                : 'Verifique a conexão e tente novamente.',
            variant: 'destructive',
          });
        } finally {
          setConfirmBusy(false);
        }
      },
    });
  }, [ensureToken, googleEmail, toast]);

  const exportLocalBackup = React.useCallback(() => {
    const snapshot = collectCodebodyDatabaseSnapshot(googleEmail || undefined);
    const blob = new Blob([JSON.stringify(snapshot, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = DRIVE_DB_FILENAME;
    link.click();
    URL.revokeObjectURL(url);
    toast({
      title: 'Cópia local exportada',
      description: `Arquivo ${DRIVE_DB_FILENAME} salvo no seu computador.`,
    });
  }, [googleEmail, toast]);

  const importLocalBackup = React.useCallback(
    async (file: File) => {
      try {
        const rawText = await file.text();
        const parsed = JSON.parse(rawText) as unknown;
        if (!isValidCodebodySnapshot(parsed)) {
          toast({
            title: 'Arquivo inválido',
            description:
              'Selecione um arquivo JSON exportado pelo banco do Codebody.',
            variant: 'destructive',
          });
          return;
        }

        const fileSummary = summarizeDatabaseSnapshot(parsed);
        setConfirmAction({
          title: 'Importar banco de dados local?',
          description: `Os dados do arquivo "${file.name}" irão substituir os dados locais deste navegador.`,
          affectedSummary: `${fileSummary.populatedCollections} coleções · ${fileSummary.totalRecords} registros serão restaurados.`,
          confirmLabel: 'Importar dados',
          onConfirm: () => {
            const count = applyCodebodyDatabaseSnapshot(parsed);
            refreshLocalSnapshot();
            toast({
              title: 'Banco local importado',
              description: `${count} coleção(ões) restaurada(s) com sucesso.`,
            });
            setConfirmAction(null);
          },
        });
      } catch {
        toast({
          title: 'Não foi possível ler o arquivo',
          description: 'Verifique se o arquivo selecionado é um JSON válido.',
          variant: 'destructive',
        });
      }
    },
    [refreshLocalSnapshot, toast]
  );

  const value = React.useMemo<DriveDatabaseContextValue>(
    () => ({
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
      openDialog: () => setDialogOpen(true),
      connectGoogleDrive,
      disconnectGoogleDrive,
      refreshDriveStatus,
      requestSaveToDrive,
      requestLoadFromDrive,
      exportLocalBackup,
      importLocalBackup,
    }),
    [
      googleEmail,
      hasToken,
      authLoading,
      syncing,
      syncStatus,
      driveFile,
      summary,
      diff,
      isDialogOpen,
      connectGoogleDrive,
      disconnectGoogleDrive,
      refreshDriveStatus,
      requestSaveToDrive,
      requestLoadFromDrive,
      exportLocalBackup,
      importLocalBackup,
    ]
  );

  return (
    <DriveDatabaseContext.Provider value={value}>
      {children}
      <WorkspaceConfirmDialog
        action={confirmAction}
        onClose={() => setConfirmAction(null)}
        busy={confirmBusy}
      />
    </DriveDatabaseContext.Provider>
  );
}

export function useDriveDatabase(): DriveDatabaseContextValue {
  const ctx = React.useContext(DriveDatabaseContext);
  if (!ctx) {
    throw new Error(
      'useDriveDatabase must be used inside a DriveDatabaseProvider.'
    );
  }
  return ctx;
}
