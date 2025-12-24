"use client";

import React from "react";
import { MapPin, ChevronDown, Check, Plus } from "lucide-react";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Location, DensityLevel } from "@/lib/types";
import { cn } from "@/lib/utils";

interface LocationSelectorProps {
    locations: Location[];
    selectedLocationId: string | null;
    onLocationChange: (locationId: string) => void;
    onAddLocation?: () => void;
    currentDensity?: DensityLevel;
    className?: string;
}

export function LocationSelector({
    locations,
    selectedLocationId,
    onLocationChange,
    onAddLocation,
    currentDensity,
    className,
}: LocationSelectorProps) {
    const selectedLocation = locations.find((l) => l.id === selectedLocationId);

    return (
        <div className={cn("flex items-center gap-2", className)}>
            <Select value={selectedLocationId || ""} onValueChange={onLocationChange}>
                <SelectTrigger className="w-[240px] bg-card/50">
                    <div className="flex items-center gap-2">
                        <MapPin className="h-4 w-4 text-primary" />
                        <SelectValue placeholder="Select location">
                            {selectedLocation?.name || "Select location"}
                        </SelectValue>
                    </div>
                </SelectTrigger>
                <SelectContent>
                    {locations.map((location) => (
                        <SelectItem key={location.id} value={location.id}>
                            <div className="flex items-center justify-between gap-2">
                                <span>{location.name}</span>
                                {!location.isActive && (
                                    <Badge variant="secondary" className="text-[10px]">
                                        Inactive
                                    </Badge>
                                )}
                            </div>
                        </SelectItem>
                    ))}
                    {locations.length === 0 && (
                        <div className="px-2 py-4 text-center text-sm text-muted-foreground">
                            No locations configured
                        </div>
                    )}
                </SelectContent>
            </Select>

            {/* Current Density Indicator */}
            {currentDensity && (
                <Badge
                    variant={
                        currentDensity === "low"
                            ? "density_low"
                            : currentDensity === "medium"
                                ? "density_medium"
                                : "density_high"
                    }
                >
                    {currentDensity}
                </Badge>
            )}

            {/* Add Location Button */}
            {onAddLocation && (
                <Button
                    size="icon"
                    variant="ghost"
                    onClick={onAddLocation}
                    className="h-10 w-10"
                >
                    <Plus className="h-4 w-4" />
                </Button>
            )}
        </div>
    );
}

// Location Card for Grid View
export function LocationCard({
    location,
    isSelected,
    onClick,
    density,
    peopleCount,
}: {
    location: Location;
    isSelected?: boolean;
    onClick?: () => void;
    density?: DensityLevel;
    peopleCount?: number;
}) {
    const densityColors = {
        low: "border-green-500/50 bg-green-500/5",
        medium: "border-yellow-500/50 bg-yellow-500/5",
        high: "border-red-500/50 bg-red-500/5",
    };

    return (
        <button
            onClick={onClick}
            className={cn(
                "relative flex flex-col items-start rounded-xl border-2 bg-card p-4 text-left transition-all hover:shadow-lg",
                isSelected
                    ? "border-primary bg-primary/5"
                    : density
                        ? densityColors[density]
                        : "border-border",
                !location.isActive && "opacity-60"
            )}
        >
            {/* Selected Indicator */}
            {isSelected && (
                <div className="absolute right-2 top-2 rounded-full bg-primary p-1">
                    <Check className="h-3 w-3 text-primary-foreground" />
                </div>
            )}

            {/* Location Icon */}
            <div
                className={cn(
                    "mb-3 rounded-lg p-2",
                    density === "low" && "bg-green-500/10 text-green-500",
                    density === "medium" && "bg-yellow-500/10 text-yellow-500",
                    density === "high" && "bg-red-500/10 text-red-500",
                    !density && "bg-muted text-muted-foreground"
                )}
            >
                <MapPin className="h-5 w-5" />
            </div>

            {/* Location Info */}
            <h3 className="font-semibold">{location.name}</h3>
            <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                {location.description}
            </p>

            {/* Current Status */}
            {density && peopleCount !== undefined && (
                <div className="mt-3 flex items-center gap-2">
                    <span
                        className={cn(
                            "text-2xl font-bold",
                            density === "low" && "text-green-500",
                            density === "medium" && "text-yellow-500",
                            density === "high" && "text-red-500"
                        )}
                    >
                        {peopleCount}
                    </span>
                    <span className="text-xs text-muted-foreground">people now</span>
                </div>
            )}

            {/* Status Badge */}
            {!location.isActive && (
                <Badge variant="secondary" className="mt-2">
                    Inactive
                </Badge>
            )}
        </button>
    );
}

// Compact Location List
export function LocationList({
    locations,
    selectedLocationId,
    onLocationChange,
    statuses,
}: {
    locations: Location[];
    selectedLocationId: string | null;
    onLocationChange: (id: string) => void;
    statuses?: Record<string, { density: DensityLevel; count: number }>;
}) {
    return (
        <div className="space-y-1">
            {locations.map((location) => {
                const status = statuses?.[location.id];
                const isSelected = location.id === selectedLocationId;

                return (
                    <button
                        key={location.id}
                        onClick={() => onLocationChange(location.id)}
                        className={cn(
                            "flex w-full items-center justify-between rounded-lg px-3 py-2 text-left transition-colors",
                            isSelected
                                ? "bg-primary/10 text-primary"
                                : "hover:bg-muted text-foreground"
                        )}
                    >
                        <div className="flex items-center gap-2">
                            <MapPin className="h-4 w-4" />
                            <span className="font-medium">{location.name}</span>
                        </div>
                        {status && (
                            <div className="flex items-center gap-2">
                                <span
                                    className={cn(
                                        "font-bold",
                                        status.density === "low" && "text-green-500",
                                        status.density === "medium" && "text-yellow-500",
                                        status.density === "high" && "text-red-500"
                                    )}
                                >
                                    {status.count}
                                </span>
                                <span
                                    className={cn(
                                        "h-2 w-2 rounded-full",
                                        status.density === "low" && "bg-green-500",
                                        status.density === "medium" && "bg-yellow-500",
                                        status.density === "high" && "bg-red-500"
                                    )}
                                />
                            </div>
                        )}
                    </button>
                );
            })}
        </div>
    );
}
