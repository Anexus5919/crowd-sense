"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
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
import { DashboardSkeleton, ErrorState } from "@/components/ui/skeleton";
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
  const [error, setError] = useState<string | null>(null);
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
      setError(null);
      const response = await fetch("/api/locations?withStatus=true");

      if (!response.ok) {
        throw new Error(`Failed to fetch locations: ${response.status}`);
      }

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
      setError("Failed to load locations. Please check your connection and try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const fetchLocationData = async (locationId: string) => {
    try {
      setError(null);
      const [statusResponse, hourlyResponse] = await Promise.allSettled([
        fetch(`/api/data?locationId=${locationId}&type=latest`),
        fetch(`/api/data?locationId=${locationId}&type=hourly`)
      ]);

      if (statusResponse.status === 'fulfilled' && statusResponse.value.ok) {
        const statusData = await statusResponse.value.json();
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
      }

      if (hourlyResponse.status === 'fulfilled' && hourlyResponse.value.ok) {
        const hourlyData = await hourlyResponse.value.json();
        if (hourlyData.data) setHourlyStats(hourlyData.data);
      }
    } catch (error) {
      console.error("Failed to fetch location data:", error);
      setError("Failed to load crowd data. Please try again.");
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

  const densityConfig = useMemo(() => ({
    low: { label: "Low", color: "text-emerald-400", bg: "bg-emerald-500/10" },
    medium: { label: "Moderate", color: "text-amber-400", bg: "bg-amber-500/10" },
    high: { label: "High", color: "text-red-400", bg: "bg-red-500/10" },
  }), []);

  const trendIcons = useMemo(() => ({
    increasing: TrendingUp,
    decreasing: TrendingDown,
    stable: Minus
  }), []);

  const TrendIcon = currentStatus ? trendIcons[currentStatus.trend] : Minus;
  const density = densityConfig[currentStatus?.densityLevel || "low"];

  if (isLoading) {
    return <DashboardSkeleton />;
  }

  if (error) {
    return (
      <div className="container-app py-8">
        <ErrorState
          title="Failed to Load Dashboard"
          description={error}
          onRetry={() => {
            setError(null);
            setIsLoading(true);
            fetchLocations();
          }}
        />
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

      <div className="container-app py-4 sm:py-6 lg:py-8">
        {/* Page Header - Mobile optimized */}
        <header className="mb-6 sm:mb-8 lg:mb-10">
          <div className="flex flex-col gap-4 sm:gap-6">
            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
              <div className="min-w-0 flex-1">
                <h1 className="text-xl sm:text-2xl font-semibold tracking-tight mb-1">Dashboard</h1>
                <p className="text-muted-foreground text-sm sm:text-base">
                  Real-time crowd monitoring for{" "}
                  <span className="text-foreground font-medium" aria-live="polite">
                    {currentStatus?.locationName || "your location"}
                  </span>
                </p>
              </div>
              <div className="flex items-center gap-2 sm:gap-3" role="toolbar" aria-label="Dashboard controls">
                <LocationSelector
                  locations={locations}
                  selectedLocationId={selectedLocationId}
                  onLocationChange={setSelectedLocationId}
                  currentDensity={currentStatus?.densityLevel}
                />
                <Button
                  variant="outline"
                  size="icon"
                  onClick={handleRefresh}
                  aria-label="Refresh dashboard data"
                >
                  <RefreshCw className="h-4 w-4" aria-hidden="true" />
                </Button>
              </div>
            </div>
          </div>
        </header>

        {/* Main Responsive Grid - Optimized for all screen sizes */}
        <div className="grid gap-6 lg:grid-cols-12">
          {/* PRIMARY CONTENT: Camera Feed & Live Data */}
          <div className="lg:col-span-7 space-y-4 sm:space-y-6">
            {/* Live Camera Feed - Responsive sizing */}
            <Card className="overflow-hidden" role="region" aria-labelledby="camera-feed-title">
              <CardHeader className="p-4 sm:p-5 pb-3 sm:pb-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <CardTitle id="camera-feed-title" className="flex items-center gap-2.5 text-lg">
                    <Camera className="h-5 w-5 text-primary" aria-hidden="true" />
                    <span className="truncate">Live Feed</span>
                    <Badge
                      variant="outline"
                      className="ml-2 text-[10px] shrink-0"
                      aria-label={`Camera status: ${isCameraEnabled ? 'recording' : 'paused'}`}
                    >
                      {isCameraEnabled ? (
                        <span className="flex items-center gap-1">
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" aria-hidden="true" />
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
                    className="w-full sm:w-auto"
                    aria-label={isCameraEnabled ? "Pause camera recording" : "Resume camera recording"}
                    aria-pressed={isCameraEnabled}
                  >
                    {isCameraEnabled ? (
                      <>
                        <Pause className="h-4 w-4 mr-2" aria-hidden="true" /> Pause
                      </>
                    ) : (
                      <>
                        <Play className="h-4 w-4 mr-2" aria-hidden="true" /> Resume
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

            {/* Last Snapshot - Responsive design */}
            {sanitizedImageUrl && (
              <Card className="overflow-hidden">
                <CardHeader className="p-4 sm:p-5 pb-3 sm:pb-4">
                  <CardTitle className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <span className="flex items-center gap-2.5 text-base sm:text-lg">
                      <Shield className="h-4 w-4 sm:h-5 sm:w-5 text-emerald-500" />
                      <span className="truncate">Last Snapshot</span>
                    </span>
                    <Badge variant="outline" className="text-[10px] text-emerald-500 border-emerald-500/30 shrink-0">
                      Privacy Protected
                    </Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-4 sm:p-5 pt-0">
                  <div className="relative aspect-video rounded-lg overflow-hidden bg-black/30">
                    <img
                      src={sanitizedImageUrl}
                      alt="Sanitized crowd snapshot"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute bottom-0 left-0 right-0 p-3 sm:p-4 bg-gradient-to-t from-black/80 to-transparent">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className={cn("flex items-center gap-2 text-base sm:text-lg font-semibold", density.color)}>
                          <Users className="h-4 w-4 sm:h-5 sm:w-5" />
                          <span className="truncate">{currentStatus?.currentCount ?? 0} people</span>
                        </div>
                        <Badge className={cn("text-xs shrink-0", density.bg, density.color)}>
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

          {/* SECONDARY CONTENT: Stats & Insights */}
          <div className="lg:col-span-5 space-y-4 sm:space-y-6">
            {/* Current Status Card - Mobile optimized */}
            <Card
              className={cn("border-l-4 overflow-hidden",
                currentStatus?.densityLevel === "low" && "border-l-emerald-500",
                currentStatus?.densityLevel === "medium" && "border-l-amber-500",
                currentStatus?.densityLevel === "high" && "border-l-red-500"
              )}
              role="region"
              aria-labelledby="current-status-title"
              aria-live="polite"
            >
              <CardContent className="p-4 sm:p-6">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 mb-4 sm:mb-6">
                  <div className="flex-1 min-w-0">
                    <p id="current-status-title" className="text-sm text-muted-foreground mb-1">Current Count</p>
                    <p
                      className={cn("text-4xl sm:text-5xl font-bold tracking-tight", density.color)}
                      aria-label={`${currentStatus?.currentCount ?? 0} people currently detected`}
                    >
                      {currentStatus?.currentCount ?? 0}
                    </p>
                    <p className="text-muted-foreground mt-1 text-sm">people detected</p>
                  </div>
                  <div
                    className={cn("px-3 sm:px-4 py-2 sm:py-3 rounded-xl text-center self-start", density.bg)}
                    aria-label={`Crowd density level: ${density.label}`}
                  >
                    <p className="text-[10px] uppercase tracking-wider text-muted-foreground mb-1">
                      Density
                    </p>
                    <p className={cn("text-lg sm:text-xl font-bold", density.color)}>{density.label}</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 pt-4 border-t border-border">
                  <div className="flex items-center gap-3">
                    <div className="h-8 w-8 rounded-lg bg-muted/50 flex items-center justify-center">
                      <TrendIcon className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground mb-1">Trend</p>
                      <p className="font-medium text-sm">{currentStatus?.trend || "Stable"}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="h-8 w-8 rounded-lg bg-muted/50 flex items-center justify-center">
                      <Clock className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground mb-1">Last Updated</p>
                      <p className="font-medium text-sm">
                        {currentStatus?.lastUpdated
                          ? formatRelativeTime(currentStatus.lastUpdated)
                          : "—"}
                      </p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Quick Stats Row - Mobile responsive */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
              <Card>
                <CardContent className="p-4 sm:p-5">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                      <BarChart3 className="h-5 w-5 text-primary" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs text-muted-foreground truncate">Peak Today</p>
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
                <CardContent className="p-4 sm:p-5">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-lg bg-amber-500/10 flex items-center justify-center shrink-0">
                      <Activity className="h-5 w-5 text-amber-500" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs text-muted-foreground truncate">Avg. Today</p>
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

            {/* Privacy & System Info - Mobile optimized */}
            <Card className="border-emerald-500/20 bg-emerald-500/5">
              <CardContent className="p-4 sm:p-5">
                <div className="flex items-start gap-3">
                  <Shield className="h-5 w-5 text-emerald-500 mt-0.5 flex-shrink-0" />
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-emerald-400 mb-2 text-sm sm:text-base">Privacy First</p>
                    <ul className="text-sm text-muted-foreground space-y-1">
                      <li className="flex items-start gap-1">
                        <span className="text-emerald-500 mt-0.5">•</span>
                        <span className="truncate">No live video streaming</span>
                      </li>
                      <li className="flex items-start gap-1">
                        <span className="text-emerald-500 mt-0.5">•</span>
                        <span className="truncate">Images deleted after analysis</span>
                      </li>
                      <li className="flex items-start gap-1">
                        <span className="text-emerald-500 mt-0.5">•</span>
                        <span className="truncate">5-day rolling data retention</span>
                      </li>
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
