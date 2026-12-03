import { Building2 } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts';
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
import type { RoomTypeOccupancyItem } from '../types';

interface DashboardRoomTypeChartProps {
    data: RoomTypeOccupancyItem[];
}

const chartConfig = {
    occupied: {
        label: 'Terisi',
        color: 'var(--chart-2)',
    },
    available: {
        label: 'Tersedia / Lainnya',
        color: 'var(--chart-3)',
    },
} satisfies ChartConfig;

export function DashboardRoomTypeChart({
    data,
}: DashboardRoomTypeChartProps) {
    return (
        <Card>
            <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-base">
                    <Building2 className="size-4 text-primary" />
                    Hunian per Tipe Kamar
                </CardTitle>
                <CardDescription>
                    Perbandingan kamar terisi dan tersedia per tipe.
                </CardDescription>
            </CardHeader>
            <CardContent>
                {data.length === 0 ? (
                    <div className="flex h-48 items-center justify-center rounded-lg border border-dashed text-sm text-muted-foreground">
                        Belum ada tipe kamar.
                    </div>
                ) : (
                    <ChartContainer config={chartConfig} className="h-56 w-full">
                        <BarChart
                            accessibilityLayer
                            data={data}
                            layout="vertical"
                            margin={{ left: 0, right: 12 }}
                        >
                            <CartesianGrid horizontal={false} />
                            <YAxis
                                dataKey="name"
                                type="category"
                                tickLine={false}
                                tickMargin={8}
                                axisLine={false}
                                width={95}
                            />
                            <XAxis type="number" hide allowDecimals={false} />
                            <ChartTooltip
                                cursor={false}
                                content={<ChartTooltipContent />}
                            />
                            <ChartLegend content={<ChartLegendContent />} />
                            <Bar
                                dataKey="occupied"
                                stackId="rooms"
                                fill="var(--color-occupied)"
                                radius={[0, 0, 0, 0]}
                            />
                            <Bar
                                dataKey="available"
                                stackId="rooms"
                                fill="var(--color-available)"
                                radius={[0, 4, 4, 0]}
                            />
                        </BarChart>
                    </ChartContainer>
                )}
            </CardContent>
        </Card>
    );
}
