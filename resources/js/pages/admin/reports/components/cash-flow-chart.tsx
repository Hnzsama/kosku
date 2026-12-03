import { BarChart3, PieChart as PieChartIcon } from 'lucide-react';
import {
    Bar,
    BarChart,
    CartesianGrid,
    Cell,
    Pie,
    PieChart,
    XAxis,
    YAxis,
} from 'recharts';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import {
    type ChartConfig,
    ChartContainer,
    ChartLegend,
    ChartLegendContent,
    ChartTooltip,
    ChartTooltipContent,
} from '@/components/ui/chart';
import type { ExpenseCategorySummary, MonthlyCashFlow } from '../types';
import { CATEGORY_OR_METHOD_LABELS } from '../types';

interface CashFlowChartProps {
    monthlySeries: MonthlyCashFlow[];
    expenseByCategory: ExpenseCategorySummary[];
    totalExpense: number;
}

const cashFlowConfig = {
    income: {
        label: 'Pemasukan',
        color: 'var(--chart-2)',
    },
    expense: {
        label: 'Pengeluaran',
        color: 'var(--chart-1)',
    },
} satisfies ChartConfig;

const PIE_COLORS = [
    'var(--chart-1)',
    'var(--chart-2)',
    'var(--chart-3)',
    'var(--chart-4)',
    'var(--chart-5)',
];

function formatRupiah(amount: number): string {
    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
    }).format(amount);
}

function formatAxisRupiah(value: number): string {
    if (value >= 1_000_000) {
        return `${(value / 1_000_000).toFixed(1).replace(/\.0$/, '')} jt`;
    }
    if (value >= 1_000) {
        return `${Math.round(value / 1_000)} rb`;
    }
    return String(value);
}

export function CashFlowChart({
    monthlySeries,
    expenseByCategory,
    totalExpense,
}: CashFlowChartProps) {
    const pieData = expenseByCategory.map((item, idx) => ({
        category: item.category,
        label: CATEGORY_OR_METHOD_LABELS[item.category] ?? item.category,
        total: item.total,
        count: item.count,
        fill: PIE_COLORS[idx % PIE_COLORS.length],
    }));

    const pieConfig = pieData.reduce<ChartConfig>((acc, item) => {
        acc[item.category] = {
            label: item.label,
            color: item.fill,
        };
        return acc;
    }, {});

    return (
        <div className="grid gap-4 lg:grid-cols-3">
            <Card className="lg:col-span-2">
                <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-base">
                        <BarChart3 className="size-4 text-primary" />
                        Tren Pemasukan vs Pengeluaran
                    </CardTitle>
                    <CardDescription>
                        Perbandingan arus kas masuk dan keluar per bulan pada rentang terpilih.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    {monthlySeries.length === 0 ? (
                        <div className="flex h-64 items-center justify-center rounded-lg border border-dashed text-sm text-muted-foreground">
                            Belum ada transaksi pada periode ini.
                        </div>
                    ) : (
                        <ChartContainer
                            config={cashFlowConfig}
                            className="h-64 w-full"
                        >
                            <BarChart
                                accessibilityLayer
                                data={monthlySeries}
                                margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
                            >
                                <CartesianGrid vertical={false} />
                                <XAxis
                                    dataKey="label"
                                    tickLine={false}
                                    tickMargin={10}
                                    axisLine={false}
                                />
                                <YAxis
                                    tickLine={false}
                                    axisLine={false}
                                    width={54}
                                    tickFormatter={(val) =>
                                        formatAxisRupiah(Number(val))
                                    }
                                />
                                <ChartTooltip
                                    cursor={false}
                                    content={
                                        <ChartTooltipContent
                                            indicator="dashed"
                                            formatter={(value, name) => (
                                                <div className="flex w-full items-center justify-between gap-4">
                                                    <span className="text-muted-foreground">
                                                        {cashFlowConfig[
                                                            name as keyof typeof cashFlowConfig
                                                        ]?.label ?? name}
                                                    </span>
                                                    <span className="font-mono font-medium tabular-nums">
                                                        {formatRupiah(Number(value))}
                                                    </span>
                                                </div>
                                            )}
                                        />
                                    }
                                />
                                <ChartLegend content={<ChartLegendContent />} />
                                <Bar
                                    dataKey="income"
                                    fill="var(--color-income)"
                                    radius={[4, 4, 0, 0]}
                                />
                                <Bar
                                    dataKey="expense"
                                    fill="var(--color-expense)"
                                    radius={[4, 4, 0, 0]}
                                />
                            </BarChart>
                        </ChartContainer>
                    )}
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-base">
                        <PieChartIcon className="size-4 text-primary" />
                        Komposisi Pengeluaran
                    </CardTitle>
                    <CardDescription>
                        Distribusi biaya operasional berdasarkan kategori.
                    </CardDescription>
                </CardHeader>
                <CardContent className="flex flex-col gap-4">
                    {pieData.length === 0 ? (
                        <div className="flex h-64 items-center justify-center rounded-lg border border-dashed text-sm text-muted-foreground">
                            Belum ada pengeluaran pada periode ini.
                        </div>
                    ) : (
                        <>
                            <ChartContainer
                                config={pieConfig}
                                className="mx-auto aspect-square h-44"
                            >
                                <PieChart>
                                    <ChartTooltip
                                        cursor={false}
                                        content={
                                            <ChartTooltipContent
                                                hideLabel
                                                formatter={(value, _name, item) => (
                                                    <div className="flex w-full items-center justify-between gap-4">
                                                        <span className="text-muted-foreground">
                                                            {item.payload?.label}
                                                        </span>
                                                        <span className="font-mono font-medium tabular-nums">
                                                            {formatRupiah(Number(value))}
                                                        </span>
                                                    </div>
                                                )}
                                            />
                                        }
                                    />
                                    <Pie
                                        data={pieData}
                                        dataKey="total"
                                        nameKey="label"
                                        innerRadius={44}
                                        outerRadius={72}
                                        strokeWidth={3}
                                    >
                                        {pieData.map((entry) => (
                                            <Cell
                                                key={entry.category}
                                                fill={entry.fill}
                                            />
                                        ))}
                                    </Pie>
                                </PieChart>
                            </ChartContainer>

                            <div className="flex flex-col gap-2">
                                {pieData.map((item) => {
                                    const pct =
                                        totalExpense > 0
                                            ? Math.round(
                                                  (item.total / totalExpense) * 100,
                                              )
                                            : 0;
                                    return (
                                        <div
                                            key={item.category}
                                            className="flex items-center justify-between gap-2 text-xs"
                                        >
                                            <div className="flex min-w-0 items-center gap-2">
                                                <span
                                                    className="size-2.5 shrink-0 rounded-xs"
                                                    style={{ backgroundColor: item.fill }}
                                                />
                                                <span className="truncate font-medium text-foreground">
                                                    {item.label}
                                                </span>
                                                <span className="text-muted-foreground">
                                                    ({item.count}x)
                                                </span>
                                            </div>
                                            <span className="shrink-0 font-mono font-medium tabular-nums text-foreground">
                                                {formatRupiah(item.total)} ({pct}%)
                                            </span>
                                        </div>
                                    );
                                })}
                            </div>
                        </>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
