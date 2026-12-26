
'use client';

import { useEffect, useState, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import useLocalStorage from '@/hooks/use-local-storage';
import { mockClasses } from '@/lib/data';
import type { ClassData, User, ClassContent } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { Sparkles, ExternalLink, CheckCircle2, Clock, Code2, Gamepad2, FileText, AlertCircle, PlayCircle, Building2 } from 'lucide-react';
import { format, isAfter } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { cn } from '@/lib/utils';

export default function StudentActivitiesPage() {
  const [classes, setClasses] = useLocalStorage<ClassData[]>('classes', mockClasses);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const { toast } = useToast();

  useEffect(() => {
    const userJson = localStorage.getItem('currentUser');
    if (!userJson) {
      router.push('/');
      return;
    }
    const user = JSON.parse(userJson) as User;
    if (user.role !== 'student') {
      router.push('/dashboard');
      return;
    }
    setCurrentUser(user);
    setLoading(false);
  }, [router]);

  const myClass = useMemo(() => {
    if (!currentUser || !currentUser.classId) return null;
    return classes.find(c => c.id === currentUser.classId);
  }, [classes, currentUser]);

  const activities = useMemo(() => {
    if (!myClass) return [];
    
    return myClass.contents
      .filter(c => ['Atividade', 'Atividade de Programação', 'Experiência do Roblox', 'Link', 'Upload', 'Text'].includes(c.type))
      .sort((a, b) => new Date(b.start).getTime() - new Date(a.start).getTime());
  }, [myClass]);

  const handleStartActivity = (contentId: string) => {
    if (!currentUser) return;

    setClasses(prevClasses => prevClasses.map(cls => {
      if (cls.id === myClass?.id) {
        const updatedContents = cls.contents.map(content => {
          if (content.id === contentId) {
            const inProgressBy = content.inProgressBy || [];
            if (!inProgressBy.includes(currentUser.id)) {
              return { 
                ...content, 
                inProgressBy: [...inProgressBy, currentUser.id]
              };
            }
          }
          return content;
        });
        return { ...cls, contents: updatedContents };
      }
      return cls;
    }));

    toast({
      title: 'Atividade Iniciada',
      description: 'Bom trabalho! A atividade agora está marcada como "Em Andamento".',
    });
  };

  const handleDeliver = (contentId: string) => {
    if (!currentUser) return;

    setClasses(prevClasses => prevClasses.map(cls => {
      if (cls.id === myClass?.id) {
        const updatedContents = cls.contents.map(content => {
          if (content.id === contentId) {
            const deliveredBy = content.deliveredBy || [];
            if (!deliveredBy.includes(currentUser.id)) {
              const isLate = isAfter(new Date(), new Date(content.end));
              const lateDeliveries = content.lateDeliveries || [];
              const inProgressBy = (content.inProgressBy || []).filter(id => id !== currentUser.id);
              
              return { 
                ...content, 
                deliveredBy: [...deliveredBy, currentUser.id],
                inProgressBy: inProgressBy,
                lateDeliveries: isLate ? [...lateDeliveries, currentUser.id] : lateDeliveries
              };
            }
          }
          return content;
        });
        return { ...cls, contents: updatedContents };
      }
      return cls;
    }));

    toast({
      title: 'Atividade Entregue! +1 Andar no Prédio',
      description: 'Sua entrega foi registrada e já adicionou um novo andar no seu Prédio 3D.',
    });
  };

  if (loading || !currentUser) {
    return (
      <div className="container mx-auto p-4 sm:p-6 md:p-8 space-y-6">
        <Skeleton className="h-10 w-64" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <Skeleton className="h-64 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      </div>
    );
  }

  if (!myClass) {
    return (
      <div className="container mx-auto flex h-[80vh] flex-col items-center justify-center text-center p-4">
        <Sparkles className="h-16 w-16 text-muted-foreground mb-4 opacity-20" />
        <h2 className="text-2xl font-bold text-primary">Nenhuma Turma Vinculada</h2>
        <p className="text-muted-foreground mt-2">Você ainda não foi matriculado em uma turma ativa.</p>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-4 sm:p-6 md:p-8">
      <header className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-headline text-3xl font-bold text-primary flex items-center gap-3">
            <Sparkles className="h-8 w-8 text-accent" />
            Minhas Atividades
          </h1>
          <p className="text-muted-foreground mt-1">
            Turma: <span className="font-semibold text-foreground">{myClass.name}</span> | {myClass.subjects.join(' · ')}
          </p>
        </div>
        <Button variant="outline" asChild className="h-9 text-xs font-medium w-fit">
          <Link href="/dashboard/my-building">
            <Building2 className="mr-1.5 h-3.5 w-3.5 text-[#1d4ed8]" />
            Ver Meu Prédio 3D
          </Link>
        </Button>
      </header>

      {activities.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {activities.map((activity) => {
            const isDelivered = activity.deliveredBy?.includes(currentUser.id);
            const isInProgress = activity.inProgressBy?.includes(currentUser.id);
            const isLateDelivery = activity.lateDeliveries?.includes(currentUser.id);
            const isExpired = isAfter(new Date(), new Date(activity.end));
            
            let description = activity.description;
            let externalUrl = '';
            
            try {
                if (activity.type === 'Atividade de Programação') {
                    const parsed = JSON.parse(activity.description);
                    description = parsed.description;
                    externalUrl = parsed.repository;
                } else if (activity.type === 'Link' || activity.type === 'Experiência do Roblox') {
                    externalUrl = activity.description;
                }
            } catch (e) {}

            return (
              <Card key={activity.id} className={cn("flex flex-col border-2 transition-all", isDelivered ? "border-green-500/20 bg-green-50/5" : isInProgress ? "border-blue-500/20 bg-blue-50/5" : "hover:border-primary/20")}>
                <CardHeader className="pb-3">
                  <div className="flex justify-between items-start gap-2 mb-2">
                    <div className="flex gap-2">
                        <Badge variant={isDelivered ? "default" : isInProgress ? "secondary" : "outline"} className={cn(isDelivered ? "bg-green-500 hover:bg-green-600" : isInProgress ? "bg-blue-500 text-white hover:bg-blue-600" : "")}>
                            {isDelivered ? <><CheckCircle2 className="mr-1 h-3 w-3"/> Entregue</> : isInProgress ? <><Clock className="mr-1 h-3 w-3"/> Em Andamento</> : "Pendente"}
                        </Badge>
                        {isLateDelivery && (
                            <Badge variant="destructive" className="bg-orange-500 text-[10px]">Atraso (-0.5)</Badge>
                        )}
                    </div>
                    <div className="text-xs text-muted-foreground flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {format(new Date(activity.end), "dd 'de' MMM", { locale: ptBR })}
                    </div>
                  </div>
                  <CardTitle className="text-xl line-clamp-1">{activity.title}</CardTitle>
                  <CardDescription className="flex items-center gap-2">
                    {activity.type === 'Atividade de Programação' && <Code2 className="h-4 w-4" />}
                    {activity.type === 'Experiência do Roblox' && <Gamepad2 className="h-4 w-4" />}
                    {activity.type === 'Text' && <FileText className="h-4 w-4" />}
                    {activity.type}
                  </CardDescription>
                </CardHeader>
                <CardContent className="flex-grow">
                  <p className="text-sm text-muted-foreground line-clamp-3 mb-4">
                    {description || "Sem descrição disponível."}
                  </p>
                  {externalUrl && (
                    <Button variant="outline" className="w-full h-9 text-xs" asChild>
                        <a href={externalUrl} target="_blank" rel="noopener noreferrer">
                            Acessar Conteúdo <ExternalLink className="ml-2 h-3 w-3" />
                        </a>
                    </Button>
                  )}
                  {isExpired && !isDelivered && (
                    <div className="mt-4 p-2 bg-destructive/5 rounded-lg border border-destructive/20 flex items-center gap-2 text-destructive">
                        <AlertCircle className="h-4 w-4" />
                        <span className="text-[10px] font-bold uppercase">Prazo Expirado (-0.2 se não entregar)</span>
                    </div>
                  )}
                </CardContent>
                <CardFooter>
                  {!isDelivered ? (
                    <div className="w-full space-y-2">
                        {!isInProgress && (
                           <Button 
                                variant="outline"
                                className="w-full border-blue-500 text-blue-600 hover:bg-blue-50"
                                onClick={() => handleStartActivity(activity.id)}
                            >
                                <PlayCircle className="mr-2 h-4 w-4" /> Iniciar Atividade
                            </Button>
                        )}
                        <Button 
                            className={cn("w-full", isExpired ? "bg-orange-500 hover:bg-orange-600" : "bg-accent text-accent-foreground hover:bg-accent/90")}
                            onClick={() => handleDeliver(activity.id)}
                            disabled={!isInProgress && !isExpired} // Só permite entregar se iniciou ou se já expirou (para atrasados)
                        >
                            {isExpired ? "Entregar com Atraso (-0.5)" : "Marcar como Entregue"}
                        </Button>
                    </div>
                  ) : (
                    <Button variant="ghost" className="w-full text-green-600 cursor-default hover:bg-transparent">
                        <CheckCircle2 className="mr-2 h-5 w-5" /> Concluído
                    </Button>
                  )}
                </CardFooter>
              </Card>
            );
          })}
        </div>
      ) : (
        <div className="py-24 text-center border-2 border-dashed rounded-xl">
          <h2 className="text-xl font-semibold">Nenhuma atividade postada.</h2>
          <p className="text-muted-foreground mt-2">Aproveite para revisar os conteúdos anteriores!</p>
        </div>
      )}
    </div>
  );
}
