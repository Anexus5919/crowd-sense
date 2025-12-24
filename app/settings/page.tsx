"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import {
    Settings,
    Camera,
    Bell,
    Shield,
    Database,
    Clock,
    Save,
    RotateCcw,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";

export default function SettingsPage() {
    const [settings, setSettings] = useState({
        captureInterval: 60,
        dataRetention: 5,
        aiConfidence: 0.7,
        notificationsEnabled: true,
        lowThreshold: 15,
        mediumThreshold: 35,
    });

    const handleSave = () => {
        // In production, this would save to backend
        alert("Settings saved! (Demo mode - changes are not persisted)");
    };

    const handleReset = () => {
        setSettings({
            captureInterval: 60,
            dataRetention: 5,
            aiConfidence: 0.7,
            notificationsEnabled: true,
            lowThreshold: 15,
            mediumThreshold: 35,
        });
    };

    return (
        <div className="container-app py-6 space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
                    <p className="text-sm text-muted-foreground">
                        Configure capture, analysis, and notification settings
                    </p>
                </div>
                <div className="flex items-center gap-2">
                    <Button variant="outline" onClick={handleReset}>
                        <RotateCcw className="mr-2 h-4 w-4" />
                        Reset
                    </Button>
                    <Button onClick={handleSave}>
                        <Save className="mr-2 h-4 w-4" />
                        Save Changes
                    </Button>
                </div>
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
                {/* Capture Settings */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                >
                    <Card variant="glass">
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2 text-base">
                                <Camera className="h-5 w-5 text-primary" />
                                Capture Settings
                            </CardTitle>
                            <CardDescription>
                                Configure snapshot capture behavior
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div>
                                <label className="text-sm font-medium">
                                    Capture Interval (seconds)
                                </label>
                                <input
                                    type="range"
                                    min="30"
                                    max="300"
                                    step="30"
                                    value={settings.captureInterval}
                                    onChange={(e) =>
                                        setSettings({
                                            ...settings,
                                            captureInterval: parseInt(e.target.value),
                                        })
                                    }
                                    className="mt-2 w-full"
                                />
                                <div className="mt-1 flex justify-between text-xs text-muted-foreground">
                                    <span>30s</span>
                                    <span className="font-medium text-foreground">
                                        {settings.captureInterval}s
                                    </span>
                                    <span>5min</span>
                                </div>
                            </div>

                            <div className="rounded-lg bg-muted/30 p-3">
                                <p className="text-xs text-muted-foreground">
                                    ⚡ Recommended: 60 seconds for optimal balance between
                                    real-time updates and performance.
                                </p>
                            </div>
                        </CardContent>
                    </Card>
                </motion.div>

                {/* AI Settings */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.1 }}
                >
                    <Card variant="glass">
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2 text-base">
                                <Shield className="h-5 w-5 text-primary" />
                                AI Configuration
                            </CardTitle>
                            <CardDescription>
                                Tune AI detection parameters
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div>
                                <label className="text-sm font-medium">
                                    Confidence Threshold
                                </label>
                                <input
                                    type="range"
                                    min="0.5"
                                    max="0.95"
                                    step="0.05"
                                    value={settings.aiConfidence}
                                    onChange={(e) =>
                                        setSettings({
                                            ...settings,
                                            aiConfidence: parseFloat(e.target.value),
                                        })
                                    }
                                    className="mt-2 w-full"
                                />
                                <div className="mt-1 flex justify-between text-xs text-muted-foreground">
                                    <span>50%</span>
                                    <span className="font-medium text-foreground">
                                        {Math.round(settings.aiConfidence * 100)}%
                                    </span>
                                    <span>95%</span>
                                </div>
                            </div>

                            <div>
                                <label className="text-sm font-medium">AI Provider</label>
                                <div className="mt-2 flex items-center gap-2">
                                    <Badge variant="success">Google Vision API</Badge>
                                    <span className="text-xs text-muted-foreground">
                                        (Requires API key)
                                    </span>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </motion.div>

                {/* Density Thresholds */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.2 }}
                >
                    <Card variant="glass">
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2 text-base">
                                <Clock className="h-5 w-5 text-primary" />
                                Density Thresholds
                            </CardTitle>
                            <CardDescription>
                                Define what counts as low, medium, and high density
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div>
                                <div className="flex items-center justify-between">
                                    <label className="text-sm font-medium">Low Threshold</label>
                                    <span className="text-sm text-green-500">
                                        ≤{settings.lowThreshold} people
                                    </span>
                                </div>
                                <input
                                    type="range"
                                    min="5"
                                    max="30"
                                    value={settings.lowThreshold}
                                    onChange={(e) =>
                                        setSettings({
                                            ...settings,
                                            lowThreshold: parseInt(e.target.value),
                                        })
                                    }
                                    className="mt-2 w-full"
                                />
                            </div>

                            <div>
                                <div className="flex items-center justify-between">
                                    <label className="text-sm font-medium">Medium Threshold</label>
                                    <span className="text-sm text-yellow-500">
                                        ≤{settings.mediumThreshold} people
                                    </span>
                                </div>
                                <input
                                    type="range"
                                    min="20"
                                    max="60"
                                    value={settings.mediumThreshold}
                                    onChange={(e) =>
                                        setSettings({
                                            ...settings,
                                            mediumThreshold: parseInt(e.target.value),
                                        })
                                    }
                                    className="mt-2 w-full"
                                />
                            </div>

                            <div className="flex items-center gap-2 text-sm">
                                <span className="text-red-500">High:</span>
                                <span className="text-muted-foreground">
                                    {`>${settings.mediumThreshold} people`}
                                </span>
                            </div>
                        </CardContent>
                    </Card>
                </motion.div>

                {/* Data Retention */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.3 }}
                >
                    <Card variant="glass">
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2 text-base">
                                <Database className="h-5 w-5 text-primary" />
                                Data Retention
                            </CardTitle>
                            <CardDescription>
                                Configure how long data is stored
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div>
                                <label className="text-sm font-medium">
                                    Retention Period (days)
                                </label>
                                <input
                                    type="range"
                                    min="1"
                                    max="14"
                                    value={settings.dataRetention}
                                    onChange={(e) =>
                                        setSettings({
                                            ...settings,
                                            dataRetention: parseInt(e.target.value),
                                        })
                                    }
                                    className="mt-2 w-full"
                                />
                                <div className="mt-1 flex justify-between text-xs text-muted-foreground">
                                    <span>1 day</span>
                                    <span className="font-medium text-foreground">
                                        {settings.dataRetention} days
                                    </span>
                                    <span>14 days</span>
                                </div>
                            </div>

                            <div className="rounded-lg bg-green-500/10 border border-green-500/20 p-3">
                                <p className="text-xs text-green-500">
                                    🔒 Privacy: FIFO deletion ensures old data is automatically
                                    removed. No images are ever stored.
                                </p>
                            </div>
                        </CardContent>
                    </Card>
                </motion.div>
            </div>

            {/* System Status */}
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 }}
            >
                <Card variant="glass">
                    <CardHeader>
                        <CardTitle className="text-base">System Status</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                            <div className="flex items-center justify-between rounded-lg bg-muted/30 p-3">
                                <span className="text-sm">Camera</span>
                                <Badge variant="success">Ready</Badge>
                            </div>
                            <div className="flex items-center justify-between rounded-lg bg-muted/30 p-3">
                                <span className="text-sm">AI Service</span>
                                <Badge variant="success">Connected</Badge>
                            </div>
                            <div className="flex items-center justify-between rounded-lg bg-muted/30 p-3">
                                <span className="text-sm">Database</span>
                                <Badge variant="secondary">Mock Mode</Badge>
                            </div>
                            <div className="flex items-center justify-between rounded-lg bg-muted/30 p-3">
                                <span className="text-sm">Last Cleanup</span>
                                <Badge variant="outline">Auto</Badge>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </motion.div>
        </div>
    );
}
