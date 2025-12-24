"use client";

import React, { useEffect, useState, useRef, useCallback } from "react";
import Webcam from "react-webcam";
import { motion, AnimatePresence } from "framer-motion";
import { Camera, CameraOff, Loader2, AlertCircle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

interface CameraCaptureProps {
    locationId: string;
    captureIntervalSeconds?: number;
    onCapture?: (imageData: string) => void;
    onAnalysisComplete?: (result: AnalysisResult) => void;
    isEnabled?: boolean;
    showPreview?: boolean;
}

interface AnalysisResult {
    peopleCount: number;
    densityLevel: "low" | "medium" | "high";
    confidence: number;
    processingTimeMs: number;
}

export function CameraCapture({
    locationId,
    captureIntervalSeconds = 60,
    onCapture,
    onAnalysisComplete,
    isEnabled = true,
    showPreview = true,
}: CameraCaptureProps) {
    const webcamRef = useRef<Webcam>(null);
    const intervalRef = useRef<number | null>(null);
    const [isCapturing, setIsCapturing] = useState(false);
    const [isAnalyzing, setIsAnalyzing] = useState(false);
    const [cameraError, setCameraError] = useState<string | null>(null);
    const [countdown, setCountdown] = useState(captureIntervalSeconds);
    const [lastCapture, setLastCapture] = useState<Date | null>(null);
    const [lastResult, setLastResult] = useState<AnalysisResult | null>(null);
    const [cameraReady, setCameraReady] = useState(false);

    // Capture and analyze snapshot
    const captureAndAnalyze = useCallback(async () => {
        if (!webcamRef.current || !cameraReady || isCapturing) return;

        setIsCapturing(true);
        setIsAnalyzing(true);

        try {
            // Capture image
            const imageSrc = webcamRef.current.getScreenshot();
            if (!imageSrc) {
                throw new Error("Failed to capture image");
            }

            setLastCapture(new Date());
            onCapture?.(imageSrc);

            // Send to API for analysis
            const response = await fetch("/api/analyze", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    imageData: imageSrc,
                    locationId,
                    capturedAt: new Date().toISOString(),
                }),
            });

            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.error?.message || "Analysis failed");
            }

            const data = await response.json();
            setLastResult(data.result);
            onAnalysisComplete?.(data.result);
        } catch (error) {
            console.error("Capture/analysis error:", error);
            setCameraError(
                error instanceof Error ? error.message : "Unknown error occurred"
            );
        } finally {
            setIsCapturing(false);
            setIsAnalyzing(false);
            setCountdown(captureIntervalSeconds);
        }
    }, [
        cameraReady,
        isCapturing,
        locationId,
        onCapture,
        onAnalysisComplete,
        captureIntervalSeconds,
    ]);

    // Use ref to always have access to latest captureAndAnalyze without recreating interval
    const captureAndAnalyzeRef = useRef(captureAndAnalyze);
    useEffect(() => {
        captureAndAnalyzeRef.current = captureAndAnalyze;
    }, [captureAndAnalyze]);

    // Setup capture interval - using refs to avoid dependency issues
    useEffect(() => {
        if (!isEnabled || !cameraReady) {
            if (intervalRef.current) {
                window.clearInterval(intervalRef.current);
                intervalRef.current = null;
            }
            setCountdown(captureIntervalSeconds);
            return;
        }

        // Track countdown separately to avoid triggering re-renders in interval
        let currentCountdown = captureIntervalSeconds;

        // Initial capture after short delay
        const initialTimeout = window.setTimeout(() => {
            captureAndAnalyzeRef.current();
        }, 2000);

        // Countdown timer - runs every second
        const countdownInterval = window.setInterval(() => {
            currentCountdown -= 1;

            if (currentCountdown <= 0) {
                // Time to capture!
                captureAndAnalyzeRef.current();
                currentCountdown = captureIntervalSeconds;
            }

            // Update UI
            setCountdown(currentCountdown);
        }, 1000);

        intervalRef.current = countdownInterval;

        return () => {
            if (intervalRef.current) {
                window.clearInterval(intervalRef.current);
                intervalRef.current = null;
            }
            window.clearTimeout(initialTimeout);
        };
    }, [isEnabled, cameraReady, captureIntervalSeconds]); // Note: captureAndAnalyze removed from deps

    const handleUserMedia = useCallback(() => {
        setCameraReady(true);
        setCameraError(null);
    }, []);

    const handleUserMediaError = useCallback((error: string | DOMException) => {
        setCameraReady(false);
        const message =
            error instanceof DOMException
                ? error.message
                : "Failed to access camera. Please ensure camera permissions are granted.";
        setCameraError(message);
    }, []);

    const progressPercentage =
        ((captureIntervalSeconds - countdown) / captureIntervalSeconds) * 100;

    return (
        <Card variant="glass" className="overflow-hidden">
            <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                    <CardTitle className="flex items-center gap-2">
                        <Camera className="h-5 w-5 text-primary" />
                        Camera Feed
                    </CardTitle>
                    <div className="flex items-center gap-2">
                        {cameraReady && isEnabled && (
                            <Badge variant="success" className="pulse-live">
                                <span className="mr-1.5 h-2 w-2 rounded-full bg-green-500" />
                                Live
                            </Badge>
                        )}
                        {!isEnabled && <Badge variant="secondary">Paused</Badge>}
                    </div>
                </div>
            </CardHeader>

            <CardContent className="p-0">
                <div className="relative aspect-video bg-black/50">
                    {/* Camera Preview */}
                    {showPreview && !cameraError && (
                        <Webcam
                            ref={webcamRef}
                            audio={false}
                            screenshotFormat="image/jpeg"
                            screenshotQuality={0.85}
                            videoConstraints={{
                                width: 1280,
                                height: 720,
                                facingMode: "environment",
                            }}
                            onUserMedia={handleUserMedia}
                            onUserMediaError={handleUserMediaError}
                            className="h-full w-full object-cover"
                        />
                    )}

                    {/* Error State */}
                    <AnimatePresence>
                        {cameraError && (
                            <motion.div
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                                className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 p-6 text-center"
                            >
                                <AlertCircle className="mb-4 h-12 w-12 text-destructive" />
                                <p className="mb-4 text-sm text-muted-foreground">
                                    {cameraError}
                                </p>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => {
                                        setCameraError(null);
                                        setCameraReady(false);
                                    }}
                                >
                                    Retry
                                </Button>
                            </motion.div>
                        )}
                    </AnimatePresence>

                    {/* Loading State */}
                    {!cameraReady && !cameraError && (
                        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/50">
                            <CameraOff className="mb-4 h-12 w-12 text-muted-foreground" />
                            <p className="text-sm text-muted-foreground">
                                Initializing camera...
                            </p>
                        </div>
                    )}

                    {/* Analysis Overlay */}
                    <AnimatePresence>
                        {isAnalyzing && (
                            <motion.div
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                                className="absolute inset-0 flex items-center justify-center bg-black/60"
                            >
                                <div className="flex flex-col items-center gap-3">
                                    <Loader2 className="h-8 w-8 animate-spin text-primary" />
                                    <p className="text-sm font-medium">Analyzing...</p>
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>

                    {/* Capture Flash */}
                    <AnimatePresence>
                        {isCapturing && !isAnalyzing && (
                            <motion.div
                                initial={{ opacity: 1 }}
                                animate={{ opacity: 0 }}
                                exit={{ opacity: 0 }}
                                transition={{ duration: 0.3 }}
                                className="absolute inset-0 bg-white"
                            />
                        )}
                    </AnimatePresence>

                    {/* Info Overlay */}
                    {cameraReady && (
                        <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent p-4">
                            <div className="flex items-center justify-between gap-4">
                                {/* Last Result */}
                                {lastResult && (
                                    <motion.div
                                        initial={{ opacity: 0, y: 10 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        className="flex items-center gap-3"
                                    >
                                        <div
                                            className={cn(
                                                "flex items-center gap-2 rounded-lg px-3 py-1.5",
                                                lastResult.densityLevel === "low" &&
                                                "bg-green-500/20 text-green-400",
                                                lastResult.densityLevel === "medium" &&
                                                "bg-yellow-500/20 text-yellow-400",
                                                lastResult.densityLevel === "high" &&
                                                "bg-red-500/20 text-red-400"
                                            )}
                                        >
                                            <span className="text-2xl font-bold">
                                                {lastResult.peopleCount}
                                            </span>
                                            <span className="text-xs uppercase">
                                                {lastResult.densityLevel}
                                            </span>
                                        </div>
                                    </motion.div>
                                )}

                                {/* Countdown */}
                                {isEnabled && (
                                    <div className="flex items-center gap-2 text-xs text-white/70">
                                        <span>Next capture in</span>
                                        <span className="font-mono text-white">{countdown}s</span>
                                    </div>
                                )}
                            </div>

                            {/* Progress Bar */}
                            {isEnabled && (
                                <div className="mt-2">
                                    <Progress
                                        value={progressPercentage}
                                        className="h-1 bg-white/10"
                                        indicatorClassName="bg-primary"
                                    />
                                </div>
                            )}
                        </div>
                    )}
                </div>

                {/* Manual Capture Button */}
                <div className="flex items-center justify-between border-t border-border/50 bg-card/50 p-3">
                    <div className="text-xs text-muted-foreground">
                        {lastCapture && (
                            <span>Last capture: {lastCapture.toLocaleTimeString()}</span>
                        )}
                    </div>
                    <Button
                        size="sm"
                        variant="outline"
                        onClick={captureAndAnalyze}
                        disabled={!cameraReady || isCapturing}
                    >
                        {isCapturing ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                            <Camera className="h-4 w-4" />
                        )}
                        <span className="ml-2">Capture Now</span>
                    </Button>
                </div>
            </CardContent>
        </Card>
    );
}
