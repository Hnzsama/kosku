import { Link } from '@inertiajs/react';
import { ArrowRight, Receipt } from 'lucide-react';
import { Cell, Label, Pie, PieChart } from 'recharts';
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
    ChartTooltip,
    ChartTooltipContent,
} from '@/components/ui/chart';
import { index as invoicesIndex } from '@/routes/admin/invoices';
import type { InvoiceBreakdownItem } from '../types';

interface DashboardInvoiceChartProps {
    data: InvoiceBreakdownItem[];
}

const STATUS_COLORS: Record<InvoiceBreakdownItem['status'], string> = {
    paid: 'var(--chart-2)',
    unpaid: 'var(--chart-4)',
    overdue: 'var(--chart-1)',
};

const chartConfig = {
    paid: { label: 'Lunas', color: 'var(--chart-2)' },
    unpaid: { label: 'Belum Lunas', color: 'var(--chart-4)' },
    overdue: { label: 'Jatuh Tempo', color: 'var(--chart-1)' },
} satisfies ChartConfig;

function formatRupiah(amount: number): string {
    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
    }).format(amount);
}

export function DashboardInvoiceChart({ data }: DashboardInvoiceChartProps) {
    const totalCount = data.reduce((sum, item) => sum + item.count, 0);
    const pieData = data
        .filter((item) => item.count > 0)
        .map((item) => ({
            ...item,
            fill: STATUS_COLORS[item.status],
        }));

    return (
        <Card>
            <CardHeader className="flex flex-row items-start justify-between gap-2 pb-2">
                <div className="flex flex-col gap-1">
                    <CardTitle className="flex items-center gap-2 text-base">
                        <Receipt className="size-4 text-primary" />
                        Status Tagihan
                    </CardTitle>
                    <CardDescription>
                        Distribusi tagihan lunas, aktif, dan terlambat.
                    </CardDescription>
                </div>
                <Button variant="ghost" size="sm" asChild>
                    <Link href={invoicesIndex()}>
                        Tagihan
                        <ArrowRight data-icon="inline-end" />
                    </Link>
                </Button>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
                {totalCount === 0 ? (
                    <div className="flex h-44 items-center justify-center rounded-lg border border-dashed text-sm text-muted-foreground">
                        Belum ada tagihan tercatat.
                    </div>
                ) : (
                    <ChartContainer
                        config={chartConfig}
                        className="mx-auto aspect-square h-44"
                    >
                        <PieChart>
                            <ChartTooltip
                                cursor={false}
                                content={
                                    <ChartTooltipContent
                                        hideLabel
                                        formatter={(_val, _name, item) => (
                                            <div className="flex w-full items-center justify-between gap-4">
                                                <span className="text-muted-foreground">
                                                    {item.payload?.label} ({item.payload?.count})
                                                </span>
                                                <span className="font-mono font-medium tabular-nums">
                                                    {formatRupiah(
                                                        Number(item.payload?.amount ?? 0),
                                                    )}
                                                </span>
                                            </div>
                                        )}
                                    />
                                }
                            />
                            <Pie
                                data={pieData}
                                dataKey="count"
                                nameKey="label"
                                innerRadius={46}
                                outerRadius={70}
                                strokeWidth={3}
                            >
                                {pieData.map((entry) => (
                                    <Cell key={entry.status} fill={entry.fill} />
                                ))}
                                <Label
                                    content={({ viewBox }) => {
                                        if (
                                            viewBox &&
                                            'cx' in viewBox &&
                                            'cy' in viewBox
                                        ) {
                                            return (
                                                <text
                                                    x={viewBox.cx}
                                                    y={viewBox.cy}
                                                    textAnchor="middle"
                                                    dominantBaseline="middle"
                                                >
                                                    <tspan
                                                        x={viewBox.cx}
                                                        y={viewBox.cy}
                                                        className="fill-foreground text-2xl font-bold tabular-nums"
                                                    >
                                                        {totalCount}
                                                    </tspan>
                                                    <tspan
                                                        x={viewBox.cx}
                                                        y={(viewBox.cy || 0) + 18}
                                                        className="fill-muted-foreground text-xs"
                                                    >
                                                        Tagihan
                                                    </tspan>
                                                </text>
                                            );
                                        }
                                        return null;
                                    }}
                                />
                            </Pie>
                        </PieChart>
                    </ChartContainer>
                )}

                <div className="flex flex-col gap-1.5">
                    {data.map((item) => (
                        <div
                            key={item.status}
                            className="flex items-center justify-between text-xs"
                        >
                            <span className="flex items-center gap-2 text-muted-foreground">
                                <span
                                    className="size-2.5 rounded-xs"
                                    style={{
                                        backgroundColor: STATUS_COLORS[item.status],
                                    }}
                                />
                                {item.label} ({item.count})
                            </span>
                            <span className="font-mono font-medium tabular-nums text-foreground">
                                {formatRupiah(item.amount)}
                            </span>
                        </div>
                    ))}
                </div>
            </CardContent>
        </Card>
    );
}
