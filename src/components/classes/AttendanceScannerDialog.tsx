'use client';

import { useEffect, useRef, useState } from 'react';
import { Html5Qrcode, Html5QrcodeScannerState } from 'html5-qrcode';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '../ui/button';
import { Alert, AlertTitle, AlertDescription } from '../ui/alert';
import { CameraOff } from 'lucide-react';

type AttendanceScannerDialogProps = {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  onStudentScanned: (studentId: string) => void;
};

const qrcodeRegionId = 'qr-code-reader-region';

export function AttendanceScannerDialog({
  isOpen,
  onOpenChange,
  onStudentScanned,
}: AttendanceScannerDialogProps) {
  // Use a ref to hold the scanner instance so it persists across re-renders
  const scannerRef = useRef<Html5Qrcode | null>(null);
  // Use a ref to hold the latest callback function to avoid re-triggering the effect
  const onStudentScannedRef = useRef(onStudentScanned);
  const [permissionError, setPermissionError] = useState(false);

  // Keep the callback ref updated with the latest function from props
  useEffect(() => {
    onStudentScannedRef.current = onStudentScanned;
  }, [onStudentScanned]);

  useEffect(() => {
    // Initialize the scanner instance only once
    if (!scannerRef.current) {
      scannerRef.current = new Html5Qrcode(qrcodeRegionId, {
        verbose: false, // Set to true for more logs
      });
    }
    const html5QrCode = scannerRef.current;

    const qrCodeSuccessCallback = (decodedText: string, decodedResult: any) => {
      // Use the ref to call the latest callback
      onStudentScannedRef.current(decodedText);
    };
    
    const qrCodeErrorCallback = (errorMessage: string) => {
      // This callback is called frequently, so we can ignore non-critical errors.
    };

    if (isOpen) {
      setPermissionError(false);
      const config = { fps: 10, qrbox: { width: 250, height: 250 } };
      
      html5QrCode
        .start(
          { facingMode: 'environment' },
          config,
          qrCodeSuccessCallback,
          qrCodeErrorCallback
        )
        .catch((err) => {
          console.error(`Unable to start scanning, error: ${err}`);
          setPermissionError(true);
        });
    } else {
      // Check scanner state before trying to stop it
      if (html5QrCode.getState() === Html5QrcodeScannerState.SCANNING) {
        html5QrCode.stop().catch((err) => {
          console.error('Failed to stop the scanner.', err);
        });
      }
    }

    // Cleanup function to stop the scanner when the component unmounts
    return () => {
       if (html5QrCode && html5QrCode.getState() === Html5QrcodeScannerState.SCANNING) {
        html5QrCode.stop().catch((err) => {
          console.error('Failed to stop the scanner on cleanup.', err);
        });
      }
    };
  }, [isOpen]); // This effect now only depends on `isOpen`

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Escanear QR Code do Aluno</DialogTitle>
          <DialogDescription>
            Aponte a câmera para o QR code do aluno. A presença será registrada
            automaticamente.
          </DialogDescription>
        </DialogHeader>
        
        {permissionError ? (
            <Alert variant="destructive">
                <CameraOff className="h-4 w-4" />
                <AlertTitle>Acesso à Câmera Negado</AlertTitle>
                <AlertDescription>
                    Para escanear, por favor, permita o acesso à câmera nas configurações do seu navegador.
                </AlertDescription>
            </Alert>
        ) : (
             <div id={qrcodeRegionId} className="w-full h-auto min-h-[250px] border rounded-md" />
        )}
       
        <DialogFooter>
          <Button variant="secondary" onClick={() => onOpenChange(false)}>
            Fechar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
