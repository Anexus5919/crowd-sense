"use client";

import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import {
    MapPin,
    Plus,
    Settings2,
    Trash2,
    Power,
    PowerOff,
    Edit,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { LocationCard } from "@/components/dashboard/LocationSelector";
import { Location, DensityLevel } from "@/lib/types";
import { cn } from "@/lib/utils";

export default function LocationsPage() {
    const [locations, setLocations] = useState<Location[]>([]);
    const [statuses, setStatuses] = useState<
        Record<string, { density: DensityLevel; count: number }>
    >({});
    const [isLoading, setIsLoading] = useState(true);
    const [showAddForm, setShowAddForm] = useState(false);

    useEffect(() => {
        fetchLocations();
    }, []);

    const fetchLocations = async () => {
        try {
            const response = await fetch("/api/locations?withStatus=true");
            const data = await response.json();

            if (data.locations) {
                const locs = data.locations.map(
                    (l: { location: Location; status: { densityLevel: DensityLevel; currentCount: number } }) => l.location
                );
                setLocations(locs);

                // Build statuses
                const statusMap: Record<string, { density: DensityLevel; count: number }> = {};
                data.locations.forEach(
                    (l: { location: Location; status: { densityLevel: DensityLevel; currentCount: number } }) => {
                        statusMap[l.location.id] = {
                            density: l.status.densityLevel,
                            count: l.status.currentCount,
                        };
                    }
                );
                setStatuses(statusMap);
            }
        } catch (error) {
            console.error("Failed to fetch locations:", error);
        } finally {
            setIsLoading(false);
        }
    };

    const toggleLocationActive = async (location: Location) => {
        try {
            await fetch("/api/locations", {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    id: location.id,
                    isActive: !location.isActive,
                }),
            });
            fetchLocations();
        } catch (error) {
            console.error("Failed to toggle location:", error);
        }
    };

    const deleteLocation = async (id: string) => {
        if (!confirm("Are you sure you want to delete this location?")) return;

        try {
            await fetch(`/api/locations?id=${id}`, { method: "DELETE" });
            fetchLocations();
        } catch (error) {
            console.error("Failed to delete location:", error);
        }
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
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight">Locations</h1>
                    <p className="text-sm text-muted-foreground">
                        Manage monitored areas and camera sources
                    </p>
                </div>
                <Button onClick={() => setShowAddForm(true)} className="gap-2">
                    <Plus className="h-4 w-4" />
                    Add Location
                </Button>
            </div>

            {/* Locations Grid */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {locations.map((location, index) => (
                    <motion.div
                        key={location.id}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: index * 0.1 }}
                    >
                        <Card variant="glass" className="relative overflow-hidden">
                            {/* Status Badge */}
                            <div className="absolute right-3 top-3">
                                {location.isActive ? (
                                    <Badge variant="success" className="gap-1">
                                        <span className="h-2 w-2 rounded-full bg-green-500 pulse-live" />
                                        Active
                                    </Badge>
                                ) : (
                                    <Badge variant="secondary">Inactive</Badge>
                                )}
                            </div>

                            <CardHeader className="pb-3">
                                <div className="flex items-center gap-3">
                                    <div
                                        className={cn(
                                            "rounded-lg p-2",
                                            statuses[location.id]?.density === "low" &&
                                            "bg-green-500/10 text-green-500",
                                            statuses[location.id]?.density === "medium" &&
                                            "bg-yellow-500/10 text-yellow-500",
                                            statuses[location.id]?.density === "high" &&
                                            "bg-red-500/10 text-red-500",
                                            !statuses[location.id] &&
                                            "bg-muted text-muted-foreground"
                                        )}
                                    >
                                        <MapPin className="h-5 w-5" />
                                    </div>
                                    <div>
                                        <CardTitle className="text-base">{location.name}</CardTitle>
                                        <p className="text-xs text-muted-foreground line-clamp-1">
                                            {location.description}
                                        </p>
                                    </div>
                                </div>
                            </CardHeader>

                            <CardContent>
                                {/* Current Status */}
                                {statuses[location.id] && (
                                    <div className="mb-4 flex items-center gap-3">
                                        <span
                                            className={cn(
                                                "text-3xl font-bold",
                                                statuses[location.id].density === "low" &&
                                                "text-green-500",
                                                statuses[location.id].density === "medium" &&
                                                "text-yellow-500",
                                                statuses[location.id].density === "high" &&
                                                "text-red-500"
                                            )}
                                        >
                                            {statuses[location.id].count}
                                        </span>
                                        <span className="text-sm text-muted-foreground">
                                            people now
                                        </span>
                                    </div>
                                )}

                                {/* Thresholds */}
                                <div className="mb-4 flex items-center gap-4 text-xs text-muted-foreground">
                                    <span>{`Low: ≤${location.thresholds.low}`}</span>
                                    <span>{`Medium: ≤${location.thresholds.medium}`}</span>
                                    <span>{`High: >${location.thresholds.medium}`}</span>
                                </div>

                                {/* Actions */}
                                <div className="flex items-center gap-2">
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        className="flex-1 gap-1"
                                        onClick={() => toggleLocationActive(location)}
                                    >
                                        {location.isActive ? (
                                            <>
                                                <PowerOff className="h-3 w-3" />
                                                Disable
                                            </>
                                        ) : (
                                            <>
                                                <Power className="h-3 w-3" />
                                                Enable
                                            </>
                                        )}
                                    </Button>
                                    <Button variant="ghost" size="icon" className="h-8 w-8">
                                        <Edit className="h-3 w-3" />
                                    </Button>
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        className="h-8 w-8 text-destructive"
                                        onClick={() => deleteLocation(location.id)}
                                    >
                                        <Trash2 className="h-3 w-3" />
                                    </Button>
                                </div>
                            </CardContent>
                        </Card>
                    </motion.div>
                ))}

                {/* Empty State */}
                {locations.length === 0 && (
                    <div className="col-span-full flex flex-col items-center justify-center py-12 text-center">
                        <MapPin className="mb-4 h-12 w-12 text-muted-foreground opacity-50" />
                        <h3 className="font-medium">No locations configured</h3>
                        <p className="mt-1 text-sm text-muted-foreground">
                            Add your first location to start monitoring
                        </p>
                        <Button className="mt-4 gap-2" onClick={() => setShowAddForm(true)}>
                            <Plus className="h-4 w-4" />
                            Add Location
                        </Button>
                    </div>
                )}
            </div>
        </div>
    );
}
