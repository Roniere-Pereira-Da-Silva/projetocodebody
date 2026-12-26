
'use client';

import { useState, useEffect, useMemo, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { SendHorizonal, MessageSquare, ShieldCheck } from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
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

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Skeleton } from '@/components/ui/skeleton';
import useLocalStorage from '@/hooks/use-local-storage';
import { mockUsers, mockMessages } from '@/lib/data';
import type { User as UserType, ChatMessage } from '@/lib/types';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { Badge } from '@/components/ui/badge';

export default function ChatPage() {
  const [users] = useLocalStorage<UserType[]>('users', mockUsers);
  const [messages, setMessages] = useLocalStorage<ChatMessage[]>(
    'messages',
    mockMessages
  );
  const [currentUser, setCurrentUser] = useState<UserType | null>(null);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const { toast } = useToast();
  const scrollAreaRef = useRef<React.ElementRef<typeof ScrollArea>>(null);
  const [isClearChatDialogOpen, setClearChatDialogOpen] = useState(false);

  useEffect(() => {
    const userJson = localStorage.getItem('currentUser');
    if (!userJson) {
      router.push('/');
    } else {
      const user = JSON.parse(userJson) as UserType;
      setCurrentUser(user);
      
      // ISOLAMENTO: Seleciona apenas parceiros da mesma escola
      if (user.role === 'admin') {
        const firstTeacher = users.find((u) => u.role === 'teacher' && u.schoolId === user.schoolId);
        if (firstTeacher) {
          setSelectedUserId(firstTeacher.id);
        }
      } else if (user.role === 'teacher') {
        const admin = users.find((u) => u.role === 'admin' && u.schoolId === user.schoolId);
        if (admin) {
          setSelectedUserId(admin.id);
        }
      }
    }
    setLoading(false);
  }, [router, users]);

  useEffect(() => {
    if (scrollAreaRef.current) {
      const viewport = scrollAreaRef.current.querySelector(
        'div[style*="overflow"]'
      );
      if (viewport) {
        viewport.scrollTop = viewport.scrollHeight;
      }
    }
  }, [messages, selectedUserId]);

  const selectedUser = useMemo(() => {
    if (!currentUser) return null;
    // SEGURANÇA: Garante que só pode selecionar usuários do mesmo tenant
    return users.find((u) => u.id === selectedUserId && u.schoolId === currentUser.schoolId);
  }, [selectedUserId, users, currentUser]);

  const conversationMessages = useMemo(() => {
    if (!currentUser || !selectedUserId) return [];
    return messages
      .filter(
        (msg) =>
          ((msg.senderId === currentUser.id &&
            msg.receiverId === selectedUserId) ||
          (msg.senderId === selectedUserId && msg.receiverId === currentUser.id)) &&
          (msg.tenantId === currentUser.schoolId) // FILTRO DE TENANT
      )
      .sort(
        (a, b) =>
          new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
      );
  }, [messages, currentUser, selectedUserId]);

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim() || !currentUser || !selectedUserId) return;

    const newMessage: ChatMessage = {
      id: `msg-${Date.now()}`,
      senderId: currentUser.id,
      receiverId: selectedUserId,
      text: message.trim(),
      timestamp: new Date().toISOString(),
      tenantId: currentUser.schoolId // REGISTRA TENANT NO ENVIO
    };

    setMessages((prev) => [...prev, newMessage]);
    setMessage('');
  };

  const handleClearChat = () => {
    if (!currentUser || !selectedUserId) return;
    setMessages((prev) =>
      prev.filter(
        (msg) =>
          !(
            ((msg.senderId === currentUser.id &&
              msg.receiverId === selectedUserId) ||
            (msg.senderId === selectedUserId &&
              msg.receiverId === currentUser.id)) &&
            msg.tenantId === currentUser.schoolId
          )
      )
    );
    toast({
      title: 'Conversa Limpa',
      description: 'As mensagens desta conversa foram removidas.',
    });
    setClearChatDialogOpen(false);
  };

  const getInitials = (name: string | undefined) => {
    if (!name) return '';
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .substring(0, 2)
      .toUpperCase();
  };

  if (loading || !currentUser) {
    return (
      <div className="flex h-full flex-col border-t">
        <Skeleton className="h-full w-full" />
      </div>
    );
  }

  return (
    <>
      <div className="flex h-full flex-col border-t bg-card">
        {selectedUser ? (
          <>
            <header className="flex items-center justify-between gap-4 border-b p-4">
              <div className="flex items-center gap-4">
                <Avatar>
                  <AvatarImage
                    src={selectedUser.avatar}
                    alt={selectedUser.name}
                    data-ai-hint="person face"
                  />
                  <AvatarFallback>
                    {getInitials(selectedUser.name)}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg font-semibold">
                        {selectedUser.name}
                    </h2>
                    <Badge variant="outline" className="bg-green-50 text-[10px] text-green-700 border-green-200 gap-1 h-5">
                        <ShieldCheck className="h-3 w-3" /> Conexão Protegida
                    </Badge>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {selectedUser.role === 'admin'
                      ? 'Administrador'
                      : 'Professor'} • {currentUser.schoolName}
                  </p>
                </div>
              </div>
              <Button
                variant="destructive"
                size="sm"
                onClick={() => setClearChatDialogOpen(true)}
                disabled={conversationMessages.length === 0}
              >
                Limpar Conversa
              </Button>
            </header>

            <ScrollArea
              className="flex-1 bg-muted/20 p-4"
              ref={scrollAreaRef}
            >
              <div className="space-y-4">
                {conversationMessages.map((msg) => (
                  <div
                    key={msg.id}
                    className={cn(
                      'flex items-end gap-2',
                      msg.senderId === currentUser.id
                        ? 'justify-end'
                        : 'justify-start'
                    )}
                  >
                    {msg.senderId !== currentUser.id && (
                      <Avatar className="h-8 w-8">
                        <AvatarImage
                          src={selectedUser.avatar}
                          alt={selectedUser.name}
                          data-ai-hint="person face"
                        />
                        <AvatarFallback>
                          {getInitials(selectedUser.name)}
                        </AvatarFallback>
                      </Avatar>
                    )}
                    <div
                      className={cn(
                        'max-w-xs rounded-lg p-3 lg:max-w-md',
                        msg.senderId === currentUser.id
                          ? 'bg-primary text-primary-foreground'
                          : 'bg-background'
                      )}
                    >
                      <p className="text-sm">{msg.text}</p>
                      <p className="mt-1 text-right text-xs opacity-70">
                        {format(new Date(msg.timestamp), 'p', {
                          locale: ptBR,
                        })}
                      </p>
                    </div>
                    {msg.senderId === currentUser.id && (
                      <Avatar className="h-8 w-8">
                        <AvatarImage
                          src={currentUser.avatar}
                          alt={currentUser.name}
                          data-ai-hint="person face"
                        />
                        <AvatarFallback>
                          {getInitials(currentUser.name)}
                        </AvatarFallback>
                      </Avatar>
                    )}
                  </div>
                ))}
              </div>
            </ScrollArea>

            <footer className="border-t p-4">
              <form
                onSubmit={handleSendMessage}
                className="flex items-center gap-2"
              >
                <Input
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Digite uma mensagem interna..."
                  autoComplete="off"
                />
                <Button type="submit" size="icon" disabled={!message.trim()}>
                  <SendHorizonal className="h-5 w-5" />
                  <span className="sr-only">Enviar</span>
                </Button>
              </form>
            </footer>
          </>
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center text-muted-foreground p-12 text-center">
            <div className="p-6 bg-muted rounded-full mb-4">
                <MessageSquare className="h-16 w-16 opacity-20" />
            </div>
            <h2 className="text-xl font-bold">Ambiente Isolado</h2>
            <p className="mt-2 max-w-xs mx-auto text-sm">
              Você só pode iniciar conversas com profissionais cadastrados na mesma unidade: **{currentUser.schoolName}**.
            </p>
          </div>
        )}
      </div>
      <AlertDialog
        open={isClearChatDialogOpen}
        onOpenChange={setClearChatDialogOpen}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Limpar histórico da conversa?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta ação não pode ser desfeita. Todas as mensagens trocadas com{' '}
              {selectedUser?.name} serão permanentemente removidas.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleClearChat}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Limpar Conversa
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
