'use client';

import { useState } from 'react';
import { summarizeContent } from '@/ai/flows/summarize-content';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
  DialogClose,
} from '@/components/ui/dialog';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Sparkles, Loader, AlertTriangle } from 'lucide-react';
import { ScrollArea } from '../ui/scroll-area';
import { Progress } from '../ui/progress';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';

type ContentSummaryProps = {
  contentToSummarize: string;
};

type SummaryData = {
  attentionAndFocus: number;
  operationalMemory: number;
  spatialVision: number;
  logicalReasoning: number;
  problemSolving: number;
  decisionMaking: number;
  criticalThinking: number;
  creativity: number;
  collaborationAndLeadership: number;
};

const skillLabels: Record<keyof SummaryData, string> = {
  attentionAndFocus: 'Atenção e Foco',
  operationalMemory: 'Memória Operacional',
  spatialVision: 'Visão Espacial',
  logicalReasoning: 'Raciocínio Lógico',
  problemSolving: 'Solução de Problemas',
  decisionMaking: 'Tomada de Decisão',
  criticalThinking: 'Pensamento Crítico',
  creativity: 'Criatividade',
  collaborationAndLeadership: 'Colaboração e Liderança',
};


export function ContentSummary({ contentToSummarize }: ContentSummaryProps) {
  const [summary, setSummary] = useState<SummaryData | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isOpen, setIsOpen] = useState(false);

  const handleSummarize = async () => {
    setError(null);
    setIsLoading(true);
    setSummary(null);
    try {
      const result = await summarizeContent({ content: contentToSummarize });
      setSummary(result);
    } catch (e) {
      setError('Failed to generate summary. Please try again.');
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  const handleOpenChange = (open: boolean) => {
    setIsOpen(open);
    if (open) {
      handleSummarize();
    } else {
      // Reset state when closing
      setSummary(null);
      setError(null);
      setIsLoading(false);
    }
  }

  const chartData = summary
  ? Object.entries(summary).map(([key, value]) => ({
      name: skillLabels[key as keyof SummaryData],
      Potencial: value,
    }))
  : [];

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button variant="outline" className="border-accent text-accent hover:bg-accent/10">
          <Sparkles className="mr-2 h-4 w-4" />
          Análise Cognitiva
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="text-accent" />
            Análise Cognitiva do Conteúdo
          </DialogTitle>
          <DialogDescription>
            Análise gerada por IA sobre as habilidades cognitivas que este conteúdo ajuda a desenvolver.
          </DialogDescription>
        </DialogHeader>
        <div className="py-4">
          {isLoading && (
            <div className="flex flex-col items-center justify-center gap-2 p-8 text-muted-foreground">
              <Loader className="h-8 w-8 animate-spin" />
              <p>Gerando análise...</p>
            </div>
          )}
          {error && (
            <Alert variant="destructive">
              <AlertTriangle className="h-4 w-4" />
              <AlertTitle>Erro</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
          {summary && (
            <div className="space-y-6">
              <div className="space-y-4 rounded-md border p-4">
                {Object.entries(summary).map(([key, value]) => (
                  <div key={key}>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="font-medium">{skillLabels[key as keyof SummaryData]}</span>
                      <span className="text-muted-foreground">{value}%</span>
                    </div>
                    <Progress value={value} className="h-2" />
                  </div>
                ))}
              </div>
              <div className="h-[350px] w-full">
                 <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={chartData}
                      layout="vertical"
                      margin={{
                        top: 5,
                        right: 20,
                        left: 80,
                        bottom: 5,
                      }}
                    >
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis type="number" domain={[0, 100]} tickFormatter={(value) => `${value}%`} />
                      <YAxis type="category" dataKey="name" width={120} tick={{ fontSize: 12 }} />
                      <Tooltip 
                        formatter={(value: number) => [`${value}%`, 'Potencial']} 
                        cursor={{ fill: 'hsl(var(--muted))' }}
                      />
                      <Bar dataKey="Potencial" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
              </div>
            </div>
          )}
        </div>
        <DialogFooter>
          <DialogClose asChild>
            <Button type="button" variant="secondary">
              Fechar
            </Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
