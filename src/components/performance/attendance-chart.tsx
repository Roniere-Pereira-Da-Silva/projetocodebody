'use client';
import {
  PieChart,
  Pie,
  Cell,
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

type AttendanceData = {
  present: number;
  absent: number;
  late: number;
};

type AttendanceChartProps = {
  data: AttendanceData;
};

const COLORS = {
  present: '#22c55e', // green-500
  absent: '#ef4444', // red-500
  late: '#f97316',   // orange-500
};

const chartDataLabels = {
  present: 'Presenças',
  absent: 'Faltas',
  late: 'Atrasos',
};

export function AttendanceChart({ data }: AttendanceChartProps) {
  const chartData = Object.entries(data).map(([key, value]) => ({
    name: chartDataLabels[key as keyof typeof chartDataLabels],
    value,
  })).filter(item => item.value > 0);

  const totalRecords = data.present + data.absent + data.late;
  const attendanceRate = totalRecords > 0 ? Math.round(((data.present + data.late) / totalRecords) * 100) : 0;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Resumo de Frequência</CardTitle>
        <CardDescription>
          Visão geral da frequência do aluno no período selecionado.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="flex h-[250px] flex-col items-center justify-center">
            {totalRecords > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                    <Pie
                    data={chartData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                    label={({
                        cx,
                        cy,
                        midAngle,
                        innerRadius,
                        outerRadius,
                        percent,
                    }) => {
                        const radius = innerRadius + (outerRadius - innerRadius) * 0.5;
                        const x = cx + radius * Math.cos(-midAngle * (Math.PI / 180));
                        const y = cy + radius * Math.sin(-midAngle * (Math.PI / 180));
                        return (
                        <text
                            x={x}
                            y={y}
                            fill="white"
                            textAnchor={x > cx ? 'start' : 'end'}
                            dominantBaseline="central"
                            className="text-xs font-bold"
                        >
                            {`${(percent * 100).toFixed(0)}%`}
                        </text>
                        );
                    }}
                    >
                    {chartData.map((entry, index) => (
                        <Cell
                        key={`cell-${index}`}
                        fill={COLORS[Object.keys(data).filter(k => data[k as keyof typeof data] > 0)[index] as keyof typeof COLORS]}
                        />
                    ))}
                    </Pie>
                    <Tooltip />
                    <Legend />
                </PieChart>
                </ResponsiveContainer>
            ) : (
                <div className="flex flex-col items-center justify-center text-muted-foreground">
                    <p>Nenhum dado de frequência</p>
                    <p>para o período selecionado.</p>
                </div>
            )}
          </div>
          <div className="flex flex-col justify-center space-y-2">
            <div className="rounded-lg border p-3">
              <h4 className="text-sm text-muted-foreground">Taxa de Presença (incl. atrasos)</h4>
              <p className="text-2xl font-bold">{attendanceRate}%</p>
            </div>
            <div className="rounded-lg border p-3">
              <h4 className="text-sm text-muted-foreground">Total de Faltas</h4>
              <p className="text-2xl font-bold">{data.absent}</p>
            </div>
             <div className="rounded-lg border p-3">
              <h4 className="text-sm text-muted-foreground">Total de Atrasos</h4>
              <p className="text-2xl font-bold">{data.late}</p>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
