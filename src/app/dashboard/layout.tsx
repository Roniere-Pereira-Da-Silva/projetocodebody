
'use client';

import { useEffect, useState } from 'react';
import { SidebarProvider, SidebarInset } from '@/components/ui/sidebar';
import { AppSidebar } from '@/components/layout/app-sidebar';
import { Header } from '@/components/layout/header';
import type { User } from '@/lib/types';
import { useRouter } from 'next/navigation';
import { DriveDatabaseProvider } from '@/components/google/drive-database-provider';
import { DriveDatabaseDialog } from '@/components/google/drive-database-dialog';
import useLocalStorage from '@/hooks/use-local-storage';

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [currentUser] = useLocalStorage<User | null>('currentUser', null);
  const [isReady, setIsReady] = useState(false);
  const router = useRouter();

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const user = localStorage.getItem('currentUser');
      if (!user) {
        router.push('/');
      } else {
        setIsReady(true);
      }
    }
  }, [router]);

  if (!isReady || !currentUser) return null;

  const side = currentUser?.preferences?.sidebarPosition || 'left';

  return (
    <DriveDatabaseProvider>
      <SidebarProvider 
          key={side} // Força re-render do provider quando a posição muda
          defaultOpen={true} 
          style={{ flexDirection: side === 'right' ? 'row-reverse' : 'row' } as any}
      >
        <AppSidebar user={currentUser} />
        <SidebarInset className="min-w-0 overflow-x-hidden">
          <div className="flex min-h-screen w-full min-w-0 flex-col bg-background">
            <Header />
            <main className="flex-1 min-w-0 overflow-y-auto overflow-x-hidden">
              {children}
            </main>
          </div>
        </SidebarInset>
      </SidebarProvider>
      <DriveDatabaseDialog />
    </DriveDatabaseProvider>
  );
}
