"use client";

import React from "react";
import { motion } from "framer-motion";
import {
    Sparkles,
    Clock,
    TrendingUp,
    AlertTriangle,
    Lightbulb,
    ArrowRight,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AISuggestion, DailyInsight } from "@/lib/types";
import { cn } from "@/lib/utils";

interface AIInsightsPanelProps {
    suggestions: AISuggestion[];
    insight?: DailyInsight | null;
    className?: string;
    onRefresh?: () => void;
    isLoading?: boolean;
    compact?: boolean;
}

const suggestionIcons = {
    "best-time": Clock,
    "peak-warning": AlertTriangle,
    trend: TrendingUp,
    comparison: Lightbulb,
};

const priorityColors = {
    low: "border-l-muted-foreground",
    medium: "border-l-yellow-500",
    high: "border-l-primary",
};

const AIInsightsPanelComponent = ({
    suggestions,
    insight,
    className,
    onRefresh,
    isLoading = false,
    compact = false,
}: AIInsightsPanelProps) => {
    // Compact mode - simplified list
    if (compact) {
        return (
            <div className={cn("space-y-2", className)}>
                {suggestions.length > 0 ? (
                    suggestions.slice(0, 3).map((suggestion) => {
                        const Icon = suggestionIcons[suggestion.type] || Lightbulb;
                        return (
                            <div
                                key={suggestion.id}
                                className="flex items-start gap-2 text-xs"
                            >
                                <Icon className="h-3.5 w-3.5 text-primary mt-0.5 flex-shrink-0" />
                                <div>
                                    <p className="font-medium text-[11px]">{suggestion.title}</p>
                                    {suggestion.timeRange && (
                                        <p className="text-muted-foreground text-[10px]">
                                            {suggestion.timeRange.start} - {suggestion.timeRange.end}
                                        </p>
                                    )}
                                </div>
                            </div>
                        );
                    })
                ) : (
                    <p className="text-xs text-muted-foreground">No insights yet</p>
                )}
            </div>
        );
    }

    return (
        <Card variant="glass" className={cn("relative overflow-hidden", className)}>
            {/* Glowing Header Accent */}
            <div className="insight-card">
                <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                        <CardTitle className="flex items-center gap-2">
                            <Sparkles className="h-5 w-5 text-primary" />
                            AI Insights
                        </CardTitle>
                        {onRefresh && (
                            <Button
                                size="sm"
                                variant="ghost"
                                onClick={onRefresh}
                                disabled={isLoading}
                                className="text-xs"
                            >
                                {isLoading ? "Analyzing..." : "Refresh"}
                            </Button>
                        )}
                    </div>
                    {insight && (
                        <p className="text-xs text-muted-foreground">
                            Based on data from {insight.date}
                        </p>
                    )}
                </CardHeader>
            </div>

            <CardContent className="space-y-3">
                {/* Suggestion Cards */}
                {suggestions.length > 0 ? (
                    suggestions.map((suggestion, index) => (
                        <SuggestionCard
                            key={suggestion.id}
                            suggestion={suggestion}
                            index={index}
                        />
                    ))
                ) : (
                    <div className="flex flex-col items-center justify-center py-8 text-center">
                        <Sparkles className="mb-3 h-8 w-8 text-muted-foreground opacity-50" />
                        <p className="text-sm text-muted-foreground">
                            No insights available yet
                        </p>
                        <p className="mt-1 text-xs text-muted-foreground/70">
                            Collecting data to generate suggestions...
                        </p>
                    </div>
                )}

                {/* Quick Stats from Insight */}
                {insight && (
                    <div className="mt-4 grid grid-cols-2 gap-2 border-t border-border/50 pt-4">
                        <div className="rounded-lg bg-muted/30 p-3">
                            <p className="text-xs text-muted-foreground">Avg. People</p>
                            <p className="text-xl font-bold text-foreground">
                                {insight.averagePeopleCount}
                            </p>
                        </div>
                        <div className="rounded-lg bg-muted/30 p-3">
                            <p className="text-xs text-muted-foreground">Avg. Density</p>
                            <p
                                className={cn(
                                    "text-xl font-bold capitalize",
                                    insight.averageDensity === "low" && "text-green-500",
                                    insight.averageDensity === "medium" && "text-yellow-500",
                                    insight.averageDensity === "high" && "text-red-500"
                                )}
                            >
                                {insight.averageDensity}
                            </p>
                        </div>
                    </div>
                )}
            </CardContent>

            {/* Background Neural Effect */}
            <div className="pointer-events-none absolute -bottom-20 -right-20 h-60 w-60 rounded-full bg-primary/5 blur-3xl" />
        </Card>
    );
};

// Memoize the component to prevent unnecessary re-renders
export const AIInsightsPanel = React.memo(AIInsightsPanelComponent);

// Individual Suggestion Card
function SuggestionCard({
    suggestion,
    index,
}: {
    suggestion: AISuggestion;
    index: number;
}) {
    const Icon = suggestionIcons[suggestion.type] || Lightbulb;

    return (
        <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
            className={cn(
                "group relative rounded-lg border-l-4 bg-muted/30 p-3 transition-all hover:bg-muted/50",
                priorityColors[suggestion.priority]
            )}
        >
            <div className="flex items-start gap-3">
                <div className="mt-0.5 rounded-lg bg-background/50 p-1.5">
                    <Icon className="h-4 w-4 text-primary" />
                </div>
                <div className="flex-1">
                    <div className="flex items-center justify-between gap-2">
                        <h4 className="font-medium text-sm">{suggestion.title}</h4>
                        <Badge variant="outline" className="text-[10px]">
                            {Math.round(suggestion.confidence * 100)}% confidence
                        </Badge>
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground">
                        {suggestion.description}
                    </p>
                    {suggestion.timeRange && (
                        <div className="mt-2 flex items-center gap-2 text-xs">
                            <Clock className="h-3 w-3 text-primary" />
                            <span className="font-medium text-primary">
                                {suggestion.timeRange.start} - {suggestion.timeRange.end}
                            </span>
                            <span className="text-muted-foreground">
                                (~{suggestion.timeRange.averageCount} people)
                            </span>
                        </div>
                    )}
                </div>
            </div>

            {/* Hover Action */}
            <div className="absolute right-3 top-1/2 -translate-y-1/2 opacity-0 transition-opacity group-hover:opacity-100">
                <ArrowRight className="h-4 w-4 text-muted-foreground" />
            </div>
        </motion.div>
    );
}

// Quick Suggestion for Navbar/Header
export function QuickSuggestion({
    suggestion,
    onClick,
}: {
    suggestion: AISuggestion;
    onClick?: () => void;
}) {
    const Icon = suggestionIcons[suggestion.type] || Lightbulb;

    return (
        <button
            onClick={onClick}
            className="flex items-center gap-2 rounded-lg bg-primary/10 px-3 py-2 text-sm transition-colors hover:bg-primary/20"
        >
            <Icon className="h-4 w-4 text-primary" />
            <span className="text-primary">{suggestion.title}</span>
            {suggestion.timeRange && (
                <span className="text-xs text-muted-foreground">
                    {suggestion.timeRange.start}
                </span>
            )}
        </button>
    );
}
