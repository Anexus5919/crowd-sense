"use client";

import React from "react";
import { motion } from "framer-motion";
import { Users, TrendingUp, TrendingDown, Minus, Clock } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn, formatRelativeTime } from "@/lib/utils";
import { LocationStatus, DensityLevel } from "@/lib/types";

interface CrowdStatusCardProps {
    status: LocationStatus;
    showTrend?: boolean;
    animate?: boolean;
    className?: string;
}

const densityConfig: Record<
    DensityLevel,
    { label: string; color: string; bgColor: string; borderColor: string }
> = {
    low: {
        label: "Low",
        color: "text-green-400",
        bgColor: "bg-green-500/10",
        borderColor: "border-green-500/20",
    },
    medium: {
        label: "Moderate",
        color: "text-amber-400",
        bgColor: "bg-amber-500/10",
        borderColor: "border-amber-500/20",
    },
    high: {
        label: "High",
        color: "text-red-400",
        bgColor: "bg-red-500/10",
        borderColor: "border-red-500/20",
    },
};

const trendConfig = {
    increasing: { Icon: TrendingUp, label: "Increasing", color: "text-red-400" },
    decreasing: { Icon: TrendingDown, label: "Decreasing", color: "text-green-400" },
    stable: { Icon: Minus, label: "Stable", color: "text-muted-foreground" },
};

export function CrowdStatusCard({
    status,
    showTrend = true,
    animate = true,
    className,
}: CrowdStatusCardProps) {
    const config = densityConfig[status.densityLevel];
    const trend = trendConfig[status.trend];

    return (
        <Card className={cn("overflow-hidden", className)}>
            <CardContent className="p-4">
                {/* Header */}
                <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2">
                        <div className="flex h-8 w-8 items-center justify-center rounded-md bg-muted">
                            <Users className="h-4 w-4 text-muted-foreground" />
                        </div>
                        <div>
                            <p className="text-sm font-medium">{status.locationName}</p>
                            <p className="text-xs text-muted-foreground">Current occupancy</p>
                        </div>
                    </div>
                    <div className="flex items-center gap-1">
                        <span className="h-2 w-2 rounded-full bg-green-500 animate-pulse" />
                        <span className="text-xs text-muted-foreground">Live</span>
                    </div>
                </div>

                {/* Main Stats */}
                <div className="flex items-end justify-between gap-4 mb-4">
                    <div>
                        <motion.p
                            key={status.currentCount}
                            initial={animate ? { opacity: 0, y: 10 } : false}
                            animate={{ opacity: 1, y: 0 }}
                            className={cn("text-4xl font-semibold tracking-tight", config.color)}
                        >
                            {status.currentCount}
                        </motion.p>
                        <p className="text-sm text-muted-foreground mt-0.5">people</p>
                    </div>

                    {/* Density Badge */}
                    <div
                        className={cn(
                            "flex flex-col items-center rounded-lg border px-4 py-2",
                            config.bgColor,
                            config.borderColor
                        )}
                    >
                        <span className="text-[10px] uppercase tracking-wider text-muted-foreground">
                            Density
                        </span>
                        <span className={cn("text-base font-semibold", config.color)}>
                            {config.label}
                        </span>
                    </div>
                </div>

                {/* Footer */}
                <div className="flex items-center justify-between pt-3 border-t border-border">
                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <Clock className="h-3 w-3" />
                        <span>Updated {formatRelativeTime(status.lastUpdated)}</span>
                    </div>
                    {showTrend && (
                        <div className={cn("flex items-center gap-1 text-xs", trend.color)}>
                            <trend.Icon className="h-3 w-3" />
                            <span>{trend.label}</span>
                        </div>
                    )}
                </div>
            </CardContent>
        </Card>
    );
}

// Compact version for list views
export function CrowdStatusMini({
    status,
    onClick,
}: {
    status: LocationStatus;
    onClick?: () => void;
}) {
    const config = densityConfig[status.densityLevel];

    return (
        <button
            onClick={onClick}
            className={cn(
                "flex w-full items-center justify-between rounded-lg border border-border bg-card p-3 text-left transition-colors hover:bg-muted/50",
                onClick && "cursor-pointer"
            )}
        >
            <div className="flex items-center gap-3">
                <div
                    className={cn(
                        "flex h-9 w-9 items-center justify-center rounded-md border",
                        config.bgColor,
                        config.borderColor
                    )}
                >
                    <span className={cn("text-base font-semibold", config.color)}>
                        {status.currentCount}
                    </span>
                </div>
                <div>
                    <p className="text-sm font-medium">{status.locationName}</p>
                    <p className="text-xs text-muted-foreground">
                        {formatRelativeTime(status.lastUpdated)}
                    </p>
                </div>
            </div>
            <Badge
                variant={
                    status.densityLevel === "low"
                        ? "density_low"
                        : status.densityLevel === "medium"
                            ? "density_medium"
                            : "density_high"
                }
                className="text-xs"
            >
                {config.label}
            </Badge>
        </button>
    );
}
