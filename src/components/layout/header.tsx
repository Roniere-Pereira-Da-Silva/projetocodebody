'use client';

import { useEffect, useState, useMemo } from 'react';
import {
  LogOut,
  Settings,
  MessageSquare,
  Search,
  ChevronRight,
  ArrowUpRight,
} from 'lucide-react';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import type { ClassData, User } from '@/lib/types';
import { ProfileSettingsDialog } from './profile-settings-dialog';
import useLocalStorage from '@/hooks/use-local-storage';
import { mockClasses, mockUsers } from '@/lib/data';
import { useToast } from '@/hooks/use-toast';
import { ThemeToggle } from './theme-toggle';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { Input } from '@/components/ui/input';
import {
  buildSearchResults,
  getRouteBreadcrumb,
} from '@/lib/dashboard-metrics';
import { DriveDatabaseHeaderButton } from '@/components/google/drive-database-dialog';

const ROLE_LABELS: Record<User['role'], string> = {
  admin: 'Administrador',
  teacher: 'Professor',
  student: 'Estudante',
};

export function Header() {
  const [currentUser, setCurrentUser] = useLocalStorage<User | null>(
    'currentUser',
    null
  );
  const [users, setUsers] = useLocalStorage<User[]>('users', mockUsers);
  const [classes] = useLocalStorage<ClassData[]>('classes', mockClasses);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const router = useRouter();
  const pathname = usePathname();
  const { toast } = useToast();

  useEffect(() => {
    if (currentUser?.preferences?.accentColor) {
      document.documentElement.setAttribute(
        'data-accent',
        currentUser.preferences.accentColor
      );
    } else {
      document.documentElement.removeAttribute('data-accent');
    }
  }, [currentUser]);

  // Wire real Cmd+K / Ctrl+K shortcut for quick navigation
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setIsSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const breadcrumb = useMemo(
    () => getRouteBreadcrumb(pathname || '/dashboard'),
    [pathname]
  );

  const searchResults = useMemo(
    () => buildSearchResults(searchQuery, currentUser, classes),
    [searchQuery, currentUser, classes]
  );

  const getInitials = (name: string | undefined) => {
    if (!name) return 'U';
    const parts = name.split(' ').filter(Boolean);
    if (parts.length > 1) {
      return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    }
    return name.substring(0, 2).toUpperCase();
  };

  const handleLogout = () => {
    localStorage.removeItem('currentUser');
    router.push('/');
  };

  const handleUpdateUser = (updatedUser: User) => {
    setCurrentUser(updatedUser);
    setUsers((prevUsers) =>
      prevUsers.map((u) => (u.id === updatedUser.id ? updatedUser : u))
    );

    toast({
      title: 'Preferências salvas',
      description: 'Seu perfil e ajustes de interface foram atualizados.',
    });
    setIsSettingsOpen(false);
  };

  const handleSelectResult = (href: string) => {
    setIsSearchOpen(false);
    setSearchQuery('');
    router.push(href);
  };

  return (
    <>
      <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-border bg-card/90 backdrop-blur-md px-4 sm:px-6">
        {/* Left: Sidebar trigger + Contextual Breadcrumb */}
        <div className="flex items-center gap-3 min-w-0">
          <SidebarTrigger
            className="h-9 w-9 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted shrink-0"
            aria-label="Alternar barra lateral"
          />
          <nav
            aria-label="Localização atual"
            className="hidden sm:flex items-center gap-1.5 text-sm min-w-0"
          >
            <span className="text-muted-foreground truncate">
              {breadcrumb.section}
            </span>
            <ChevronRight className="h-3.5 w-3.5 text-muted-foreground/60 shrink-0" />
            <span className="font-medium text-foreground truncate">
              {breadcrumb.title}
            </span>
          </nav>
        </div>

        {/* Right: Quick Search + Chat + Theme + Account */}
        <div className="flex items-center gap-2 shrink-0">
          <Button
            type="button"
            variant="outline"
            onClick={() => setIsSearchOpen(true)}
            className="hidden md:flex h-9 w-64 justify-between rounded-lg border-border bg-muted/40 px-3 text-xs text-muted-foreground hover:bg-muted/80 hover:text-foreground font-normal"
          >
            <span className="flex items-center gap-2 truncate">
              <Search className="h-3.5 w-3.5 shrink-0" />
              <span>Buscar turmas ou páginas...</span>
            </span>
            <kbd className="pointer-events-none inline-flex h-5 select-none items-center rounded border border-border bg-background px-1.5 font-mono text-[10px] font-medium text-muted-foreground">
              ⌘K
            </kbd>
          </Button>

          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => setIsSearchOpen(true)}
            className="md:hidden h-9 w-9 rounded-lg text-muted-foreground hover:text-foreground"
            aria-label="Busca rápida"
          >
            <Search className="h-4 w-4" />
          </Button>

          <DriveDatabaseHeaderButton />

          <Button
            asChild
            variant="ghost"
            size="icon"
            className="h-9 w-9 rounded-lg text-muted-foreground hover:text-foreground"
          >
            <Link href="/dashboard/chat" aria-label="Abrir mensagens">
              <MessageSquare className="h-4 w-4" />
            </Link>
          </Button>

          <ThemeToggle />

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                className="flex items-center gap-2.5 h-10 pl-1.5 pr-2.5 rounded-lg hover:bg-muted"
              >
                <Avatar className="h-8 w-8 border border-border">
                  <AvatarImage
                    src={currentUser?.avatar}
                    alt={currentUser?.name || 'Usuário'}
                  />
                  <AvatarFallback className="bg-muted text-xs font-semibold text-foreground">
                    {getInitials(currentUser?.name)}
                  </AvatarFallback>
                </Avatar>
                <div className="hidden lg:flex flex-col items-start text-left leading-tight">
                  <span className="text-xs font-semibold text-foreground truncate max-w-[140px]">
                    {currentUser?.name}
                  </span>
                  <span className="text-[11px] text-muted-foreground">
                    {currentUser ? ROLE_LABELS[currentUser.role] : ''}
                  </span>
                </div>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56 rounded-xl">
              <DropdownMenuLabel className="font-semibold">
                Minha Conta
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onSelect={() => setIsSettingsOpen(true)}
                className="gap-2 cursor-pointer"
              >
                <Settings className="h-4 w-4 text-muted-foreground" />
                <span>Configurações</span>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onSelect={handleLogout}
                className="gap-2 text-destructive focus:bg-destructive/10 focus:text-destructive cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
                <span>Sair da sessão</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>

      {/* Functional Quick-Search Command Dialog */}
      <Dialog open={isSearchOpen} onOpenChange={setIsSearchOpen}>
        <DialogContent className="sm:max-w-lg p-0 gap-0 overflow-hidden rounded-xl border-border">
          <DialogHeader className="sr-only">
            <DialogTitle>Busca rápida</DialogTitle>
            <DialogDescription>
              Pesquise turmas e páginas do sistema.
            </DialogDescription>
          </DialogHeader>
          <div className="flex items-center border-b border-border px-4">
            <Search className="h-4 w-4 text-muted-foreground shrink-0" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Digite o nome de uma turma ou página..."
              autoFocus
              className="h-12 border-0 bg-transparent shadow-none focus-visible:ring-0 text-sm"
            />
          </div>
          <div className="max-h-80 overflow-y-auto p-2">
            {searchResults.length > 0 ? (
              <ul className="space-y-0.5">
                {searchResults.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => handleSelectResult(item.href)}
                      className="flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <div className="min-w-0 pr-3">
                        <p className="text-sm font-medium text-foreground truncate">
                          {item.label}
                        </p>
                        <p className="text-xs text-muted-foreground truncate">
                          {item.category} · {item.description}
                        </p>
                      </div>
                      <ArrowUpRight className="h-4 w-4 text-muted-foreground shrink-0" />
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="py-10 text-center text-sm text-muted-foreground">
                Nenhum resultado encontrado para &ldquo;{searchQuery}&rdquo;.
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {currentUser && (
        <ProfileSettingsDialog
          isOpen={isSettingsOpen}
          onOpenChange={setIsSettingsOpen}
          user={currentUser}
          onUpdateUser={handleUpdateUser}
        />
      )}
    </>
  );
}
