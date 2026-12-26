'use client';

import * as React from 'react';
import {
  LayoutDashboard,
  CalendarDays,
  HelpCircle,
  Layers,
  Heart,
  CalendarClock,
  BrainCircuit,
  ClipboardCheck,
  Network,
  Puzzle,
  Sparkles,
  Search,
  Map,
  Building2,
  GraduationCap,
  CalendarRange,
  Gamepad2,
  Chrome,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarGroupContent,
  useSidebar,
} from '@/components/ui/sidebar';
import type { User } from '@/lib/types';
import { cn } from '@/lib/utils';
import { Logo } from '@/components/logo';

type AppSidebarProps = {
  user: User | null;
};

const ROLE_LABELS: Record<User['role'], string> = {
  admin: 'Administração',
  teacher: 'Docente',
  student: 'Estudante',
};

export function AppSidebar({ user }: AppSidebarProps) {
  const pathname = usePathname();
  const { state } = useSidebar();
  const side = user?.preferences?.sidebarPosition || 'left';

  const navLinks = React.useMemo(() => {
    if (!user) return [];

    if (user.role === 'student') {
      return [
        {
          group: 'Meu Espaço',
          items: [
            {
              href: '/dashboard/my-building',
              label: 'Meu Prédio 3D',
              icon: Building2,
            },
            {
              href: '/dashboard/activities',
              label: 'Minhas Atividades',
              icon: Sparkles,
            },
            {
              href: '/dashboard/interland',
              label: 'Interland',
              icon: Gamepad2,
            },
            {
              href: '/dashboard/daily-questions',
              label: 'Atividade do Dia',
              icon: HelpCircle,
            },
            {
              href: '/dashboard/extension',
              label: 'Extensão Google',
              icon: Chrome,
            },
          ],
        },
      ];
    }

    return [
      {
        group: 'Gestão',
        items: [
          { href: '/dashboard', label: 'Painel Principal', icon: LayoutDashboard },
          {
            href: '/dashboard/timetable',
            label: 'Central de Horários',
            icon: CalendarRange,
          },
          {
            href: '/dashboard/gemini',
            label: 'Gemini & Antigravity',
            icon: Sparkles,
          },
          ...(user.role === 'admin' && user.accountType === 'organization'
            ? [
                {
                  href: '/dashboard/organizations',
                  label: 'Minha Unidade',
                  icon: Building2,
                },
              ]
            : []),
          ...(user.role === 'admin' || user.accountType === 'individual'
            ? [
                {
                  href: '/dashboard/classes-overview',
                  label: 'Situação das Turmas',
                  icon: Search,
                },
              ]
            : []),
        ],
      },
      {
        group: 'Pedagógico',
        items: [
          {
            href: '/dashboard/schedule',
            label: 'Agenda de Aulas',
            icon: CalendarDays,
          },
          {
            href: '/dashboard/daily-questions',
            label: 'Atividade do Dia',
            icon: HelpCircle,
          },
          {
            href: '/dashboard/activities-management',
            label: 'Banco de Atividades',
            icon: Layers,
          },
          {
            href: '/dashboard/course-structure',
            label: 'Estrutura Curricular',
            icon: Network,
          },
          {
            href: '/dashboard/interland',
            label: 'Interland',
            icon: Gamepad2,
          },
        ],
      },
      {
        group: 'Avaliação',
        items: [
          {
            href: '/dashboard/grades',
            label: 'Boletim de Notas',
            icon: GraduationCap,
          },
          {
            href: '/dashboard/performance',
            label: 'Desempenho Geral',
            icon: BrainCircuit,
          },
          {
            href: '/dashboard/competencies',
            label: 'Mapa de Competências',
            icon: Map,
          },
          {
            href: '/dashboard/social-reality',
            label: 'Realidade Social',
            icon: Heart,
          },
        ],
      },
      {
        group: 'Operacional',
        items: [
          {
            href: '/dashboard/bookings',
            label: 'Reserva de Recursos',
            icon: CalendarClock,
          },
          {
            href: '/dashboard/kanban',
            label: 'Fluxo de Trabalho',
            icon: ClipboardCheck,
          },
          {
            href: '/dashboard/integrations',
            label: 'Google & Integrações',
            icon: Puzzle,
          },
          {
            href: '/dashboard/extension',
            label: 'Extensão Google',
            icon: Chrome,
          },
        ],
      },
    ];
  }, [user]);

  return (
    <Sidebar
      side={side}
      collapsible="icon"
      className="border-r border-sidebar-border bg-sidebar"
    >
      <SidebarHeader className="h-16 flex items-center justify-center px-4 border-b border-sidebar-border">
        <Link
          href="/dashboard"
          className="flex w-full items-center gap-3 overflow-hidden"
        >
          <Logo className="h-8 w-8 shrink-0" />
          {state === 'expanded' && (
            <span className="font-headline text-base font-bold tracking-tight text-foreground truncate">
              Codebody
            </span>
          )}
        </Link>
      </SidebarHeader>

      <SidebarContent className="px-2 py-3">
        {navLinks.map((group) => (
          <SidebarGroup key={group.group} className="py-1.5">
            <SidebarGroupLabel className="px-2.5 text-[11px] font-medium text-muted-foreground/80">
              {group.group}
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu className="gap-0.5">
                {group.items.map((item) => {
                  const normalizedPath = pathname.replace(/\/+$/, '') || '/';
                  const active =
                    normalizedPath === item.href ||
                    (normalizedPath.startsWith(`${item.href}/`) &&
                      item.href !== '/dashboard');
                  return (
                    <SidebarMenuItem key={item.href}>
                      <SidebarMenuButton
                        asChild
                        isActive={active}
                        tooltip={item.label}
                        className={cn(
                          'h-9 rounded-lg px-2.5 text-sm font-medium transition-colors',
                          active
                            ? 'bg-accent/10 text-accent font-semibold hover:bg-accent/15 hover:text-accent'
                            : 'text-sidebar-foreground hover:bg-sidebar-accent hover:text-foreground'
                        )}
                      >
                        <Link href={item.href}>
                          <item.icon
                            className={cn(
                              'h-4 w-4 shrink-0',
                              active ? 'text-accent' : 'text-muted-foreground'
                            )}
                          />
                          <span className="truncate">{item.label}</span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>

      {state === 'expanded' && user && (
        <SidebarFooter className="p-3 border-t border-sidebar-border">
          <div className="rounded-lg bg-muted/50 px-3 py-2.5">
            <p className="text-xs font-semibold text-foreground truncate">
              {user.schoolName || 'Ambiente Individual'}
            </p>
            <p className="text-[11px] text-muted-foreground mt-0.5">
              {ROLE_LABELS[user.role]}
            </p>
          </div>
        </SidebarFooter>
      )}
    </Sidebar>
  );
}
