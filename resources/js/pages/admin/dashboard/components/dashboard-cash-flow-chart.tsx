import { Link } from '@inertiajs/react';
import { ArrowRight, TrendingUp } from 'lucide-react';
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from 'recharts';
import { Button } from '@/components/ui/button';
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
import { cashFlow } from '@/routes/admin/reports';
import type { CashFlowTrendPoint } from '../types';

interface DashboardCashFlowChartProps {
    data: CashFlowTrendPoint[];
    isOwner: boolean;
}

const chartConfig = {
    income: {
        label: 'Pemasukan',
        color: 'var(--chart-2)',
    },
    expense: {
        label: 'Pengeluaran',
        color: 'var(--chart-1)',
    },
} satisfies ChartConfig;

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

export function DashboardCashFlowChart({
    data,
    isOwner,
}: DashboardCashFlowChartProps) {
    return (
        <Card className="lg:col-span-2">
            <CardHeader className="flex flex-row items-start justify-between gap-2">
                <div className="flex flex-col gap-1">
                    <CardTitle className="flex items-center gap-2 text-base">
                        <TrendingUp className="size-4 text-primary" />
                        Tren Arus Kas 6 Bulan Terakhir
                    </CardTitle>
                    <CardDescription>
                        Kurva pemasukan sewa lunas vs pengeluaran operasional bulanan.
                    </CardDescription>
                </div>
                {isOwner && (
                    <Button variant="ghost" size="sm" asChild>
                        <Link href={cashFlow()}>
                            Detail
                            <ArrowRight data-icon="inline-end" />
                        </Link>
                    </Button>
                )}
            </CardHeader>
            <CardContent>
                <ChartContainer config={chartConfig} className="h-64 w-full">
                    <AreaChart
                        accessibilityLayer
                        data={data}
                        margin={{ top: 8, right: 12, left: 0, bottom: 0 }}
                    >
                        <defs>
                            <linearGradient id="fillIncome" x1="0" y1="0" x2="0" y2="1">
                                <stop
                                    offset="5%"
                                    stopColor="var(--color-income)"
                                    stopOpacity={0.5}
                                />
                                <stop
                                    offset="95%"
                                    stopColor="var(--color-income)"
                                    stopOpacity={0.05}
                                />
                            </linearGradient>
                            <linearGradient id="fillExpense" x1="0" y1="0" x2="0" y2="1">
                                <stop
                                    offset="5%"
                                    stopColor="var(--color-expense)"
                                    stopOpacity={0.45}
                                />
                                <stop
                                    offset="95%"
                                    stopColor="var(--color-expense)"
                                    stopOpacity={0.05}
                                />
                            </linearGradient>
                        </defs>
                        <CartesianGrid vertical={false} />
                        <XAxis
                            dataKey="label"
                            tickLine={false}
                            axisLine={false}
                            tickMargin={8}
                        />
                        <YAxis
                            tickLine={false}
                            axisLine={false}
                            width={54}
                            tickFormatter={(val) => formatAxisRupiah(Number(val))}
                        />
                        <ChartTooltip
                            cursor={false}
                            content={
                                <ChartTooltipContent
                                    indicator="dot"
                                    formatter={(value, name) => (
                                        <div className="flex w-full items-center justify-between gap-4">
                                            <span className="text-muted-foreground">
                                                {chartConfig[
                                                    name as keyof typeof chartConfig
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
                        <Area
                            dataKey="expense"
                            type="monotone"
                            fill="url(#fillExpense)"
                            stroke="var(--color-expense)"
                            strokeWidth={2}
                        />
                        <Area
                            dataKey="income"
                            type="monotone"
                            fill="url(#fillIncome)"
                            stroke="var(--color-income)"
                            strokeWidth={2}
                        />
                    </AreaChart>
                </ChartContainer>
            </CardContent>
        </Card>
    );
}
