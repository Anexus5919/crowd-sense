"use client";

import React, { useState, useEffect, useMemo } from "react";
import { motion } from "framer-motion";
import {
    BarChart3,
    Calendar,
    TrendingUp,
    Clock,
    Users,
    Download,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { TimelineChart } from "@/components/dashboard/TimelineChart";
import { LocationSelector } from "@/components/dashboard/LocationSelector";
import { Location, HourlyStats, DailyInsight } from "@/lib/types";
import { cn } from "@/lib/utils";
import { AnalyticsSkeleton } from "@/components/ui/skeleton";

export default function AnalyticsPage() {
    const [locations, setLocations] = useState<Location[]>([]);
    const [selectedLocationId, setSelectedLocationId] = useState<string | null>(null);
    const [hourlyStats, setHourlyStats] = useState<HourlyStats[]>([]);
    const [insight, setInsight] = useState<DailyInsight | null>(null);
    const [selectedDate, setSelectedDate] = useState(
        new Date().toISOString().split("T")[0]
    );
    const [isLoading, setIsLoading] = useState(true);
    const [isAnalyticsLoading, setIsAnalyticsLoading] = useState(false);

    useEffect(() => {
        fetchLocations();
    }, []);

    useEffect(() => {
        if (selectedLocationId) {
            fetchAnalytics(selectedLocationId, selectedDate);
        }
    }, [selectedLocationId, selectedDate]);

    const fetchLocations = async () => {
        try {
            const response = await fetch("/api/locations");
            const data = await response.json();
            if (data.locations) {
                setLocations(data.locations);
                if (data.locations.length > 0) {
                    setSelectedLocationId(data.locations[0].id);
                }
            }
        } catch (error) {
            console.error("Failed to fetch locations:", error);
        } finally {
            setIsLoading(false);
        }
    };

    const fetchAnalytics = async (locationId: string, date: string) => {
        try {
            setIsAnalyticsLoading(true);
            const [hourlyResponse, insightResponse] = await Promise.all([
                fetch(`/api/data?locationId=${locationId}&type=hourly&date=${date}`),
                fetch(`/api/insights?locationId=${locationId}&type=daily&date=${date}`),
            ]);

            const hourlyData = await hourlyResponse.json();
            const insightData = await insightResponse.json();

            // Always set the data, even if empty
            setHourlyStats(hourlyData.data || []);
            if (insightData.insight) {
                setInsight(insightData.insight);
            } else {
                setInsight(null);
            }
        } catch (error) {
            console.error("Failed to fetch analytics:", error);
            // Set empty data on error so the page doesn't stay loading
            setHourlyStats([]);
            setInsight(null);
        } finally {
            setIsAnalyticsLoading(false);
        }
    };

    // Calculate summary stats - memoized for performance
    const summaryStats = useMemo(() => {
        if (hourlyStats.length === 0) {
            return {
                totalDataPoints: 0,
                avgCount: 0,
                maxCount: 0,
                peakHour: 0,
            };
        }

        return {
            totalDataPoints: hourlyStats.reduce((sum, s) => sum + s.dataPoints, 0),
            avgCount: Math.round(
                hourlyStats.reduce((sum, s) => sum + s.averageCount, 0) /
                Math.max(hourlyStats.filter((s) => s.dataPoints > 0).length, 1)
            ),
            maxCount: Math.max(...hourlyStats.map((s) => s.maxCount), 0),
            peakHour:
                hourlyStats.reduce((max, s) => (s.averageCount > max.averageCount ? s : max), {
                    hour: 0,
                    averageCount: 0,
                } as HourlyStats)?.hour || 0,
        };
    }, [hourlyStats]);

    if (isLoading || isAnalyticsLoading) {
        return <AnalyticsSkeleton />;
    }

    return (
        <div className="container-app py-4 sm:py-6 space-y-4 sm:space-y-6">
            {/* Header - Mobile optimized */}
            <div className="flex flex-col gap-4">
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                    <div className="min-w-0 flex-1">
                        <h1 className="text-xl sm:text-2xl font-bold tracking-tight">Analytics</h1>
                        <p className="text-sm text-muted-foreground">
                            Historical crowd patterns and insights
                        </p>
                    </div>
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full sm:w-auto">
                        <LocationSelector
                            locations={locations}
                            selectedLocationId={selectedLocationId}
                            onLocationChange={setSelectedLocationId}
                        />
                        <input
                            type="date"
                            value={selectedDate}
                            onChange={(e) => setSelectedDate(e.target.value)}
                            className="h-10 rounded-lg border border-input bg-background px-3 text-sm w-full sm:w-auto"
                        />
                    </div>
                </div>
            </div>

            {/* Summary Cards - Mobile responsive */}
            <div className="grid gap-3 sm:gap-4 grid-cols-2 lg:grid-cols-4">
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0 }}
                >
                    <Card variant="glass">
                        <CardContent className="flex items-center gap-3 p-3 sm:p-4">
                            <div className="rounded-lg bg-primary/10 p-2 sm:p-3 shrink-0">
                                <Users className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />
                            </div>
                            <div className="min-w-0 flex-1">
                                <p className="text-xs sm:text-sm text-muted-foreground truncate">Avg. People</p>
                                <p className="text-lg sm:text-2xl font-bold">{summaryStats.avgCount}</p>
                            </div>
                        </CardContent>
                    </Card>
                </motion.div>

                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.1 }}
                >
                    <Card variant="glass">
                        <CardContent className="flex items-center gap-3 p-3 sm:p-4">
                            <div className="rounded-lg bg-red-500/10 p-2 sm:p-3 shrink-0">
                                <TrendingUp className="h-4 w-4 sm:h-5 sm:w-5 text-red-500" />
                            </div>
                            <div className="min-w-0 flex-1">
                                <p className="text-xs sm:text-sm text-muted-foreground truncate">Peak Count</p>
                                <p className="text-lg sm:text-2xl font-bold">{summaryStats.maxCount}</p>
                            </div>
                        </CardContent>
                    </Card>
                </motion.div>

                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.2 }}
                >
                    <Card variant="glass">
                        <CardContent className="flex items-center gap-3 p-3 sm:p-4">
                            <div className="rounded-lg bg-yellow-500/10 p-2 sm:p-3 shrink-0">
                                <Clock className="h-4 w-4 sm:h-5 sm:w-5 text-yellow-500" />
                            </div>
                            <div className="min-w-0 flex-1">
                                <p className="text-xs sm:text-sm text-muted-foreground truncate">Peak Hour</p>
                                <p className="text-lg sm:text-2xl font-bold">
                                    {summaryStats.peakHour.toString().padStart(2, "0")}:00
                                </p>
                            </div>
                        </CardContent>
                    </Card>
                </motion.div>

                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.3 }}
                >
                    <Card variant="glass">
                        <CardContent className="flex items-center gap-3 p-3 sm:p-4">
                            <div className="rounded-lg bg-green-500/10 p-2 sm:p-3 shrink-0">
                                <BarChart3 className="h-4 w-4 sm:h-5 sm:w-5 text-green-500" />
                            </div>
                            <div className="min-w-0 flex-1">
                                <p className="text-xs sm:text-sm text-muted-foreground truncate">Data Points</p>
                                <p className="text-lg sm:text-2xl font-bold">
                                    {summaryStats.totalDataPoints}
                                </p>
                            </div>
                        </CardContent>
                    </Card>
                </motion.div>
            </div>

            {/* Main Chart */}
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 }}
            >
                <TimelineChart
                    data={hourlyStats}
                    title={`Crowd Timeline - ${selectedDate}`}
                />
            </motion.div>

            {/* Insights Section - Mobile responsive */}
            {insight && (
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.5 }}
                    className="grid gap-4 sm:gap-6 grid-cols-1 md:grid-cols-2"
                >
                    {/* Peak Hours */}
                    <Card variant="glass">
                        <CardHeader className="pb-3">
                            <CardTitle className="text-base flex items-center gap-2">
                                <TrendingUp className="h-4 w-4 text-red-500" />
                                <span className="truncate">Peak Hours</span>
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="pt-0">
                            <div className="space-y-2">
                                {insight.peakHours.map((peak, i) => (
                                    <div
                                        key={i}
                                        className="flex items-center justify-between rounded-lg bg-red-500/10 p-3"
                                    >
                                        <span className="font-medium text-red-500 text-sm sm:text-base truncate">
                                            {peak.start} - {peak.end}
                                        </span>
                                        <span className="text-xs sm:text-sm text-muted-foreground shrink-0 ml-2">
                                            ~{peak.averageCount} people
                                        </span>
                                    </div>
                                ))}
                            </div>
                        </CardContent>
                    </Card>

                    {/* Low Traffic Windows */}
                    <Card variant="glass">
                        <CardHeader className="pb-3">
                            <CardTitle className="text-base flex items-center gap-2">
                                <Clock className="h-4 w-4 text-green-500" />
                                <span className="truncate">Best Times to Visit</span>
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="pt-0">
                            <div className="space-y-2">
                                {insight.lowTrafficWindows.map((window, i) => (
                                    <div
                                        key={i}
                                        className="flex items-center justify-between rounded-lg bg-green-500/10 p-3"
                                    >
                                        <span className="font-medium text-green-500 text-sm sm:text-base truncate">
                                            {window.start} - {window.end}
                                        </span>
                                        <span className="text-xs sm:text-sm text-muted-foreground shrink-0 ml-2">
                                            ~{window.averageCount} people
                                        </span>
                                    </div>
                                ))}
                            </div>
                        </CardContent>
                    </Card>
                </motion.div>
            )}
        </div>
    );
}
