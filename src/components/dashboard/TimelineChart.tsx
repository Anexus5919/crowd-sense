"use client";

import React, { useMemo } from "react";
import {
    AreaChart,
    Area,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
    ReferenceLine,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { BarChart3, TrendingUp } from "lucide-react";
import { HourlyStats, DensityLevel } from "@/lib/types";
import { cn } from "@/lib/utils";

interface TimelineChartProps {
    data: HourlyStats[];
    title?: string;
    className?: string;
    compact?: boolean;
}

const densityColors: Record<DensityLevel, string> = {
    low: "#22c55e",
    medium: "#eab308",
    high: "#ef4444",
};

const TimelineChartComponent = ({
    data,
    title = "Crowd Timeline",
    className,
    compact = false,
}: TimelineChartProps) => {
    // Transform data for chart
    const chartData = useMemo(() => {
        return data.map((stat) => ({
            hour: stat.hour,
            time: `${stat.hour.toString().padStart(2, "0")}:00`,
            average: stat.averageCount,
            max: stat.maxCount,
            min: stat.minCount,
            density: stat.densityLevel,
            fill: densityColors[stat.densityLevel],
        }));
    }, [data]);

    // Find peak hour
    const peakHour = useMemo(() => {
        if (data.length === 0) return null;
        return data.reduce((max, curr) =>
            curr.averageCount > max.averageCount ? curr : max
        );
    }, [data]);

    // Current hour
    const currentHour = new Date().getHours();

    // Compact mode - simplified chart
    if (compact) {
        return (
            <div className={cn("h-[150px] w-full", className)}>
                <ResponsiveContainer width="100%" height="100%">
                    <AreaChart
                        data={chartData}
                        margin={{ top: 5, right: 5, left: -20, bottom: 0 }}
                    >
                        <defs>
                            <linearGradient id="colorCompact" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3} />
                                <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                            </linearGradient>
                        </defs>
                        <XAxis
                            dataKey="time"
                            stroke="hsl(var(--muted-foreground))"
                            fontSize={9}
                            tickLine={false}
                            axisLine={false}
                            interval={5}
                        />
                        <YAxis
                            stroke="hsl(var(--muted-foreground))"
                            fontSize={9}
                            tickLine={false}
                            axisLine={false}
                            width={25}
                        />
                        <Tooltip content={<CustomTooltip />} />
                        <Area
                            type="monotone"
                            dataKey="average"
                            stroke="hsl(var(--primary))"
                            strokeWidth={1.5}
                            fillOpacity={1}
                            fill="url(#colorCompact)"
                        />
                    </AreaChart>
                </ResponsiveContainer>
            </div>
        );
    }

    return (
        <Card variant="glass" className={cn("overflow-hidden", className)}>
            <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                    <CardTitle className="flex items-center gap-2">
                        <BarChart3 className="h-5 w-5 text-primary" />
                        {title}
                    </CardTitle>
                    {peakHour && (
                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                            <TrendingUp className="h-3 w-3" />
                            <span>
                                Peak: {peakHour.hour.toString().padStart(2, "0")}:00 (~
                                {peakHour.averageCount} people)
                            </span>
                        </div>
                    )}
                </div>
            </CardHeader>

            <CardContent>
                <Tabs defaultValue="area" className="w-full">
                    <TabsList className="mb-4 grid w-full max-w-[200px] grid-cols-2">
                        <TabsTrigger value="area">Area</TabsTrigger>
                        <TabsTrigger value="range">Range</TabsTrigger>
                    </TabsList>

                    <TabsContent value="area" className="mt-0">
                        <div className="h-[300px] w-full">
                            <ResponsiveContainer width="100%" height="100%">
                                <AreaChart
                                    data={chartData}
                                    margin={{ top: 10, right: 10, left: 0, bottom: 0 }}
                                >
                                    <defs>
                                        <linearGradient id="colorCount" x1="0" y1="0" x2="0" y2="1">
                                            <stop
                                                offset="5%"
                                                stopColor="hsl(var(--primary))"
                                                stopOpacity={0.4}
                                            />
                                            <stop
                                                offset="95%"
                                                stopColor="hsl(var(--primary))"
                                                stopOpacity={0}
                                            />
                                        </linearGradient>
                                    </defs>
                                    <CartesianGrid
                                        strokeDasharray="3 3"
                                        stroke="hsl(var(--border))"
                                        opacity={0.3}
                                    />
                                    <XAxis
                                        dataKey="time"
                                        stroke="hsl(var(--muted-foreground))"
                                        fontSize={11}
                                        tickLine={false}
                                        axisLine={false}
                                        interval={2}
                                    />
                                    <YAxis
                                        stroke="hsl(var(--muted-foreground))"
                                        fontSize={11}
                                        tickLine={false}
                                        axisLine={false}
                                        width={30}
                                    />
                                    <Tooltip content={<CustomTooltip />} />
                                    <ReferenceLine
                                        x={`${currentHour.toString().padStart(2, "0")}:00`}
                                        stroke="hsl(var(--primary))"
                                        strokeDasharray="5 5"
                                        label={{
                                            value: "Now",
                                            position: "top",
                                            fill: "hsl(var(--primary))",
                                            fontSize: 11,
                                        }}
                                    />
                                    <Area
                                        type="monotone"
                                        dataKey="average"
                                        stroke="hsl(var(--primary))"
                                        strokeWidth={2}
                                        fillOpacity={1}
                                        fill="url(#colorCount)"
                                    />
                                </AreaChart>
                            </ResponsiveContainer>
                        </div>
                    </TabsContent>

                    <TabsContent value="range" className="mt-0">
                        <div className="h-[300px] w-full">
                            <ResponsiveContainer width="100%" height="100%">
                                <AreaChart
                                    data={chartData}
                                    margin={{ top: 10, right: 10, left: 0, bottom: 0 }}
                                >
                                    <defs>
                                        <linearGradient id="colorRange" x1="0" y1="0" x2="0" y2="1">
                                            <stop
                                                offset="5%"
                                                stopColor="hsl(var(--secondary))"
                                                stopOpacity={0.3}
                                            />
                                            <stop
                                                offset="95%"
                                                stopColor="hsl(var(--secondary))"
                                                stopOpacity={0}
                                            />
                                        </linearGradient>
                                    </defs>
                                    <CartesianGrid
                                        strokeDasharray="3 3"
                                        stroke="hsl(var(--border))"
                                        opacity={0.3}
                                    />
                                    <XAxis
                                        dataKey="time"
                                        stroke="hsl(var(--muted-foreground))"
                                        fontSize={11}
                                        tickLine={false}
                                        axisLine={false}
                                        interval={2}
                                    />
                                    <YAxis
                                        stroke="hsl(var(--muted-foreground))"
                                        fontSize={11}
                                        tickLine={false}
                                        axisLine={false}
                                        width={30}
                                    />
                                    <Tooltip content={<CustomTooltip showRange />} />
                                    <Area
                                        type="monotone"
                                        dataKey="max"
                                        stroke="hsl(var(--destructive))"
                                        strokeWidth={1}
                                        strokeDasharray="3 3"
                                        fill="none"
                                    />
                                    <Area
                                        type="monotone"
                                        dataKey="average"
                                        stroke="hsl(var(--primary))"
                                        strokeWidth={2}
                                        fillOpacity={1}
                                        fill="url(#colorRange)"
                                    />
                                    <Area
                                        type="monotone"
                                        dataKey="min"
                                        stroke="hsl(var(--success))"
                                        strokeWidth={1}
                                        strokeDasharray="3 3"
                                        fill="none"
                                    />
                                </AreaChart>
                            </ResponsiveContainer>
                        </div>
                    </TabsContent>
                </Tabs>

                {/* Legend */}
                <div className="mt-4 flex items-center justify-center gap-6 text-xs text-muted-foreground">
                    <div className="flex items-center gap-1.5">
                        <span className="h-2 w-2 rounded-full bg-green-500" />
                        <span>Low (&lt;15)</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                        <span className="h-2 w-2 rounded-full bg-yellow-500" />
                        <span>Medium (15-35)</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                        <span className="h-2 w-2 rounded-full bg-red-500" />
                        <span>High (&gt;35)</span>
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}

// Custom Tooltip Component
function CustomTooltip({
    active,
    payload,
    label,
    showRange,
}: {
    active?: boolean;
    payload?: Array<{ value: number; dataKey: string }>;
    label?: string;
    showRange?: boolean;
}) {
    if (!active || !payload || payload.length === 0) return null;

    const data = payload[0];
    const avgValue = payload.find((p) => p.dataKey === "average")?.value || 0;
    const maxValue = payload.find((p) => p.dataKey === "max")?.value;
    const minValue = payload.find((p) => p.dataKey === "min")?.value;

    return (
        <div className="tooltip-content">
            <p className="mb-1 font-medium">{label}</p>
            <p className="text-primary">Average: {avgValue} people</p>
            {showRange && maxValue !== undefined && minValue !== undefined && (
                <>
                    <p className="text-xs text-red-400">Max: {maxValue}</p>
                    <p className="text-xs text-green-400">Min: {minValue}</p>
                </>
            )}
        </div>
    );
}

// Compact timeline for smaller spaces
export function TimelineCompact({
    data,
    className,
}: {
    data: HourlyStats[];
    className?: string;
}) {
    const currentHour = new Date().getHours();

    return (
        <div className={cn("flex items-end gap-0.5", className)}>
            {data.map((stat) => {
                const height = Math.max(4, (stat.averageCount / 50) * 40);
                const isCurrentHour = stat.hour === currentHour;

                return (
                    <div
                        key={stat.hour}
                        className="group relative flex flex-col items-center"
                    >
                        <div
                            className={cn(
                                "w-2 rounded-sm transition-all",
                                stat.densityLevel === "low" && "bg-green-500",
                                stat.densityLevel === "medium" && "bg-yellow-500",
                                stat.densityLevel === "high" && "bg-red-500",
                                isCurrentHour && "ring-2 ring-primary ring-offset-2 ring-offset-background"
                            )}
                            style={{ height: `${height}px` }}
                        />
                        {stat.hour % 6 === 0 && (
                            <span className="mt-1 text-[8px] text-muted-foreground">
                                {stat.hour}
                            </span>
                        )}

                        {/* Hover tooltip */}
                        <div className="absolute -top-12 left-1/2 z-10 hidden -translate-x-1/2 whitespace-nowrap rounded bg-popover px-2 py-1 text-xs shadow-lg group-hover:block">
                            {stat.hour}:00 - {stat.averageCount} people
                        </div>
                    </div>
                );
            })}
        </div>
    );
};

// Memoize the component to prevent unnecessary re-renders
export const TimelineChart = React.memo(TimelineChartComponent);
