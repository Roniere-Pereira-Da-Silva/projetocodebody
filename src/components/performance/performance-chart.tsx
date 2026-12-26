'use client';
import {
  LineChart,
  Line,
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

type PerformanceDataPoint = {
  date: string;
  'Progresso da Turma': number;
  'Progresso do Aluno': number;
};

type PerformanceChartProps = {
  data: PerformanceDataPoint[];
};

export function PerformanceChart({ data }: PerformanceChartProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Progresso de Conteúdo: Aluno vs. Turma</CardTitle>
        <CardDescription>
          Acompanhe o progresso do aluno em comparação com o total de conteúdos
          e aulas disponibilizadas para a turma.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="h-[300px]">
          {data.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={data}
                margin={{
                  top: 5,
                  right: 30,
                  left: 20,
                  bottom: 5,
                }}
              >
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" />
                <YAxis
                  allowDecimals={false}
                  label={{
                    value: 'Lições Acumuladas',
                    angle: -90,
                    position: 'insideLeft',
                    style: { textAnchor: 'middle' },
                  }}
                />
                <Tooltip />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="Progresso da Turma"
                  stroke="hsl(var(--primary))"
                  activeDot={{ r: 8 }}
                  strokeWidth={2}
                />
                <Line
                  type="monotone"
                  dataKey="Progresso do Aluno"
                  stroke="hsl(var(--chart-2))"
                  activeDot={{ r: 6 }}
                  strokeWidth={2}
                  strokeDasharray="3 3"
                />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex h-full items-center justify-center text-muted-foreground">
              <p>Nenhum conteúdo encontrado para o período selecionado.</p>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
