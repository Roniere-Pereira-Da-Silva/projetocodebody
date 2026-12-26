'use client';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@/components/ui/card';
import { Clock } from 'lucide-react';

type LearningTimeDataPoint = {
  name: string;
  'Tempo (horas)': number;
};

type LearningTimeChartProps = {
  data: LearningTimeDataPoint[];
};

export function LearningTimeChart({ data }: LearningTimeChartProps) {
  const totalHours = data.reduce((acc, item) => acc + item['Tempo (horas)'], 0);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Tempo de Aprendizagem por Tipo de Conteúdo</CardTitle>
        <CardDescription>
          Tempo total que o aluno participou das aulas. O cálculo soma a duração
          dos conteúdos nos dias de presença.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-4">
          <div className="flex flex-col justify-center space-y-4 md:col-span-1">
            <div className="rounded-lg border p-4 text-center">
              <Clock className="mx-auto h-8 w-8 text-primary" />
              <h4 className="mt-2 text-sm text-muted-foreground">
                Tempo Total de Presença
              </h4>
              <p className="text-3xl font-bold">{totalHours.toFixed(1)}h</p>
            </div>
          </div>
          <div className="h-[300px] md:col-span-3">
            {data.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={data}
                  margin={{
                    top: 5,
                    right: 30,
                    left: 20,
                    bottom: 5,
                  }}
                >
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" />
                  <YAxis
                    label={{
                      value: 'Horas',
                      angle: -90,
                      position: 'insideLeft',
                    }}
                  />
                  <Tooltip
                    formatter={(value: number) => [
                      `${value.toFixed(2)} horas`,
                      'Tempo',
                    ]}
                  />
                  <Legend />
                  <Bar
                    dataKey="Tempo (horas)"
                    fill="hsl(var(--primary))"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-muted-foreground">
                <p>Nenhum dado de duração para exibir.</p>
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
