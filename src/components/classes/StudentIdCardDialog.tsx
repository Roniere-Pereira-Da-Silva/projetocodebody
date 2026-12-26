'use client';

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import QRCode from 'qrcode.react';
import type { Student } from '@/lib/types';
import { Avatar, AvatarFallback, AvatarImage } from '../ui/avatar';
import { Badge } from '../ui/badge';

type StudentIdCardDialogProps = {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  student: Student;
};

export function StudentIdCardDialog({
  isOpen,
  onOpenChange,
  student,
}: StudentIdCardDialogProps) {

  const getInitials = (name: string) => {
    if (!name) return '';
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .substring(0, 2)
      .toUpperCase();
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xs">
        <DialogHeader>
          <DialogTitle>Identidade do Aluno</DialogTitle>
          <DialogDescription>
            Este QR code é a identidade única do aluno para o check-in.
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col items-center gap-6 rounded-lg border bg-card p-6">
            <Avatar className="h-24 w-24 border-4 border-primary">
                <AvatarImage src={student.avatar} alt={student.name} data-ai-hint="person face" />
                <AvatarFallback className="text-3xl">{getInitials(student.name)}</AvatarFallback>
            </Avatar>
            <div className="text-center">
                <h3 className="text-xl font-bold text-primary">{student.name}</h3>
                <Badge variant="secondary" className="mt-1">ID: {student.id}</Badge>
            </div>
            <div className="rounded-md border p-2">
                {student.id ? (
                    <QRCode value={student.id} size={180} />
                ) : (
                    <div className="h-[180px] w-[180px] flex items-center justify-center bg-gray-100 rounded-md">
                    <p className="text-gray-500">Gerando QR Code...</p>
                    </div>
                )}
            </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
