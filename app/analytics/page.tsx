"use client";

import React, { useState, useEffect } from "react";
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

export default function AnalyticsPage() {
    const [locations, setLocations] = useState<Location[]>([]);
    const [selectedLocationId, setSelectedLocationId] = useState<string | null>(null);
    const [hourlyStats, setHourlyStats] = useState<HourlyStats[]>([]);
    const [insight, setInsight] = useState<DailyInsight | null>(null);
    const [selectedDate, setSelectedDate] = useState(
        new Date().toISOString().split("T")[0]
    );
    const [isLoading, setIsLoading] = useState(true);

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
            const [hourlyResponse, insightResponse] = await Promise.all([
                fetch(`/api/data?locationId=${locationId}&type=hourly&date=${date}`),
                fetch(`/api/insights?locationId=${locationId}&type=daily&date=${date}`),
            ]);

            const hourlyData = await hourlyResponse.json();
            const insightData = await insightResponse.json();

            if (hourlyData.data) {
                setHourlyStats(hourlyData.data);
            }
            if (insightData.insight) {
                setInsight(insightData.insight);
            }
        } catch (error) {
            console.error("Failed to fetch analytics:", error);
        }
    };

    // Calculate summary stats
    const summaryStats = {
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

    if (isLoading) {
        return (
            <div className="container-app py-8">
                <div className="flex items-center justify-center min-h-[400px]">
                    <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
                </div>
            </div>
        );
    }

    return (
        <div className="container-app py-6 space-y-6">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight">Analytics</h1>
                    <p className="text-sm text-muted-foreground">
                        Historical crowd patterns and insights
                    </p>
                </div>
                <div className="flex items-center gap-3">
                    <LocationSelector
                        locations={locations}
                        selectedLocationId={selectedLocationId}
                        onLocationChange={setSelectedLocationId}
                    />
                    <input
                        type="date"
                        value={selectedDate}
                        onChange={(e) => setSelectedDate(e.target.value)}
                        className="h-10 rounded-lg border border-input bg-background px-3 text-sm"
                    />
                </div>
            </div>

            {/* Summary Cards */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0 }}
                >
                    <Card variant="glass">
                        <CardContent className="flex items-center gap-4 p-4">
                            <div className="rounded-lg bg-primary/10 p-3">
                                <Users className="h-5 w-5 text-primary" />
                            </div>
                            <div>
                                <p className="text-sm text-muted-foreground">Avg. People</p>
                                <p className="text-2xl font-bold">{summaryStats.avgCount}</p>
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
                        <CardContent className="flex items-center gap-4 p-4">
                            <div className="rounded-lg bg-red-500/10 p-3">
                                <TrendingUp className="h-5 w-5 text-red-500" />
                            </div>
                            <div>
                                <p className="text-sm text-muted-foreground">Peak Count</p>
                                <p className="text-2xl font-bold">{summaryStats.maxCount}</p>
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
                        <CardContent className="flex items-center gap-4 p-4">
                            <div className="rounded-lg bg-yellow-500/10 p-3">
                                <Clock className="h-5 w-5 text-yellow-500" />
                            </div>
                            <div>
                                <p className="text-sm text-muted-foreground">Peak Hour</p>
                                <p className="text-2xl font-bold">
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
                        <CardContent className="flex items-center gap-4 p-4">
                            <div className="rounded-lg bg-green-500/10 p-3">
                                <BarChart3 className="h-5 w-5 text-green-500" />
                            </div>
                            <div>
                                <p className="text-sm text-muted-foreground">Data Points</p>
                                <p className="text-2xl font-bold">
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

            {/* Insights Section */}
            {insight && (
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.5 }}
                    className="grid gap-4 md:grid-cols-2"
                >
                    {/* Peak Hours */}
                    <Card variant="glass">
                        <CardHeader>
                            <CardTitle className="text-base flex items-center gap-2">
                                <TrendingUp className="h-4 w-4 text-red-500" />
                                Peak Hours
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="space-y-2">
                                {insight.peakHours.map((peak, i) => (
                                    <div
                                        key={i}
                                        className="flex items-center justify-between rounded-lg bg-red-500/10 p-3"
                                    >
                                        <span className="font-medium text-red-500">
                                            {peak.start} - {peak.end}
                                        </span>
                                        <span className="text-sm text-muted-foreground">
                                            ~{peak.averageCount} people
                                        </span>
                                    </div>
                                ))}
                            </div>
                        </CardContent>
                    </Card>

                    {/* Low Traffic Windows */}
                    <Card variant="glass">
                        <CardHeader>
                            <CardTitle className="text-base flex items-center gap-2">
                                <Clock className="h-4 w-4 text-green-500" />
                                Best Times to Visit
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="space-y-2">
                                {insight.lowTrafficWindows.map((window, i) => (
                                    <div
                                        key={i}
                                        className="flex items-center justify-between rounded-lg bg-green-500/10 p-3"
                                    >
                                        <span className="font-medium text-green-500">
                                            {window.start} - {window.end}
                                        </span>
                                        <span className="text-sm text-muted-foreground">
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
