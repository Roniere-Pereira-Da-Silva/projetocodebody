
'use client';

import { useState, useMemo, useEffect } from 'react';
import useLocalStorage from '@/hooks/use-local-storage';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CardFooter,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import type { User, Board, Whiteboard, CardItem, Column, ClassData } from '@/lib/types';
import {
  Plus,
  Trash2,
  MoreVertical,
  Pencil,
  Users,
  BookOpen,
  ClipboardList,
} from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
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
import { mockClasses } from '@/lib/data';
import { cn } from '@/lib/utils';
import { QrCodeDialog } from '@/components/classes/qr-code-dialog';
import Link from 'next/link';


const initialBoard: Board = {
  id: 'board-1',
  columns: [
    { id: 'col-1', title: 'Segunda-feira' },
    { id: 'col-2', title: 'Terça-feira' },
    { id: 'col-3', title: 'Quarta-feira' },
    { id: 'col-4', title: 'Quinta-feira' },
    { id: 'col-5', title: 'Sexta-feira' },
    { id: 'col-6', title: 'Sábado' },
  ],
  whiteboards: [],
};

const initialBoards: Record<string, Board> = {
  'user-board': initialBoard,
};

const colorPalette = [
  '#3b82f6', // blue-500
  '#22c55e', // green-500
  '#ef4444', // red-500
  '#f97316', // orange-500
  '#8b5cf6', // violet-500
  '#ec4899', // pink-500
];

const dayNameToNumber: { [key: string]: number } = {
    'domingo': 0,
    'segunda-feira': 1,
    'terça-feira': 2,
    'quarta-feira': 3,
    'quinta-feira': 4,
    'sexta-feira': 5,
    'sábado': 6,
};

function getNextDayOfWeek(dayName: string): Date {
  const dayOfWeek = dayNameToNumber[dayName.toLowerCase()];
  if (dayOfWeek === undefined) return new Date(); // Fallback
  const today = new Date();
  const resultDate = new Date(today.getTime());
  const currentDay = today.getDay();
  
  // Handle Sunday as 0, but our map and getDay() match, so direct calculation works
  let dateOffset = dayOfWeek - currentDay;
  if (dateOffset < 0) {
      dateOffset += 7;
  }
  
  resultDate.setDate(today.getDate() + dateOffset);
  return resultDate;
}

export default function KanbanPage() {
  const [boards, setBoards] = useLocalStorage<Record<string, Board>>(
    'kanban-boards',
    initialBoards
  );
  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    if (typeof window === 'undefined') return null;
    const userJson = localStorage.getItem('currentUser');
    return userJson ? JSON.parse(userJson) : null;
  });

  const [isWhiteboardDialogOpen, setIsWhiteboardDialogOpen] = useState(false);
  const [editingWhiteboard, setEditingWhiteboard] = useState<
    Whiteboard | undefined
  >(undefined);
  const [targetColumnId, setTargetColumnId] = useState<string | null>(null);

  const [isCardDialogOpen, setIsCardDialogOpen] = useState(false);
  const [editingCard, setEditingCard] = useState<CardItem | undefined>(
    undefined
  );

  const [isColumnDialogOpen, setIsColumnDialogOpen] = useState(false);
  const [editingColumn, setEditingColumn] = useState<Column | undefined>(undefined);

  const [allClasses] = useLocalStorage<ClassData[]>('classes', mockClasses);
  
  const [isQrCodeDialogOpen, setIsQrCodeDialogOpen] = useState(false);
  const [qrCodeData, setQrCodeData] = useState({ classId: '', date: '' });


  const boardId = useMemo(() => {
    return currentUser ? `board-${currentUser.id}` : 'user-board';
  }, [currentUser]);

  useEffect(() => {
    // Ensure a board exists for the current user
    if (currentUser && !boards[boardId]) {
      setBoards(prev => ({...prev, [boardId]: initialBoard}));
    }
  }, [currentUser, boardId, boards, setBoards]);


  const currentBoard = useMemo(() => {
    return boards[boardId] || initialBoard;
  }, [boards, boardId]);


  const handleBoardChange = (newBoard: Board) => {
    setBoards((prev) => ({
      ...prev,
      [boardId]: newBoard,
    }));
  };

  // --- Column Actions ---
  const handleSaveColumn = (title: string) => {
    const newBoard = { ...currentBoard };
    if (editingColumn) {
      // Update existing column
      newBoard.columns = newBoard.columns.map(c =>
        c.id === editingColumn.id ? { ...c, title } : c
      );
    } else {
      // Add new column
      const newColumn: Column = { id: `col-${Date.now()}`, title };
      newBoard.columns.push(newColumn);
    }
    handleBoardChange(newBoard);
    setIsColumnDialogOpen(false);
    setEditingColumn(undefined);
  };

  const handleDeleteColumn = (columnId: string) => {
    const newBoard = { ...currentBoard };
    // Remove the column
    newBoard.columns = newBoard.columns.filter(c => c.id !== columnId);
    // Remove all whiteboards within that column
    newBoard.whiteboards = newBoard.whiteboards.filter(
      wb => wb.columnId !== columnId
    );
    handleBoardChange(newBoard);
  };

  // --- Whiteboard Actions ---
  const openWhiteboardDialog = (
    columnId: string,
    whiteboard?: Whiteboard
  ) => {
    setTargetColumnId(columnId);
    setEditingWhiteboard(whiteboard);
    setIsWhiteboardDialogOpen(true);
  };

  const handleSaveWhiteboard = (whiteboardData: Omit<Whiteboard, 'id' | 'columnId'>) => {
    const newBoard = { ...currentBoard };
    if (editingWhiteboard) {
      // Update existing
      newBoard.whiteboards = newBoard.whiteboards.map((wb) =>
        wb.id === editingWhiteboard.id
          ? { ...editingWhiteboard, ...whiteboardData }
          : wb
      );
    } else if (targetColumnId) {
      // Add new
      const newWhiteboard: Whiteboard = {
        id: `wb-${Date.now()}`,
        columnId: targetColumnId,
        ...whiteboardData,
      };
      newBoard.whiteboards.push(newWhiteboard);
    }
    handleBoardChange(newBoard);
    setIsWhiteboardDialogOpen(false);
  };

  const handleDeleteWhiteboard = (whiteboardId: string) => {
    const newBoard = { ...currentBoard };
    newBoard.whiteboards = newBoard.whiteboards.filter(
      (wb) => wb.id !== whiteboardId
    );
    handleBoardChange(newBoard);
  };

  // --- Card Actions ---
  const openCardDialog = (whiteboard: Whiteboard, card?: CardItem) => {
    setEditingWhiteboard(whiteboard);
    setEditingCard(card);
    setIsCardDialogOpen(true);
  };

  const handleSaveCard = (cardData: Omit<CardItem, 'id' | 'completed'>) => {
    if (!editingWhiteboard) return;

    let updatedCards;
    if (editingCard) {
      // Update existing card
      updatedCards = editingWhiteboard.cards?.map((c) =>
        c.id === editingCard.id ? { ...editingCard, ...cardData } : c
      );
    } else {
      // Add new card
      const newCard: CardItem = {
        id: `card-${Date.now()}`,
        completed: false,
        ...cardData,
      };
      updatedCards = [...(editingWhiteboard.cards || []), newCard];
    }

    const updatedWb = { ...editingWhiteboard, cards: updatedCards };
    const newBoard = { ...currentBoard };
    newBoard.whiteboards = newBoard.whiteboards.map((wb) =>
      wb.id === updatedWb.id ? updatedWb : wb
    );

    handleBoardChange(newBoard);
    setEditingWhiteboard(updatedWb); // Keep dialog updated
    setIsCardDialogOpen(false);
  };

  const toggleCardCompletion = (cardId: string) => {
    if (!currentUser) return;
     
    const newBoard = {...currentBoard};
    const wbIndex = newBoard.whiteboards.findIndex(wb => wb.cards?.some(c => c.id === cardId));
    if (wbIndex === -1) return;
    
    newBoard.whiteboards[wbIndex].cards = newBoard.whiteboards[wbIndex].cards?.map(c => 
        c.id === cardId ? { ...c, completed: !c.completed } : c
    );
    handleBoardChange(newBoard);
    if (editingWhiteboard) {
        setEditingWhiteboard(newBoard.whiteboards[wbIndex]);
    }
  };


  return (
    <>
      <div className="flex h-full flex-col space-y-4 bg-muted/40 p-4">
        <header>
          <h1 className="font-headline text-3xl font-bold text-primary">
            Rotina Administrativa Semanal
          </h1>
          <p className="text-muted-foreground">
            Gerencie suas aulas e tarefas da semana em um só lugar.
          </p>
        </header>

        <div className="flex flex-1 gap-4 overflow-x-auto pb-4">
          {currentBoard.columns.map((column) => (
            <div
              key={column.id}
              className="w-80 flex-shrink-0 rounded-lg bg-card p-2"
            >
              <div className="flex items-center justify-between p-2">
                <h3 className="font-semibold">{column.title}</h3>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" className="h-7 w-7">
                      <MoreVertical className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent>
                    <DropdownMenuItem
                      onSelect={() => {
                        setEditingColumn(column);
                        setIsColumnDialogOpen(true);
                      }}
                    >
                      <Pencil className="mr-2 h-4 w-4" /> Editar
                    </DropdownMenuItem>
                    <AlertDialog>
                       <AlertDialogTrigger asChild>
                         <DropdownMenuItem onSelect={(e) => e.preventDefault()} className="text-destructive focus:bg-destructive/10">
                            <Trash2 className="mr-2 h-4 w-4" /> Excluir
                         </DropdownMenuItem>
                       </AlertDialogTrigger>
                       <AlertDialogContent>
                         <AlertDialogHeader>
                           <AlertDialogTitle>Tem certeza?</AlertDialogTitle>
                           <AlertDialogDescription>
                             Isso excluirá a coluna "{column.title}" e todos os seus quadros.
                           </AlertDialogDescription>
                         </AlertDialogHeader>
                         <AlertDialogFooter>
                           <AlertDialogCancel>Cancelar</AlertDialogCancel>
                           <AlertDialogAction onClick={() => handleDeleteColumn(column.id)} className="bg-destructive hover:bg-destructive/90">
                             Excluir
                           </AlertDialogAction>
                         </AlertDialogFooter>
                       </AlertDialogContent>
                    </AlertDialog>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
              <div className="space-y-2">
                {currentBoard.whiteboards
                  .filter((wb) => wb.columnId === column.id)
                  .map((wb) => {
                    const associatedClass = allClasses.find(c => c.id === wb.classId);
                    
                    const columnDate = getNextDayOfWeek(column.title);
                    const todayStr = columnDate.toISOString().split('T')[0];

                    const todayAttendance = associatedClass?.attendance.find(a => a.date === todayStr);
                    const presentCount = todayAttendance?.records.filter(r => r.status === 'present' || r.status === 'late').length || 0;
                    const totalStudents = associatedClass?.students.length || 0;
                    
                    return (
                        <Card
                          key={wb.id}
                          className="shadow-sm"
                        >
                          <CardHeader className="p-3">
                             <div
                              className="mb-2 h-2 rounded-full"
                              style={{ backgroundColor: wb.labelColor || 'transparent' }}
                            ></div>
                             <CardTitle className="text-base flex justify-between items-center">
                                {wb.title}
                                <DropdownMenu>
                                  <DropdownMenuTrigger asChild>
                                      <Button variant="ghost" size="icon" className="h-7 w-7">
                                          <MoreVertical className="h-4 w-4" />
                                      </Button>
                                  </DropdownMenuTrigger>
                                  <DropdownMenuContent>
                                      <DropdownMenuItem onSelect={() => openWhiteboardDialog(column.id, wb)}>
                                          <Pencil className="mr-2 h-4 w-4" /> Editar
                                      </DropdownMenuItem>
                                       <DropdownMenuItem onSelect={() => handleDeleteWhiteboard(wb.id)} className="text-destructive focus:bg-destructive/10">
                                          <Trash2 className="mr-2 h-4 w-4" /> Excluir
                                      </DropdownMenuItem>
                                  </DropdownMenuContent>
                                </DropdownMenu>
                             </CardTitle>
                             <CardDescription>{wb.classTime}</CardDescription>
                          </CardHeader>
                          <CardContent className="p-3 pt-0">
                              {associatedClass && (
                                <div className="space-y-2 text-xs text-muted-foreground">
                                  <div className="flex items-center gap-1">
                                    <Users className="h-3 w-3"/>
                                    <span>
                                      {presentCount}/{totalStudents} Presentes
                                    </span>
                                  </div>
                                </div>
                              )}
                              {associatedClass && (
                                <div className="mt-3 flex flex-wrap gap-2">
                                    <Button asChild size="sm" variant="outline" className="text-xs h-7"> 
                                        <Link href={`/dashboard/classes/${associatedClass.id}`}>
                                            <Users className="mr-1 h-3 w-3"/> Alunos
                                        </Link>
                                    </Button>
                                    <Button asChild size="sm" variant="outline" className="text-xs h-7">
                                        <Link href={`/dashboard/classes/${associatedClass.id}`}>
                                            <BookOpen className="mr-1 h-3 w-3"/> Conteúdo
                                        </Link>
                                    </Button>
                                    <Button size="sm" variant="outline" className="text-xs h-7" onClick={() => {
                                        setQrCodeData({classId: associatedClass.id, date: todayStr });
                                        setIsQrCodeDialogOpen(true);
                                    }}>
                                        <ClipboardList className="mr-1 h-3 w-3"/> Chamada
                                    </Button>
                                </div>
                              )}

                            <div className="space-y-2 mt-4 pt-4 border-t">
                                {(wb.cards || []).map((card) => (
                                    <div key={card.id} className="flex items-center gap-2 rounded-md p-2 hover:bg-muted">
                                        <Checkbox
                                            checked={card.completed}
                                            onCheckedChange={() => toggleCardCompletion(card.id)}
                                            id={`card-check-${card.id}`}
                                        />
                                        <Label htmlFor={`card-check-${card.id}`} className={cn("flex-1 cursor-pointer", card.completed ? "text-muted-foreground line-through" : "")}>
                                            {card.title}
                                        </Label>
                                        <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => openCardDialog(wb, card)}>
                                            <Pencil className="h-3 w-3" />
                                        </Button>
                                    </div>
                                ))}
                            </div>
                          </CardContent>
                          <CardFooter className="p-3 pt-0">
                            <Button type="button" variant="outline" size="sm" className="w-full mt-2" onClick={() => openCardDialog(wb, undefined)}>
                                <Plus className="mr-2 h-4 w-4" /> Tarefa
                            </Button>
                          </CardFooter>
                        </Card>
                    );
                  })}
                <Button
                  variant="ghost"
                  className="w-full justify-start"
                  onClick={() => openWhiteboardDialog(column.id, undefined)}
                >
                  <Plus className="mr-2 h-4 w-4" />
                  Adicionar Quadro
                </Button>
              </div>
            </div>
          ))}
          <div className="w-80 flex-shrink-0">
            <Button
              variant="outline"
              className="w-full h-10 border-dashed"
              onClick={() => {
                setEditingColumn(undefined);
                setIsColumnDialogOpen(true);
              }}
            >
              <Plus className="mr-2 h-4 w-4" />
              Adicionar Coluna
            </Button>
          </div>
        </div>
      </div>

      {/* Column Dialog */}
      {isColumnDialogOpen && (
        <ColumnDialog
          isOpen={isColumnDialogOpen}
          onOpenChange={setIsColumnDialogOpen}
          column={editingColumn}
          onSave={handleSaveColumn}
        />
      )}

      {/* Whiteboard Dialog */}
      {isWhiteboardDialogOpen && (
        <WhiteboardDialog
          isOpen={isWhiteboardDialogOpen}
          onOpenChange={setIsWhiteboardDialogOpen}
          whiteboard={editingWhiteboard}
          onSave={handleSaveWhiteboard}
          onDelete={handleDeleteWhiteboard}
          allClasses={allClasses.filter(c => c.teacherId === currentUser?.id)}
        />
      )}

      {/* Card Dialog */}
      {isCardDialogOpen && editingWhiteboard && (
        <CardDialog
          isOpen={isCardDialogOpen}
          onOpenChange={setIsCardDialogOpen}
          card={editingCard}
          onSave={handleSaveCard}
        />
      )}

      <QrCodeDialog 
        isOpen={isQrCodeDialogOpen}
        onOpenChange={setIsQrCodeDialogOpen}
        classId={qrCodeData.classId}
        date={qrCodeData.date}
      />
    </>
  );
}

// --- ColumnDialog Component ---
function ColumnDialog({
  isOpen,
  onOpenChange,
  column,
  onSave,
}: {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  column?: Column;
  onSave: (title: string) => void;
}) {
  const [title, setTitle] = useState(column?.title || '');
  const { toast } = useToast();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      toast({
        title: 'Título é obrigatório',
        description: 'Por favor, dê um título à coluna.',
        variant: 'destructive',
      });
      return;
    }
    onSave(title);
    setTitle('');
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>
              {column ? 'Editar Coluna' : 'Nova Coluna'}
            </DialogTitle>
          </DialogHeader>
          <div className="py-4">
            <Label htmlFor="col-title">Título da Coluna</Label>
            <Input
              id="col-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex: Domingo"
            />
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="secondary"
              onClick={() => onOpenChange(false)}
            >
              Cancelar
            </Button>
            <Button type="submit">Salvar</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// --- WhiteboardDialog Component ---
function WhiteboardDialog({
  isOpen,
  onOpenChange,
  whiteboard,
  onSave,
  onDelete,
  allClasses,
}: {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  whiteboard?: Whiteboard;
  onSave: (data: Omit<Whiteboard, 'id' | 'columnId'>) => void;
  onDelete: (id: string) => void;
  allClasses: ClassData[];
}) {
  const [title, setTitle] = useState(whiteboard?.title || '');
  const [startTime, setStartTime] = useState(
    whiteboard?.classTime?.split(' - ')[0] || '08:00'
  );
  const [endTime, setEndTime] = useState(
    whiteboard?.classTime?.split(' - ')[1] || '10:00'
  );
  const [labelColor, setLabelColor] = useState(whiteboard?.labelColor);
  const [classId, setClassId] = useState<string | undefined>(whiteboard?.classId);

  const { toast } = useToast();

  useEffect(() => {
    if (isOpen) {
        if (whiteboard) {
            setTitle(whiteboard.title);
            const [start, end] = whiteboard.classTime?.split(' - ') || ['08:00', '10:00'];
            setStartTime(start);
            setEndTime(end);
            setLabelColor(whiteboard.labelColor);
            setClassId(whiteboard.classId);
        } else {
            setTitle('');
            setStartTime('08:00');
            setEndTime('10:00');
            setLabelColor(undefined);
            setClassId(undefined);
        }
    }
  }, [isOpen, whiteboard]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      toast({
        title: 'Título é obrigatório',
        description: 'Por favor, dê um título ao seu quadro.',
        variant: 'destructive',
      });
      return;
    }
    onSave({
      title,
      classTime: `${startTime} - ${endTime}`,
      cards: whiteboard?.cards || [],
      labelColor,
      classId,
    });
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>
              {whiteboard ? 'Editar Quadro' : 'Novo Quadro'}
            </DialogTitle>
             <DialogDescription>
              Organize um bloco de tempo no seu dia.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="wb-title" className="text-right">
                Título
              </Label>
              <Input
                id="wb-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="col-span-3"
                placeholder="Ex: Aula de Reforço"
              />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label className="text-right">Horário</Label>
              <div className="col-span-3 flex items-center gap-2">
                <Input
                  type="time"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                />
                <span>até</span>
                <Input
                  type="time"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                />
              </div>
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="class-select" className="text-right">
                    Turma
                </Label>
                <Select value={classId} onValueChange={setClassId}>
                    <SelectTrigger className="col-span-3">
                        <SelectValue placeholder="Associar a uma turma..." />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="none">Nenhuma</SelectItem>
                        {allClasses.map(c => (
                            <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label className="text-right">Etiqueta</Label>
              <div className="col-span-3 flex gap-2">
                {colorPalette.map((color) => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => setLabelColor(color)}
                    className={`h-8 w-8 rounded-full border-2 ${
                      labelColor === color
                        ? 'border-primary'
                        : 'border-transparent'
                    }`}
                    style={{ backgroundColor: color }}
                  />
                ))}
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setLabelColor(undefined)}
                >
                  Limpar
                </Button>
              </div>
            </div>
          </div>
          <DialogFooter>
            {whiteboard && (
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button
                    type="button"
                    variant="destructive"
                    className="mr-auto"
                  >
                    <Trash2 className="mr-2" /> Excluir Quadro
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Tem certeza?</AlertDialogTitle>
                    <AlertDialogDescription>
                      Isso excluirá o quadro e todas as suas tarefas. Esta ação
                      não pode ser desfeita.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancelar</AlertDialogCancel>
                    <AlertDialogAction
                      onClick={() => onDelete(whiteboard.id)}
                      className="bg-destructive hover:bg-destructive/90"
                    >
                      Excluir
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            )}
            <Button
              type="button"
              variant="secondary"
              onClick={() => onOpenChange(false)}
            >
              Cancelar
            </Button>
            <Button type="submit">Salvar</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// --- CardDialog Component ---
function CardDialog({
  isOpen,
  onOpenChange,
  card,
  onSave,
}: {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  card?: CardItem;
  onSave: (data: Omit<CardItem, 'id' | 'completed'>) => void;
}) {
  const [title, setTitle] = useState(card?.title || '');
  const [description, setDescription] = useState(card?.description || '');
  const [type, setType] = useState(card?.type || 'Text');
  const [attachment, setAttachment] = useState(card?.attachment || '');
  const [labelColor, setLabelColor] = useState(card?.labelColor);
  const { toast } = useToast();

  useEffect(() => {
    if (isOpen) {
      if (card) {
        setTitle(card.title);
        setDescription(card.description || '');
        setType(card.type || 'Text');
        setAttachment(card.attachment || '');
        setLabelColor(card.labelColor);
      } else {
        setTitle('');
        setDescription('');
        setType('Text');
        setAttachment('');
        setLabelColor(undefined);
      }
    }
  }, [isOpen, card]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      toast({
        title: 'Título é obrigatório',
        description: 'Por favor, dê um título à tarefa.',
        variant: 'destructive',
      });
      return;
    }
    onSave({ title, description, type, attachment, labelColor });
    onOpenChange(false);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>{card ? 'Editar Tarefa' : 'Nova Tarefa'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="card-title">Título</Label>
              <Input
                id="card-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Nome da tarefa"
              />
            </div>
            <div className="space-y-2">
              <Label>Etiqueta</Label>
              <div className="flex gap-2">
                {colorPalette.map((color) => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => setLabelColor(color)}
                    className={`h-7 w-7 rounded-full border-2 ${
                      labelColor === color
                        ? 'border-primary'
                        : 'border-transparent'
                    }`}
                    style={{ backgroundColor: color }}
                  />
                ))}
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setLabelColor(undefined)}
                >
                  Limpar
                </Button>
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="card-type">Tipo</Label>
              <Select
                value={type}
                onValueChange={(value) => setType(value as any)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Text">Texto</SelectItem>
                  <SelectItem value="Link">Link</SelectItem>
                  <SelectItem value="Upload">Upload</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {type === 'Link' && (
              <div className="space-y-2">
                <Label htmlFor="card-attachment">URL</Label>
                <Input
                  id="card-attachment"
                  value={attachment}
                  onChange={(e) => setAttachment(e.target.value)}
                  placeholder="https://exemplo.com"
                />
              </div>
            )}
            {type === 'Upload' && (
              <div className="space-y-2">
                <Label htmlFor="card-upload">Arquivo</Label>
                <Input id="card-upload" type="file" />
                {attachment && (
                  <p className="text-sm text-muted-foreground">
                    Arquivo atual: {attachment}
                  </p>
                )}
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="card-description">Descrição</Label>
              <Textarea
                id="card-description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Adicione mais detalhes..."
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="secondary"
              onClick={() => onOpenChange(false)}
            >
              Cancelar
            </Button>
            <Button type="submit">Salvar Tarefa</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
