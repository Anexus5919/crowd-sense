import React from "react";
import { cn } from "@/lib/utils";
import { AlertTriangle, RefreshCw, Wifi, WifiOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface SkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  className?: string;
}

export function Skeleton({ className, children, ...props }: SkeletonProps) {
  if (children) {
    return (
      <div
        className={cn("shimmer", className)}
        {...props}
      >
        {children}
      </div>
    );
  }

  return (
    <div
      className={cn("shimmer bg-muted/50 rounded", className)}
      {...props}
    />
  );
}

// Analytics page skeleton
export function AnalyticsSkeleton() {
  return (
    <div className="container-app py-4 sm:py-6 space-y-4 sm:space-y-6">
      {/* Header Skeleton */}
      <div className="flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <div className="min-w-0 flex-1">
            <Skeleton className="h-7 sm:h-8 mb-2" />
            <Skeleton className="h-4 w-48" />
          </div>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full sm:w-auto">
            <Skeleton className="h-10 w-32" />
            <Skeleton className="h-10 w-32" />
          </div>
        </div>
      </div>

      {/* Summary Cards Skeleton */}
      <div className="grid gap-3 sm:gap-4 grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="rounded-xl border border-border bg-card p-3 sm:p-4">
            <div className="flex items-center gap-3">
              <Skeleton className="h-8 w-8 sm:h-10 sm:w-10 rounded-lg" />
              <div className="min-w-0 flex-1">
                <Skeleton className="h-3 w-16 mb-2" />
                <Skeleton className="h-5 sm:h-6 w-8" />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Main Chart Skeleton */}
      <div className="rounded-xl border border-border bg-card p-4 sm:p-6">
        <Skeleton className="h-6 w-48 mb-4" />
        <Skeleton className="h-[300px]" />
      </div>

      {/* Insights Skeleton */}
      <div className="grid gap-4 sm:gap-6 grid-cols-1 md:grid-cols-2">
        <div className="rounded-xl border border-border bg-card p-4 sm:p-6">
          <Skeleton className="h-5 w-24 mb-4" />
          <div className="space-y-2">
            <Skeleton className="h-12 rounded-lg" />
            <Skeleton className="h-12 rounded-lg" />
          </div>
        </div>
        <div className="rounded-xl border border-border bg-card p-4 sm:p-6">
          <Skeleton className="h-5 w-32 mb-4" />
          <div className="space-y-2">
            <Skeleton className="h-12 rounded-lg" />
            <Skeleton className="h-12 rounded-lg" />
          </div>
        </div>
      </div>
    </div>
  );
}

// Error state component
export function ErrorState({
  title = "Something went wrong",
  description = "We encountered an error while loading this content.",
  onRetry,
  className,
}: {
  title?: string;
  description?: string;
  onRetry?: () => void;
  className?: string;
}) {
  return (
    <Card className={cn("border-red-500/20 bg-red-500/5", className)}>
      <CardContent className="flex flex-col items-center justify-center p-8 text-center">
        <div className="h-12 w-12 rounded-full bg-red-500/20 flex items-center justify-center mb-4">
          <AlertTriangle className="h-6 w-6 text-red-500" />
        </div>
        <h3 className="font-medium text-red-600 mb-2">{title}</h3>
        <p className="text-muted-foreground text-sm mb-4 max-w-md">{description}</p>
        {onRetry && (
          <Button variant="outline" size="sm" onClick={onRetry} className="gap-2">
            <RefreshCw className="h-4 w-4" />
            Try Again
          </Button>
        )}
      </CardContent>
    </Card>
  );
}

// Network status indicator
export function NetworkStatus({ isOnline = true, className }: { isOnline?: boolean; className?: string }) {
  return (
    <div className={cn("flex items-center gap-2 text-xs", className)}>
      {isOnline ? (
        <>
          <Wifi className="h-3 w-3 text-green-500" />
          <span className="text-green-500">Online</span>
        </>
      ) : (
        <>
          <WifiOff className="h-3 w-3 text-red-500" />
          <span className="text-red-500">Offline</span>
        </>
      )}
    </div>
  );
}

// Dashboard loading skeleton
export function DashboardSkeleton() {
  return (
    <div className="min-h-screen">
      {/* Background */}
      <div className="fixed inset-0 bg-gradient-to-b from-slate-900 via-slate-950 to-black -z-10" />
      <div className="fixed inset-0 opacity-[0.015] pointer-events-none -z-10" />

      <div className="container-app py-4 sm:py-6 lg:py-8">
        {/* Header Skeleton */}
        <header className="mb-6 sm:mb-8 lg:mb-10">
          <div className="flex flex-col gap-4 sm:gap-6">
            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
              <div className="min-w-0 flex-1">
                <Skeleton className="h-7 sm:h-8 mb-2" />
                <Skeleton className="h-4 w-3/4" />
              </div>
              <div className="flex items-center gap-2 sm:gap-3">
                <Skeleton className="h-10 w-32" />
                <Skeleton className="h-10 w-10" />
              </div>
            </div>
          </div>
        </header>

        {/* Main Grid Skeleton */}
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left Column Skeleton */}
          <div className="lg:col-span-7 space-y-4 sm:space-y-6">
            {/* Camera Feed Skeleton */}
            <div className="rounded-xl border border-border bg-card overflow-hidden">
              <div className="p-4 sm:p-5 pb-3 sm:pb-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <Skeleton className="h-5 w-5" />
                    <Skeleton className="h-5 w-20" />
                    <Skeleton className="h-4 w-16 rounded-full" />
                  </div>
                  <Skeleton className="h-8 w-16 rounded-lg" />
                </div>
              </div>
              <Skeleton className="aspect-video" />
            </div>

            {/* Timeline Chart Skeleton */}
            <div className="rounded-xl border border-border bg-card p-4 sm:p-6">
              <Skeleton className="h-6 w-40 mb-4" />
              <Skeleton className="h-[300px]" />
            </div>
          </div>

          {/* Right Column Skeleton */}
          <div className="lg:col-span-5 space-y-4 sm:space-y-6">
            {/* Status Card Skeleton */}
            <div className="rounded-xl border-l-4 border-l-muted bg-card p-4 sm:p-6">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 mb-6">
                <div className="flex-1">
                  <Skeleton className="h-4 w-24 mb-2" />
                  <Skeleton className="h-12 sm:h-14 mb-2" />
                  <Skeleton className="h-4 w-32" />
                </div>
                <Skeleton className="h-12 w-20 rounded-xl" />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-border">
                <Skeleton className="h-12" />
                <Skeleton className="h-12" />
              </div>
            </div>

            {/* Stats Cards Skeleton */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
              <div className="rounded-xl border border-border bg-card p-4 sm:p-5">
                <div className="flex items-center gap-3">
                  <Skeleton className="h-10 w-10 rounded-lg" />
                  <div>
                    <Skeleton className="h-3 w-16 mb-2" />
                    <Skeleton className="h-6 w-8" />
                  </div>
                </div>
              </div>
              <div className="rounded-xl border border-border bg-card p-4 sm:p-5">
                <div className="flex items-center gap-3">
                  <Skeleton className="h-10 w-10 rounded-lg" />
                  <div>
                    <Skeleton className="h-3 w-16 mb-2" />
                    <Skeleton className="h-6 w-8" />
                  </div>
                </div>
              </div>
            </div>

            {/* Insights Skeleton */}
            <div className="rounded-xl border border-border bg-card p-4 sm:p-6">
              <Skeleton className="h-5 w-24 mb-4" />
              <div className="space-y-3">
                <Skeleton className="h-16 rounded-lg" />
                <Skeleton className="h-16 rounded-lg" />
                <Skeleton className="h-16 rounded-lg" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
