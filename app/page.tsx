"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  RefreshCw,
  Users,
  TrendingUp,
  TrendingDown,
  Minus,
  Clock,
  Camera,
  BarChart3,
  Lightbulb,
  Shield,
  Play,
  Pause,
  Activity,
} from "lucide-react";
import { CameraCapture } from "@/components/camera/CameraCapture";
import { TimelineChart } from "@/components/dashboard/TimelineChart";
import { AIInsightsPanel } from "@/components/dashboard/AIInsightsPanel";
import { LocationSelector } from "@/components/dashboard/LocationSelector";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Location,
  LocationStatus,
  HourlyStats,
  AISuggestion,
  DailyInsight,
  DensityLevel,
} from "@/lib/types";
import { cn, formatRelativeTime } from "@/lib/utils";

export default function DashboardPage() {
  const [locations, setLocations] = useState<Location[]>([]);
  const [selectedLocationId, setSelectedLocationId] = useState<string | null>(null);
  const [currentStatus, setCurrentStatus] = useState<LocationStatus | null>(null);
  const [hourlyStats, setHourlyStats] = useState<HourlyStats[]>([]);
  const [suggestions, setSuggestions] = useState<AISuggestion[]>([]);
  const [insight, setInsight] = useState<DailyInsight | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [lastAnalysisTime, setLastAnalysisTime] = useState<Date | null>(null);
  const [sanitizedImageUrl, setSanitizedImageUrl] = useState<string | null>(null);

  const [isCameraEnabled, setIsCameraEnabled] = useState(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("crowdsense_camera_enabled");
      return saved !== null ? saved === "true" : true;
    }
    return true;
  });

  useEffect(() => {
    if (typeof window !== "undefined") {
      localStorage.setItem("crowdsense_camera_enabled", String(isCameraEnabled));
    }
  }, [isCameraEnabled]);

  useEffect(() => {
    fetchLocations();
  }, []);

  useEffect(() => {
    if (selectedLocationId) {
      fetchLocationData(selectedLocationId);
      fetchInsights(selectedLocationId);
    }
  }, [selectedLocationId]);

  const fetchLocations = async () => {
    try {
      const response = await fetch("/api/locations?withStatus=true");
      const data = await response.json();
      if (data.locations) {
        const locs = data.locations.map(
          (l: { location: Location; status: LocationStatus }) => l.location
        );
        setLocations(locs);
        const firstActive = locs.find((l: Location) => l.isActive);
        if (firstActive) {
          setSelectedLocationId(firstActive.id);
          const statusData = data.locations.find(
            (l: { location: Location }) => l.location.id === firstActive.id
          );
          if (statusData) setCurrentStatus(statusData.status);
        }
      }
    } catch (error) {
      console.error("Failed to fetch locations:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchLocationData = async (locationId: string) => {
    try {
      const statusResponse = await fetch(`/api/data?locationId=${locationId}&type=latest`);
      const statusData = await statusResponse.json();
      if (statusData.data) {
        const location = locations.find((l) => l.id === locationId);
        setCurrentStatus({
          locationId,
          locationName: location?.name || "Unknown",
          currentCount: statusData.data.peopleCount,
          densityLevel: statusData.data.densityLevel,
          lastUpdated: new Date(statusData.data.timestamp),
          trend: "stable",
        });
      }
      const hourlyResponse = await fetch(`/api/data?locationId=${locationId}&type=hourly`);
      const hourlyData = await hourlyResponse.json();
      if (hourlyData.data) setHourlyStats(hourlyData.data);
    } catch (error) {
      console.error("Failed to fetch location data:", error);
    }
  };

  const fetchInsights = async (locationId: string) => {
    try {
      const response = await fetch(`/api/insights?locationId=${locationId}&type=suggestions`);
      const data = await response.json();
      if (data.suggestions) setSuggestions(data.suggestions);
      const insightResponse = await fetch(`/api/insights?locationId=${locationId}&type=daily`);
      const insightData = await insightResponse.json();
      if (insightData.insight) setInsight(insightData.insight);
    } catch (error) {
      console.error("Failed to fetch insights:", error);
    }
  };

  const handleAnalysisComplete = useCallback(
    (result: { peopleCount: number; densityLevel: DensityLevel; sanitizedImageUrl?: string }) => {
      if (result.sanitizedImageUrl) setSanitizedImageUrl(result.sanitizedImageUrl);
      setLastAnalysisTime(new Date());
      if (selectedLocationId) {
        const location = locations.find((l) => l.id === selectedLocationId);
        setCurrentStatus({
          locationId: selectedLocationId,
          locationName: location?.name || "Unknown",
          currentCount: result.peopleCount,
          densityLevel: result.densityLevel,
          lastUpdated: new Date(),
          trend: "stable",
        });
        fetchLocationData(selectedLocationId);
      }
    },
    [selectedLocationId, locations]
  );

  const handleRefresh = () => {
    if (selectedLocationId) {
      fetchLocationData(selectedLocationId);
      fetchInsights(selectedLocationId);
    }
  };

  const densityConfig = {
    low: { label: "Low", color: "text-emerald-400", bg: "bg-emerald-500/10" },
    medium: { label: "Moderate", color: "text-amber-400", bg: "bg-amber-500/10" },
    high: { label: "High", color: "text-red-400", bg: "bg-red-500/10" },
  };

  const trendIcons = { increasing: TrendingUp, decreasing: TrendingDown, stable: Minus };
  const TrendIcon = currentStatus ? trendIcons[currentStatus.trend] : Minus;
  const density = densityConfig[currentStatus?.densityLevel || "low"];

  if (isLoading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="h-10 w-10 animate-spin rounded-full border-2 border-primary border-t-transparent" />
          <p className="text-muted-foreground">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      {/* Subtle radial gradient background */}
      <div className="fixed inset-0 bg-gradient-to-b from-slate-900 via-slate-950 to-black -z-10" />
      <div
        className="fixed inset-0 opacity-[0.015] pointer-events-none -z-10"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg width='40' height='40' viewBox='0 0 40 40' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='%23fff' fill-opacity='1'%3E%3Cpath d='M0 40L40 0H20L0 20M40 40V20L20 40'/%3E%3C/g%3E%3C/svg%3E")`,
        }}
      />

      <div className="container-app py-8">
        {/* Page Header - More breathing room */}
        <header className="mb-10">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div>
              <h1 className="text-2xl font-semibold tracking-tight mb-1">Dashboard</h1>
              <p className="text-muted-foreground">
                Real-time crowd monitoring for{" "}
                <span className="text-foreground font-medium">
                  {currentStatus?.locationName || "your location"}
                </span>
              </p>
            </div>
            <div className="flex items-center gap-3">
              <LocationSelector
                locations={locations}
                selectedLocationId={selectedLocationId}
                onLocationChange={setSelectedLocationId}
                currentDensity={currentStatus?.densityLevel}
              />
              <Button variant="outline" size="icon" onClick={handleRefresh}>
                <RefreshCw className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </header>

        {/* Main 2-Column Grid - Larger video feed */}
        <div className="grid gap-8 lg:grid-cols-12">
          {/* LEFT: Video Feed & Snapshot (7 columns = ~58%) */}
          <div className="lg:col-span-7 space-y-6">
            {/* Live Camera Feed - Larger */}
            <Card>
              <CardHeader className="p-5 pb-4">
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center gap-2.5">
                    <Camera className="h-5 w-5 text-primary" />
                    Live Feed
                    <Badge variant="outline" className="ml-2 text-[10px]">
                      {isCameraEnabled ? (
                        <span className="flex items-center gap-1">
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                          Recording
                        </span>
                      ) : (
                        "Paused"
                      )}
                    </Badge>
                  </CardTitle>
                  <Button
                    variant={isCameraEnabled ? "outline" : "default"}
                    size="sm"
                    onClick={() => setIsCameraEnabled(!isCameraEnabled)}
                  >
                    {isCameraEnabled ? (
                      <>
                        <Pause className="h-4 w-4 mr-2" /> Pause
                      </>
                    ) : (
                      <>
                        <Play className="h-4 w-4 mr-2" /> Resume
                      </>
                    )}
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                <CameraCapture
                  locationId={selectedLocationId || "default"}
                  captureIntervalSeconds={60}
                  onAnalysisComplete={handleAnalysisComplete}
                  isEnabled={isCameraEnabled}
                  showPreview={true}
                />
              </CardContent>
            </Card>

            {/* Last Snapshot - Only show when captured */}
            {sanitizedImageUrl && (
              <Card>
                <CardHeader className="p-5 pb-4">
                  <CardTitle className="flex items-center justify-between">
                    <span className="flex items-center gap-2.5">
                      <Shield className="h-5 w-5 text-emerald-500" />
                      Last Snapshot
                    </span>
                    <Badge variant="outline" className="text-[10px] text-emerald-500 border-emerald-500/30">
                      Privacy Protected
                    </Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-5 pt-0">
                  <div className="relative aspect-video rounded-lg overflow-hidden bg-black/30">
                    <img
                      src={sanitizedImageUrl}
                      alt="Sanitized crowd snapshot"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-black/80 to-transparent">
                      <div className="flex items-center justify-between">
                        <div className={cn("flex items-center gap-2 text-lg font-semibold", density.color)}>
                          <Users className="h-5 w-5" />
                          {currentStatus?.currentCount ?? 0} people
                        </div>
                        <Badge className={cn("text-xs", density.bg, density.color)}>
                          {density.label} Density
                        </Badge>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Timeline Chart */}
            <TimelineChart data={hourlyStats} title="Today's Crowd Timeline" />
          </div>

          {/* RIGHT: Stats & Insights (5 columns = ~42%) */}
          <div className="lg:col-span-5 space-y-6">
            {/* Current Status Card */}
            <Card className={cn("border-l-4",
              currentStatus?.densityLevel === "low" && "border-l-emerald-500",
              currentStatus?.densityLevel === "medium" && "border-l-amber-500",
              currentStatus?.densityLevel === "high" && "border-l-red-500"
            )}>
              <CardContent className="p-6">
                <div className="flex items-start justify-between mb-6">
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">Current Count</p>
                    <p className={cn("text-5xl font-bold tracking-tight", density.color)}>
                      {currentStatus?.currentCount ?? 0}
                    </p>
                    <p className="text-muted-foreground mt-1">people detected</p>
                  </div>
                  <div className={cn("px-4 py-3 rounded-xl text-center", density.bg)}>
                    <p className="text-[10px] uppercase tracking-wider text-muted-foreground mb-1">
                      Density
                    </p>
                    <p className={cn("text-xl font-bold", density.color)}>{density.label}</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 pt-4 border-t border-border">
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">Trend</p>
                    <p className="flex items-center gap-1.5 font-medium">
                      <TrendIcon className="h-4 w-4" />
                      {currentStatus?.trend || "Stable"}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">Last Updated</p>
                    <p className="flex items-center gap-1.5 font-medium">
                      <Clock className="h-4 w-4" />
                      {currentStatus?.lastUpdated
                        ? formatRelativeTime(currentStatus.lastUpdated)
                        : "—"}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Quick Stats Row */}
            <div className="grid grid-cols-2 gap-4">
              <Card>
                <CardContent className="p-5">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
                      <BarChart3 className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Peak Today</p>
                      <p className="text-xl font-bold">
                        {hourlyStats.length > 0
                          ? Math.max(...hourlyStats.map((h) => h.maxCount))
                          : "—"}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-5">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-lg bg-amber-500/10 flex items-center justify-center">
                      <Activity className="h-5 w-5 text-amber-500" />
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Avg. Today</p>
                      <p className="text-xl font-bold">
                        {hourlyStats.length > 0
                          ? Math.round(
                            hourlyStats.reduce((a, b) => a + b.averageCount, 0) /
                            hourlyStats.length
                          )
                          : "—"}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* AI Insights */}
            <AIInsightsPanel
              suggestions={suggestions}
              insight={insight}
              onRefresh={() => fetchInsights(selectedLocationId!)}
            />

            {/* Privacy & System Info */}
            <Card className="border-emerald-500/20 bg-emerald-500/5">
              <CardContent className="p-5">
                <div className="flex items-start gap-3">
                  <Shield className="h-5 w-5 text-emerald-500 mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="font-medium text-emerald-400 mb-2">Privacy First</p>
                    <ul className="text-sm text-muted-foreground space-y-1">
                      <li>• No live video streaming</li>
                      <li>• Images deleted after analysis</li>
                      <li>• 5-day rolling data retention</li>
                    </ul>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
