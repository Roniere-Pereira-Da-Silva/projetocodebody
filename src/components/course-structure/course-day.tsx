'use client';

import { useState } from 'react';
import type { Dia, Aula } from '@/lib/types';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Plus, Trash2, Edit } from 'lucide-react';
import { AulaCard } from './aula-card';
import { EditAulaDialog } from './edit-aula-dialog';
import { EditDayDialog } from './edit-day-dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

type CourseDayProps = {
  day: Dia;
  onUpdateDay: (updatedDay: Dia) => void;
  onDeleteDay: (dayId: string) => void;
};

export function CourseDay({ day, onUpdateDay, onDeleteDay }: CourseDayProps) {
  const [isAulaDialogOpen, setIsAulaDialogOpen] = useState(false);
  const [isDayDialogOpen, setIsDayDialogOpen] = useState(false);
  const [editingAula, setEditingAula] = useState<Aula | null>(null);

  const handleAddAula = (newAulaData: Omit<Aula, 'id'>) => {
    const newAula: Aula = {
      ...newAulaData,
      id: `aula-${Date.now()}`,
    };
    onUpdateDay({ ...day, aulas: [...day.aulas, newAula] });
  };

  const handleEditAula = (updatedAula: Aula) => {
    onUpdateDay({
      ...day,
      aulas: day.aulas.map(a => (a.id === updatedAula.id ? updatedAula : a)),
    });
  };

  const handleDeleteAula = (aulaId: string) => {
    onUpdateDay({
      ...day,
      aulas: day.aulas.filter(a => a.id !== aulaId),
    });
  };

  const handleUpdateDay = (updatedTitle: string, updatedDate?: string) => {
    onUpdateDay({ ...day, titulo: updatedTitle, data: updatedDate });
  };

  const openAulaDialog = (aula?: Aula) => {
    setEditingAula(aula || null);
    setIsAulaDialogOpen(true);
  };

  const fastLaneAulas = day.aulas.filter(a => a.tipo === 'fast');
  const slowLaneAulas = day.aulas.filter(a => a.tipo === 'slow');

  const formattedDate = day.data 
    ? format(new Date(day.data.replace(/-/g, '/')), "PPP", { locale: ptBR })
    : `Dia ${day.numero}`;

  return (
    <>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardDescription>{formattedDate}</CardDescription>
            <CardTitle>{day.titulo}</CardTitle>
          </div>
          <div className="flex items-center gap-2">
            <Button size="sm" variant="outline" onClick={() => setIsDayDialogOpen(true)}>
              <Edit className="mr-2 h-4 w-4" />
              Editar Dia
            </Button>
            <Button size="sm" onClick={() => openAulaDialog()}>
              <Plus className="mr-2 h-4 w-4" />
              Adicionar Aula
            </Button>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button size="icon" variant="destructive">
                  <Trash2 className="h-4 w-4" />
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Tem certeza?</AlertDialogTitle>
                  <AlertDialogDescription>
                    Esta ação excluirá o Dia e todas as suas aulas.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancelar</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={() => onDeleteDay(day.id)}
                    className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  >
                    Excluir
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Fast Lane */}
          <div className="space-y-2 rounded-lg border-2 border-primary/50 bg-primary/5 p-4">
            <h3 className="font-semibold text-primary">🚗 Fast Lane</h3>
            {fastLaneAulas.length > 0 ? (
              fastLaneAulas.map(aula => (
                <AulaCard
                  key={aula.id}
                  aula={aula}
                  onEdit={() => openAulaDialog(aula)}
                  onDelete={() => handleDeleteAula(aula.id)}
                />
              ))
            ) : (
              <p className="text-sm text-muted-foreground">Nenhuma aula na Fast Lane.</p>
            )}
          </div>

          {/* Slow Lane */}
          <div className="space-y-2 rounded-lg border p-4">
            <h3 className="font-semibold text-muted-foreground">Slow Lane</h3>
            {slowLaneAulas.length > 0 ? (
              slowLaneAulas.map(aula => (
                <AulaCard
                  key={aula.id}
                  aula={aula}
                  onEdit={() => openAulaDialog(aula)}
                  onDelete={() => handleDeleteAula(aula.id)}
                />
              ))
            ) : (
              <p className="text-sm text-muted-foreground">Nenhuma aula na Slow Lane.</p>
            )}
          </div>
        </CardContent>
      </Card>

      <EditAulaDialog
        isOpen={isAulaDialogOpen}
        onOpenChange={setIsAulaDialogOpen}
        aula={editingAula}
        onSave={editingAula ? handleEditAula : handleAddAula}
      />

      <EditDayDialog
        isOpen={isDayDialogOpen}
        onOpenChange={setIsDayDialogOpen}
        day={day}
        onSave={handleUpdateDay}
       />
    </>
  );
}
