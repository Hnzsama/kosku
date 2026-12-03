import { Link } from '@inertiajs/react';
import { ArrowRight, BedDouble } from 'lucide-react';
import {
    Label,
    PolarGrid,
    PolarRadiusAxis,
    RadialBar,
    RadialBarChart,
} from 'recharts';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { type ChartConfig, ChartContainer } from '@/components/ui/chart';
import { index as roomsIndex } from '@/routes/admin/rooms';
import type { OccupancySummary } from '../types';

interface DashboardOccupancyChartProps {
    occupancy: OccupancySummary;
}

const chartConfig = {
    occupied: {
        label: 'Terisi',
        color: 'var(--chart-2)',
    },
} satisfies ChartConfig;

export function DashboardOccupancyChart({
    occupancy,
}: DashboardOccupancyChartProps) {
    const endAngle = Math.round((occupancy.occupancy_rate / 100) * 360);
    const chartData = [
        {
            name: 'occupied',
            value: occupancy.occupancy_rate,
            fill: 'var(--color-occupied)',
        },
    ];

    return (
        <Card>
            <CardHeader className="flex flex-row items-start justify-between gap-2 pb-2">
                <div className="flex flex-col gap-1">
                    <CardTitle className="flex items-center gap-2 text-base">
                        <BedDouble className="size-4 text-primary" />
                        Okupansi Kamar
                    </CardTitle>
                    <CardDescription>
                        {occupancy.occupied_rooms} dari {occupancy.total_rooms} unit terisi
                    </CardDescription>
                </div>
                <Button variant="ghost" size="sm" asChild>
                    <Link href={roomsIndex()}>
                        Kamar
                        <ArrowRight data-icon="inline-end" />
                    </Link>
                </Button>
            </CardHeader>
            <CardContent className="flex flex-col items-center gap-3">
                <ChartContainer
                    config={chartConfig}
                    className="mx-auto aspect-square h-44"
                >
                    <RadialBarChart
                        data={chartData}
                        startAngle={90}
                        endAngle={90 - endAngle}
                        innerRadius={62}
                        outerRadius={86}
                    >
                        <PolarGrid
                            gridType="circle"
                            radialLines={false}
                            stroke="none"
                            className="first:fill-muted last:fill-background"
                            polarRadius={[68, 56]}
                        />
                        <RadialBar dataKey="value" background cornerRadius={10} />
                        <PolarRadiusAxis
                            tick={false}
                            tickLine={false}
                            axisLine={false}
                        >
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
                                                    className="fill-foreground text-3xl font-bold tabular-nums"
                                                >
                                                    {occupancy.occupancy_rate}%
                                                </tspan>
                                                <tspan
                                                    x={viewBox.cx}
                                                    y={(viewBox.cy || 0) + 22}
                                                    className="fill-muted-foreground text-xs"
                                                >
                                                    Terisi
                                                </tspan>
                                            </text>
                                        );
                                    }
                                    return null;
                                }}
                            />
                        </PolarRadiusAxis>
                    </RadialBarChart>
                </ChartContainer>

                <div className="flex flex-wrap justify-center gap-1.5">
                    <Badge variant="secondary">
                        Kosong: {occupancy.available_rooms}
                    </Badge>
                    <Badge variant="outline">
                        Booked: {occupancy.booked_rooms}
                    </Badge>
                    {occupancy.maintenance_rooms > 0 && (
                        <Badge variant="outline">
                            Perbaikan: {occupancy.maintenance_rooms}
                        </Badge>
                    )}
                </div>
            </CardContent>
        </Card>
    );
}
