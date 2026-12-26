'use client';

import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { User } from '@/lib/types';
import { Avatar, AvatarFallback, AvatarImage } from '../ui/avatar';
import { Camera, Check, Database } from 'lucide-react';
import { RadioGroup, RadioGroupItem } from '../ui/radio-group';
import { cn } from '@/lib/utils';

type ProfileSettingsDialogProps = {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  user: User;
  onUpdateUser: (updatedUser: User) => void;
};

const accentColors = [
  { id: 'blue', label: 'Azul', swatch: 'bg-blue-600' },
  { id: 'violet', label: 'Índigo', swatch: 'bg-violet-600' },
  { id: 'green', label: 'Esmeralda', swatch: 'bg-emerald-600' },
  { id: 'orange', label: 'Âmbar', swatch: 'bg-orange-600' },
  { id: 'pink', label: 'Rubi', swatch: 'bg-rose-600' },
] as const;

export function ProfileSettingsDialog({
  isOpen,
  onOpenChange,
  user,
  onUpdateUser,
}: ProfileSettingsDialogProps) {
  const [name, setName] = useState(user.name);
  const [preview, setPreview] = useState<string | null>(null);
  const [sidebarPosition, setSidebarPosition] = useState<'left' | 'right'>(
    user.preferences?.sidebarPosition || 'left'
  );
  const [accentColor, setAccentColor] = useState<string>(
    user.preferences?.accentColor || 'blue'
  );

  useEffect(() => {
    if (isOpen) {
      setName(user.name);
      setPreview(null);
      setSidebarPosition(user.preferences?.sidebarPosition || 'left');
      setAccentColor(user.preferences?.accentColor || 'blue');
    }
  }, [isOpen, user]);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSave = () => {
    onUpdateUser({
      ...user,
      name,
      avatar: preview || user.avatar,
      preferences: {
        ...user.preferences,
        sidebarPosition,
        accentColor: accentColor as User['preferences'] extends {
          accentColor?: infer T;
        }
          ? T
          : never,
      },
    });
  };

  const getInitials = (nameStr: string) => {
    if (!nameStr) return 'U';
    const parts = nameStr.split(' ').filter(Boolean);
    if (parts.length > 1) {
      return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    }
    return nameStr.substring(0, 2).toUpperCase();
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[520px] rounded-xl p-6 max-h-[90vh] overflow-y-auto border-border">
        <DialogHeader>
          <DialogTitle className="font-headline text-xl font-bold tracking-tight">
            Configurações da conta
          </DialogTitle>
          <DialogDescription>
            Personalize seu perfil, posição do menu e cor de destaque.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Profile */}
          <section className="flex items-center gap-5">
            <div className="relative">
              <Avatar className="h-20 w-20 border border-border">
                <AvatarImage src={preview || user.avatar} alt={name} />
                <AvatarFallback className="text-xl font-semibold">
                  {getInitials(name)}
                </AvatarFallback>
              </Avatar>
              <Label
                htmlFor="avatar-upload"
                className="absolute -bottom-1 -right-1 flex h-8 w-8 items-center justify-center rounded-full bg-primary text-primary-foreground cursor-pointer shadow-sm hover:opacity-90 transition-opacity"
                title="Alterar foto de perfil"
              >
                <Camera className="h-4 w-4" />
                <Input
                  id="avatar-upload"
                  type="file"
                  className="hidden"
                  accept="image/*"
                  onChange={handleFileChange}
                />
              </Label>
            </div>
            <div className="flex-1 space-y-1.5">
              <Label
                htmlFor="display-name"
                className="text-sm font-medium text-foreground"
              >
                Nome de exibição
              </Label>
              <Input
                id="display-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="h-10 bg-background border-input"
              />
            </div>
          </section>

          {/* Sidebar Position */}
          <section className="space-y-3 pt-4 border-t border-border">
            <Label className="text-sm font-medium text-foreground">
              Posição do menu lateral
            </Label>
            <RadioGroup
              value={sidebarPosition}
              onValueChange={(val: 'left' | 'right') => setSidebarPosition(val)}
              className="grid grid-cols-2 gap-3"
            >
              <Label
                className={cn(
                  'flex flex-col items-center gap-2.5 p-4 border rounded-xl cursor-pointer transition-colors',
                  sidebarPosition === 'left'
                    ? 'border-accent bg-accent/5'
                    : 'border-border hover:bg-muted/50'
                )}
              >
                <RadioGroupItem value="left" className="sr-only" />
                <div className="w-full h-10 bg-muted rounded-md flex overflow-hidden border border-border/60">
                  <div className="w-1/4 bg-accent/30 border-r border-border" />
                  <div className="flex-1" />
                </div>
                <span className="text-xs font-medium">Esquerda</span>
              </Label>
              <Label
                className={cn(
                  'flex flex-col items-center gap-2.5 p-4 border rounded-xl cursor-pointer transition-colors',
                  sidebarPosition === 'right'
                    ? 'border-accent bg-accent/5'
                    : 'border-border hover:bg-muted/50'
                )}
              >
                <RadioGroupItem value="right" className="sr-only" />
                <div className="w-full h-10 bg-muted rounded-md flex overflow-hidden border border-border/60">
                  <div className="flex-1" />
                  <div className="w-1/4 bg-accent/30 border-l border-border" />
                </div>
                <span className="text-xs font-medium">Direita</span>
              </Label>
            </RadioGroup>
          </section>

          {/* Accent Color */}
          <section className="space-y-3 pt-4 border-t border-border">
            <Label className="text-sm font-medium text-foreground">
              Cor de destaque
            </Label>
            <div className="flex flex-wrap gap-3">
              {accentColors.map((color) => (
                <button
                  key={color.id}
                  type="button"
                  onClick={() => setAccentColor(color.id)}
                  aria-label={`Cor de destaque ${color.label}`}
                  className={cn(
                    'flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium transition-colors',
                    accentColor === color.id
                      ? 'border-foreground bg-muted text-foreground'
                      : 'border-border bg-card text-muted-foreground hover:text-foreground'
                  )}
                >
                  <span
                    className={cn(
                      'h-4 w-4 rounded-full flex items-center justify-center',
                      color.swatch
                    )}
                  >
                    {accentColor === color.id && (
                      <Check className="h-2.5 w-2.5 text-white" />
                    )}
                  </span>
                  <span>{color.label}</span>
                </button>
              ))}
            </div>
          </section>

          {/* Storage Note */}
          <section className="pt-4 border-t border-border">
            <div className="rounded-lg border border-border bg-muted/40 p-4 flex gap-3 items-start">
              <Database className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
              <div className="space-y-1">
                <p className="text-xs font-semibold text-foreground">
                  Sincronização de dados
                </p>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Os dados atuais são persistidos localmente no navegador. Para
                  sincronização em nuvem, configure as credenciais do Supabase
                  no ambiente do servidor.
                </p>
              </div>
            </div>
          </section>
        </div>

        <DialogFooter className="border-t border-border pt-4 gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button
            onClick={handleSave}
            className="bg-accent text-accent-foreground hover:bg-accent/90"
          >
            Salvar alterações
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
