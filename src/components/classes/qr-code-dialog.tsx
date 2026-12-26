'use client';

import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import QRCode from 'qrcode.react';
import { Input } from '../ui/input';
import { Button } from '../ui/button';
import { Copy } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

type QrCodeDialogProps = {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  classId: string;
  date: string;
};

export function QrCodeDialog({ isOpen, onOpenChange, classId, date }: QrCodeDialogProps) {
  const [url, setUrl] = useState('');
  const { toast } = useToast();

  useEffect(() => {
    if (typeof window !== 'undefined' && classId && date) {
      const origin = window.location.origin;
      setUrl(`${origin}/checkin/${classId}/${date}`);
    }
  }, [classId, date, isOpen]);

  const handleCopy = () => {
    navigator.clipboard.writeText(url);
    toast({
      title: 'Copiado!',
      description: 'O link de check-in foi copiado para a área de transferência.',
    });
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>QR Code para Chamada</DialogTitle>
          <DialogDescription>
            Peça para os alunos escanearem este código para registrar a presença.
            O QR Code é válido para a aula do dia {date ? new Date(date.replace(/-/g, '/')).toLocaleDateString('pt-BR') : ''}.
          </DialogDescription>
        </DialogHeader>
        <div className="flex items-center justify-center p-4">
          {url ? (
            <QRCode value={url} size={256} />
          ) : (
            <div className="h-[256px] w-[256px] flex items-center justify-center bg-gray-100 rounded-md">
              <p className="text-gray-500">Gerando QR Code...</p>
            </div>
          )}
        </div>
        <div className="flex items-center space-x-2">
            <Input value={url} readOnly />
            <Button type="button" size="sm" onClick={handleCopy}>
                <span className="sr-only">Copiar</span>
                <Copy className="h-4 w-4" />
            </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
