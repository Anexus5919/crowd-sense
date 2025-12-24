"use client";

import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Eye, EyeOff, Clock, Shield } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { DensityLevel } from "@/lib/types";

interface SanitizedSnapshotProps {
    imageUrl: string | null;
    peopleCount?: number;
    densityLevel?: DensityLevel;
    captureTime?: Date;
    className?: string;
    showPrivacyBadge?: boolean;
}

/**
 * Displays a privacy-sanitized snapshot with face blurring and body anonymization.
 * This component shows the processed image that has:
 * - Faces blurred
 * - Bodies anonymized with silhouettes
 * - Resolution downscaled
 * - All metadata stripped
 */
export function SanitizedSnapshot({
    imageUrl,
    peopleCount,
    densityLevel,
    captureTime,
    className,
    showPrivacyBadge = true,
}: SanitizedSnapshotProps) {
    const densityColors = {
        low: "text-green-500 bg-green-500/10 border-green-500/30",
        medium: "text-yellow-500 bg-yellow-500/10 border-yellow-500/30",
        high: "text-red-500 bg-red-500/10 border-red-500/30",
    };

    return (
        <Card variant="glass" className={cn("overflow-hidden", className)}>
            <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                    <CardTitle className="flex items-center gap-2 text-base">
                        <Eye className="h-4 w-4 text-primary" />
                        Last Snapshot
                    </CardTitle>
                    <div className="flex items-center gap-2">
                        {showPrivacyBadge && (
                            <Badge variant="outline" className="gap-1 text-[10px]">
                                <Shield className="h-3 w-3" />
                                Privacy Protected
                            </Badge>
                        )}
                    </div>
                </div>
            </CardHeader>

            <CardContent className="p-0">
                <div className="relative aspect-video bg-black/30">
                    <AnimatePresence mode="wait">
                        {imageUrl ? (
                            <motion.div
                                key="image"
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                                className="h-full w-full"
                            >
                                {/* Sanitized Image */}
                                <img
                                    src={imageUrl}
                                    alt="Privacy-sanitized crowd snapshot"
                                    className="h-full w-full object-cover"
                                />

                                {/* Overlay with stats */}
                                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent">
                                    <div className="absolute bottom-0 left-0 right-0 p-4">
                                        <div className="flex items-end justify-between">
                                            {/* People Count */}
                                            {peopleCount !== undefined && densityLevel && (
                                                <div
                                                    className={cn(
                                                        "flex items-center gap-3 rounded-lg border px-4 py-2",
                                                        densityColors[densityLevel]
                                                    )}
                                                >
                                                    <span className="text-3xl font-bold">
                                                        {peopleCount}
                                                    </span>
                                                    <div className="text-left">
                                                        <p className="text-xs uppercase tracking-wide opacity-80">
                                                            People
                                                        </p>
                                                        <p className="text-sm font-medium capitalize">
                                                            {densityLevel} Density
                                                        </p>
                                                    </div>
                                                </div>
                                            )}

                                            {/* Capture Time */}
                                            {captureTime && (
                                                <div className="flex items-center gap-2 text-xs text-white/70">
                                                    <Clock className="h-3 w-3" />
                                                    <span>{captureTime.toLocaleTimeString()}</span>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>

                                {/* Privacy watermark */}
                                <div className="absolute right-2 top-2 rounded bg-black/50 px-2 py-1 text-[10px] text-white/50">
                                    Faces Blurred
                                </div>
                            </motion.div>
                        ) : (
                            <motion.div
                                key="placeholder"
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                                className="flex h-full w-full flex-col items-center justify-center"
                            >
                                <EyeOff className="mb-3 h-10 w-10 text-muted-foreground/50" />
                                <p className="text-sm text-muted-foreground">
                                    No snapshot available
                                </p>
                                <p className="mt-1 text-xs text-muted-foreground/70">
                                    Waiting for first capture...
                                </p>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>

                {/* Privacy Info Footer */}
                <div className="flex items-center justify-between border-t border-border/50 bg-card/30 px-4 py-2 text-xs text-muted-foreground">
                    <span>📸 Snapshot sanitized for privacy</span>
                    <span className="flex items-center gap-1">
                        <span className="h-1.5 w-1.5 rounded-full bg-green-500" />
                        Faces blurred • Bodies anonymized
                    </span>
                </div>
            </CardContent>
        </Card>
    );
}

// Compact version for smaller displays
export function SanitizedSnapshotMini({
    imageUrl,
    peopleCount,
    densityLevel,
}: {
    imageUrl: string | null;
    peopleCount?: number;
    densityLevel?: DensityLevel;
}) {
    return (
        <div className="relative aspect-video overflow-hidden rounded-lg bg-black/30">
            {imageUrl ? (
                <>
                    <img
                        src={imageUrl}
                        alt="Crowd snapshot"
                        className="h-full w-full object-cover"
                    />
                    {peopleCount !== undefined && (
                        <div className="absolute bottom-2 left-2 rounded bg-black/70 px-2 py-1 text-sm font-bold text-white">
                            {peopleCount} people
                        </div>
                    )}
                </>
            ) : (
                <div className="flex h-full w-full items-center justify-center">
                    <EyeOff className="h-6 w-6 text-muted-foreground/50" />
                </div>
            )}
        </div>
    );
}
