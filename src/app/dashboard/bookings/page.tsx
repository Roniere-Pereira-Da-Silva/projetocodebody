'use client';

import { useState, useEffect, useMemo } from 'react';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from '@/components/ui/dialog';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import useLocalStorage from '@/hooks/use-local-storage';
import { mockClasses, mockUsers } from '@/lib/data';
import type { ClassData, User, ClassContent, BookingResource } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { 
  CalendarDays, 
  Plus, 
  Monitor, 
  FlaskConical, 
  Laptop, 
  Trash2, 
  ClipboardList, 
  Search, 
  Briefcase, 
  ClipboardCheck, 
  Table as TableIcon, 
  Presentation, 
  Hammer, 
  PlayCircle, 
  HelpCircle,
  Clock,
  Check,
  Save,
  X,
  User as UserIcon,
  MonitorPlay,
  Users
} from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { cn } from '@/lib/utils';

type BookingItem = {
  id: string;
  classId: string;
  className: string;
  teacherName: string;
  teacherId: string;
  teacherAvatar?: string;
  date: string;
  timeRange: string;
  resource: BookingResource;
  title: string;
  activityType?: string;
  lessonPeriods: number[];
  start: string;
  end: string;
};

const PERIODS = [
  { id: 1, label: '1ª Aula', time: '07:00 - 07:50' },
  { id: 2, label: '2ª Aula', time: '07:50 - 08:40' },
  { id: 3, label: '3ª Aula', time: '08:40 - 09:30' },
  { id: 4, label: '4ª Aula', time: '09:50 - 10:40' },
  { id: 5, label: '5ª Aula', time: '10:40 - 11:30' },
  { id: 6, label: '6ª Aula', time: '11:30 - 12:20' },
  { id: 7, label: '7ª Aula', time: '12:20 - 13:10' },
];

const ACTIVITY_TYPES = [
  { label: 'Pesquisa', icon: Search, color: 'text-blue-500' },
  { label: 'Trabalho', icon: Briefcase, color: 'text-orange-500' },
  { label: 'Atividade Avaliativa', icon: ClipboardCheck, color: 'text-red-500' },
  { label: 'Letrus', icon: HelpCircle, color: 'text-purple-500' },
  { label: 'Planilhas', icon: TableIcon, color: 'text-green-500' },
  { label: 'Software Offline', icon: Laptop, color: 'text-cyan-500' },
  { label: 'Apresentação', icon: Presentation, color: 'text-amber-600' },
  { label: 'Aula Prática', icon: Hammer, color: 'text-slate-500' },
  { label: 'Vídeo Educativo', icon: PlayCircle, color: 'text-rose-500' },
];

const RESOURCES: BookingResource[] = ['LIED', 'Informática', 'Chromebook', 'Ciências', 'Maker'];

export default function BookingsPage() {
  const [classes, setClasses] = useLocalStorage<ClassData[]>('classes', mockClasses);
  const [users] = useLocalStorage<User[]>('users', mockUsers);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  
  const { toast } = useToast();

  useEffect(() => {
    const userJson = localStorage.getItem('currentUser');
    if (userJson) {
      setCurrentUser(JSON.parse(userJson));
    }
    setLoading(false);
  }, []);

  const allBookings: BookingItem[] = useMemo(() => {
    if (!currentUser) return [];

    return classes
      .filter(cls => {
          // ISOLAMENTO POR ORGANIZAÇÃO: Professor vê tudo da escola dele
          if (currentUser.accountType === 'individual') return cls.teacherId === currentUser.id;
          return cls.schoolId === currentUser.schoolId;
      })
      .flatMap((cls) => 
        cls.contents
          .filter(c => c.resource)
          .map((c) => {
            const teacher = users.find(u => u.id === c.teacherId) || users.find(u => u.id === cls.teacherId);
            return {
              id: c.id,
              classId: cls.id,
              className: cls.name,
              teacherName: teacher?.name || 'Não atribuído',
              teacherId: c.teacherId || cls.teacherId,
              teacherAvatar: teacher?.avatar,
              date: format(new Date(c.start), 'yyyy-MM-dd'),
              timeRange: `${format(new Date(c.start), 'HH:mm')} - ${format(new Date(c.end), 'HH:mm')}`,
              resource: c.resource as BookingResource,
              title: c.title,
              activityType: c.activityType,
              lessonPeriods: c.lessonPeriods || [],
              start: c.start,
              end: c.end,
            };
          })
      )
      .sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime());
  }, [classes, users, currentUser]);

  const filteredClassesForDialog = useMemo(() => {
    if (!currentUser) return [];
    // No diálogo de criação, o professor só seleciona as turmas dele por padrão
    // ou todas da escola se for admin
    if (currentUser.role === 'admin') {
      return classes.filter(c => c.schoolId === currentUser.schoolId);
    }
    return classes.filter(c => c.teacherId === currentUser.id);
  }, [classes, currentUser]);

  const handleSaveBooking = (data: { date: string, resource: BookingResource, classId: string, activityType: string, selectedPeriods: number[] }) => {
    setClasses(prevClasses => {
        const updatedClasses = JSON.parse(JSON.stringify(prevClasses)) as ClassData[];
        const classIdx = updatedClasses.findIndex(c => c.id === data.classId);
        
        if (classIdx === -1) return prevClasses;

        const newContents: ClassContent[] = data.selectedPeriods.map(periodId => {
            const periodInfo = PERIODS.find(p => p.id === periodId);
            if (!periodInfo) return null;

            const [startH, startM] = periodInfo.time.split(' - ')[0].split(':').map(Number);
            const [endH, endM] = periodInfo.time.split(' - ')[1].split(':').map(Number);
            const [y, m, d] = data.date.split('-').map(Number);
            
            const startIso = new Date(y, m - 1, d, startH, startM).toISOString();
            const endIso = new Date(y, m - 1, d, endH, endM).toISOString();

            return {
                id: `booking-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
                title: data.activityType,
                activityType: data.activityType,
                description: `Reserva de ${data.resource} para ${data.activityType}`,
                type: 'Event',
                start: startIso,
                end: endIso,
                color: getResourceColor(data.resource),
                resource: data.resource,
                teacherId: currentUser?.id,
                lessonPeriods: [periodId],
            } as ClassContent;
        }).filter(Boolean) as ClassContent[];

        updatedClasses[classIdx].contents = [...updatedClasses[classIdx].contents, ...newContents];
        return updatedClasses;
    });

    toast({ title: 'Agenda Atualizada', description: `${data.selectedPeriods.length} aulas reservadas com sucesso.` });
    setDialogOpen(false);
  };

  const getResourceColor = (res: BookingResource) => {
    switch(res) {
        case 'LIED': return '#1e40af';
        case 'Informática': return '#0369a1';
        case 'Chromebook': return '#4f46e5';
        case 'Ciências': return '#15803d';
        case 'Maker': return '#b91c1c';
        default: return '#64748b';
    }
  };

  const handleDelete = (booking: BookingItem) => {
    setClasses(prevClasses => prevClasses.map(c => {
        if (c.id === booking.classId) {
            return { ...c, contents: c.contents.filter(cont => cont.id !== booking.id) };
        }
        return c;
    }));
    toast({ title: 'Reserva Removida' });
  };

  if (loading || !currentUser) return <div className="container mx-auto p-8"><Skeleton className="h-[600px] w-full" /></div>;

  return (
    <div className="flex h-full flex-col space-y-8 bg-muted/20 p-4 sm:p-6 md:p-8">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
            <div className="bg-primary p-3 rounded-2xl shadow-lg text-white">
                <ClipboardList className="h-8 w-8" />
            </div>
            <div>
                <h1 className="font-headline text-3xl font-black text-primary uppercase tracking-tighter">Agenda de Recursos</h1>
                <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest">Painel da Unidade: {currentUser.schoolName || 'Privado'}</p>
            </div>
        </div>
        <Button onClick={() => setDialogOpen(true)} className="bg-accent text-accent-foreground hover:bg-accent/90 rounded-2xl h-12 px-8 font-black uppercase tracking-widest shadow-lg">
            <Plus className="mr-2 h-5 w-5" /> Novo Agendamento
        </Button>
      </header>

      {RESOURCES.map(res => {
        const resourceBookings = allBookings.filter(b => b.resource === res);
        return (
          <section key={res} className="space-y-4">
            <div className="flex items-center gap-3 rounded-t-3xl p-4 text-white shadow-md" style={{ backgroundColor: getResourceColor(res) }}>
                {res === 'LIED' && <Monitor className="h-6 w-6" />}
                {res === 'Informática' && <Laptop className="h-6 w-6" />}
                {res === 'Chromebook' && <Monitor className="h-6 w-6" />}
                {res === 'Ciências' && <FlaskConical className="h-6 w-6" />}
                {res === 'Maker' && <Hammer className="h-6 w-6" />}
                <h2 className="text-xl font-black uppercase tracking-widest">Reserva – {res}</h2>
            </div>
            <div className="overflow-hidden rounded-b-3xl border bg-card shadow-xl ring-1 ring-border">
                <Table>
                    <TableHeader className="bg-slate-50">
                        <TableRow className="hover:bg-transparent">
                            <TableHead className="font-black text-[10px] uppercase tracking-widest pl-6">Data</TableHead>
                            <TableHead className="font-black text-[10px] uppercase tracking-widest">Turma</TableHead>
                            <TableHead className="font-black text-[10px] uppercase tracking-widest">Professor Responsável</TableHead>
                            <TableHead className="font-black text-[10px] uppercase tracking-widest">Atividade</TableHead>
                            <TableHead className="text-center font-black text-[10px] uppercase tracking-widest">Aula</TableHead>
                            <TableHead className="text-right pr-6"></TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {resourceBookings.length > 0 ? resourceBookings.map((booking) => (
                            <TableRow key={booking.id} className="group hover:bg-slate-50 transition-colors">
                                <TableCell className="font-bold text-sm pl-6">{new Date(booking.date.replace(/-/g, '/')).toLocaleDateString('pt-BR')}</TableCell>
                                <TableCell><Badge variant="secondary" className="bg-slate-100 font-bold text-[10px]">{booking.className}</Badge></TableCell>
                                <TableCell>
                                    <div className="flex items-center gap-2">
                                        <Avatar className="h-6 w-6 border shadow-sm">
                                            <AvatarImage src={booking.teacherAvatar} />
                                            <AvatarFallback className="text-[10px] font-bold">{booking.teacherName[0]}</AvatarFallback>
                                        </Avatar>
                                        <span className="text-xs font-bold text-slate-600">{booking.teacherName}</span>
                                    </div>
                                </TableCell>
                                <TableCell><span className="text-xs font-bold text-slate-700">{booking.title}</span></TableCell>
                                <TableCell className="text-center">
                                    <Badge className="font-black" style={{ backgroundColor: getResourceColor(res) }}>{booking.lessonPeriods[0]}ª Aula</Badge>
                                </TableCell>
                                <TableCell className="text-right pr-6">
                                    {(currentUser.role === 'admin' || booking.teacherId === currentUser.id) && (
                                        <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:bg-destructive/10" onClick={() => handleDelete(booking)}>
                                            <Trash2 className="h-4 w-4"/>
                                        </Button>
                                    )}
                                </TableCell>
                            </TableRow>
                        )) : (
                            <TableRow><TableCell colSpan={6} className="h-24 text-center text-muted-foreground font-medium italic">Nenhuma reserva para {res}.</TableCell></TableRow>
                        )}
                    </TableBody>
                </Table>
            </div>
          </section>
        )
      })}

      <NewBookingDialog
        isOpen={dialogOpen}
        onOpenChange={setDialogOpen}
        onSave={handleSaveBooking}
        allClasses={filteredClassesForDialog}
      />
    </div>
  );
}

function NewBookingDialog({
  isOpen,
  onOpenChange,
  onSave,
  allClasses,
}: {
  isOpen: boolean;
  onOpenChange: (o: boolean) => void;
  onSave: (data: any) => void;
  allClasses: ClassData[];
}) {
  const [date, setDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [resource, setResource] = useState<BookingResource>('LIED');
  const [classId, setClassId] = useState<string>('');
  const [activityType, setActivityType] = useState<string>('');
  const [selectedPeriods, setSelectedPeriods] = useState<number[]>([]);

  const togglePeriod = (id: number) => {
    setSelectedPeriods(prev => 
      prev.includes(id) ? prev.filter(p => p !== id) : [...prev, id]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!classId || !activityType || selectedPeriods.length === 0) return;
    onSave({ date, resource, classId, activityType, selectedPeriods });
    setSelectedPeriods([]);
    setActivityType('');
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl p-0 rounded-[2.5rem] overflow-hidden bg-white border-none shadow-2xl">
        <form onSubmit={handleSubmit}>
          <div className="p-8 space-y-8">
            <DialogHeader>
                <DialogTitle className="text-3xl font-black uppercase tracking-tight text-primary">Novo Agendamento</DialogTitle>
                <DialogDescription className="font-medium text-slate-500">Preencha os detalhes para reservar o recurso.</DialogDescription>
            </DialogHeader>

            <div className="grid grid-cols-2 gap-6">
                <div className="space-y-2">
                    <Label className="text-xs font-black uppercase text-slate-700">Recurso</Label>
                    <Select value={resource} onValueChange={(v: any) => setResource(v)}>
                        <SelectTrigger className="h-12 bg-slate-50 border-slate-100 rounded-xl font-bold">
                            <div className="flex items-center gap-2">
                                <FlaskConical className="h-4 w-4 text-primary" />
                                <SelectValue />
                            </div>
                        </SelectTrigger>
                        <SelectContent>
                            {RESOURCES.map(r => <SelectItem key={r} value={r}>Laboratório {r}</SelectItem>)}
                        </SelectContent>
                    </Select>
                </div>
                <div className="space-y-2">
                    <Label className="text-xs font-black uppercase text-slate-700">Turma <span className="text-[10px] font-medium normal-case text-slate-400">(será aplicada às aulas selecionadas)</span></Label>
                    <Select value={classId} onValueChange={setClassId}>
                        <SelectTrigger className="h-12 bg-slate-50 border-slate-100 rounded-xl font-bold">
                            <div className="flex items-center gap-2">
                                <Users className="h-4 w-4 text-primary" />
                                <SelectValue placeholder="Selecione a turma" />
                            </div>
                        </SelectTrigger>
                        <SelectContent>
                            {allClasses.map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                        </SelectContent>
                    </Select>
                </div>
            </div>

            <div className="space-y-3">
                <Label className="text-xs font-black uppercase text-slate-700">Aulas (Selecione os períodos)</Label>
                <div className="flex flex-wrap gap-3">
                    {PERIODS.map((p) => (
                        <button
                            key={p.id}
                            type="button"
                            onClick={() => togglePeriod(p.id)}
                            className={cn(
                                "flex items-center gap-2 px-6 h-12 rounded-xl border-2 transition-all font-bold text-sm",
                                selectedPeriods.includes(p.id) 
                                    ? "bg-primary/5 border-primary text-primary" 
                                    : "bg-white border-slate-100 text-slate-400 hover:border-slate-200"
                            )}
                        >
                            <div className={cn(
                                "w-4 h-4 rounded border flex items-center justify-center",
                                selectedPeriods.includes(p.id) ? "bg-primary border-primary" : "border-slate-300"
                            )}>
                                {selectedPeriods.includes(p.id) && <Check className="h-3 w-3 text-white" strokeWidth={4} />}
                            </div>
                            {p.id}º Aula
                        </button>
                    ))}
                </div>
            </div>

            <div className="space-y-2">
                <Label className="text-xs font-black uppercase text-slate-700">Tipo de Atividade</Label>
                <Select value={activityType} onValueChange={setActivityType}>
                    <SelectTrigger className="h-14 bg-slate-50 border-slate-100 rounded-xl font-bold">
                        <div className="flex items-center gap-3 text-slate-700">
                            <ClipboardList className="h-5 w-5 text-primary" />
                            <SelectValue placeholder="Selecione o tipo de atividade" />
                        </div>
                    </SelectTrigger>
                    <SelectContent className="max-h-[300px]">
                        {ACTIVITY_TYPES.map(type => (
                            <SelectItem key={type.label} value={type.label}>
                                <div className="flex items-center gap-3 py-1">
                                    <type.icon className={cn("h-4 w-4", type.color)} />
                                    <span className="font-bold">{type.label}</span>
                                </div>
                            </SelectItem>
                        ))}
                        <SelectItem value="Outro">
                            <div className="flex items-center gap-3 py-1 text-slate-400">
                                <HelpCircle className="h-4 w-4" />
                                <span className="font-bold">Outro (escrever)</span>
                            </div>
                        </SelectItem>
                    </SelectContent>
                </Select>
            </div>

            <div className="flex items-center justify-between pt-4">
                <div className="space-y-2">
                    <Label className="text-xs font-black uppercase text-slate-700">Data</Label>
                    <div className="relative">
                        <CalendarDays className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-primary" />
                        <Input 
                            type="date" 
                            value={date} 
                            onChange={e => setDate(e.target.value)} 
                            className="pl-10 w-48 h-12 bg-slate-50 border-slate-100 rounded-xl font-bold" 
                        />
                    </div>
                </div>
                <div className="flex gap-4">
                    <Button type="button" variant="outline" onClick={() => onOpenChange(false)} className="h-14 px-8 rounded-xl font-bold text-slate-600 border-slate-200">
                        Cancelar
                    </Button>
                    <Button type="submit" className="h-14 px-10 rounded-xl bg-[#1e293b] hover:bg-[#0f172a] text-white font-black uppercase tracking-tight gap-2 shadow-xl">
                        <Save className="h-5 w-5" /> Salvar Agendamento
                    </Button>
                </div>
            </div>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
