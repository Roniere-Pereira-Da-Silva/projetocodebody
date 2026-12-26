'use client';

import * as React from 'react';
import { Loader2 } from 'lucide-react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { cn } from '@/lib/utils';

interface GoogleSignInButtonProps {
  onClick: () => void;
  loading?: boolean;
  label?: string;
  className?: string;
}

export function GoogleSignInButton({
  onClick,
  loading = false,
  label = 'Entrar com o Google',
  className,
}: GoogleSignInButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={loading}
      className={cn(
        'inline-flex h-11 w-full items-center justify-center gap-3 rounded-lg border border-border bg-card px-4 text-sm font-medium text-foreground shadow-sm transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-60',
        className
      )}
    >
      {loading ? (
        <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
      ) : (
        <svg
          version="1.1"
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 48 48"
          className="h-[18px] w-[18px] shrink-0"
          aria-hidden="true"
        >
          <path
            fill="#EA4335"
            d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
          />
          <path
            fill="#4285F4"
            d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
          />
          <path
            fill="#FBBC05"
            d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
          />
          <path
            fill="#34A853"
            d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
          />
          <path fill="none" d="M0 0h48v48H0z" />
        </svg>
      )}
      <span>{loading ? 'Conectando ao Google...' : label}</span>
    </button>
  );
}

export interface WorkspaceConfirmAction {
  title: string;
  description: string;
  confirmLabel?: string;
  affectedSummary?: string;
  onConfirm: () => Promise<void> | void;
}

interface WorkspaceConfirmDialogProps {
  action: WorkspaceConfirmAction | null;
  onClose: () => void;
  busy?: boolean;
}

/**
 * Mandatory explicit confirmation dialog before any mutating Google Workspace API call.
 */
export function WorkspaceConfirmDialog({
  action,
  onClose,
  busy = false,
}: WorkspaceConfirmDialogProps) {
  return (
    <AlertDialog open={Boolean(action)} onOpenChange={(open) => !open && !busy && onClose()}>
      <AlertDialogContent className="rounded-xl border-border">
        <AlertDialogHeader>
          <AlertDialogTitle className="font-headline text-lg font-bold text-foreground">
            {action?.title}
          </AlertDialogTitle>
          <AlertDialogDescription className="text-sm text-muted-foreground space-y-2">
            <span className="block">{action?.description}</span>
            {action?.affectedSummary && (
              <span className="block rounded-lg border border-border bg-muted/50 px-3 py-2 text-xs text-foreground font-medium">
                {action.affectedSummary}
              </span>
            )}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={busy}>Cancelar</AlertDialogCancel>
          <AlertDialogAction
            disabled={busy}
            onClick={(e) => {
              e.preventDefault();
              if (action) {
                void action.onConfirm();
              }
            }}
            className="bg-accent text-accent-foreground hover:bg-accent/90"
          >
            {busy ? (
              <span className="inline-flex items-center gap-2">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Executando...
              </span>
            ) : (
              action?.confirmLabel || 'Confirmar ação'
            )}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
