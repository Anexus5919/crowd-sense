/**
 * Locations API Route
 * CRUD operations for monitored locations
 */

import { NextRequest } from "next/server";
import {
    getLocations,
    getLocation,
    createLocation,
    updateLocation,
    deleteLocation,
    getLatestCrowdData,
} from "@/lib/firebase/service";
import {
    withSecurity,
    apiError,
    apiSuccess,
    sanitizeString,
} from "@/lib/security/middleware";
import { Location, LocationStatus, DensityLevel } from "@/lib/types";

/**
 * GET /api/locations
 * Retrieve all locations or a specific location
 * 
 * Query params:
 * - id: string (optional, for single location)
 * - withStatus: boolean (include current crowd status)
 */
export async function GET(request: NextRequest) {
    return withSecurity(request, async (req) => {
        try {
            const searchParams = req.nextUrl.searchParams;
            const id = searchParams.get("id");
            const withStatus = searchParams.get("withStatus") === "true";

            if (id) {
                const location = await getLocation(id);
                if (!location) {
                    return apiError("Location not found", 404, "not_found");
                }

                if (withStatus) {
                    const status = await getLocationStatus(location);
                    return apiSuccess({ location, status });
                }

                return apiSuccess({ location });
            }

            const locations = await getLocations();

            if (withStatus) {
                const locationsWithStatus = await Promise.all(
                    locations.map(async (location) => ({
                        location,
                        status: await getLocationStatus(location),
                    }))
                );
                return apiSuccess({ locations: locationsWithStatus });
            }

            return apiSuccess({ locations });
        } catch (error) {
            console.error("Location retrieval error:", error);
            return apiError(
                error instanceof Error ? error.message : "Failed to retrieve locations",
                500,
                "location_error"
            );
        }
    });
}

/**
 * POST /api/locations
 * Create a new location
 */
export async function POST(request: NextRequest) {
    return withSecurity(request, async (req) => {
        try {
            const body = await req.json();

            // Validate required fields
            if (!body.name) {
                return apiError("name is required", 400, "missing_field");
            }

            // Sanitize inputs
            const locationData: Omit<Location, "id" | "createdAt" | "updatedAt"> = {
                name: sanitizeString(body.name),
                description: sanitizeString(body.description || ""),
                cameraSourceId: body.cameraSourceId || "0",
                isActive: body.isActive !== false,
                thresholds: {
                    low: body.thresholds?.low || 15,
                    medium: body.thresholds?.medium || 35,
                },
            };

            const created = await createLocation(locationData);

            return apiSuccess({ location: created }, 201);
        } catch (error) {
            console.error("Location creation error:", error);
            return apiError(
                error instanceof Error ? error.message : "Failed to create location",
                500,
                "create_error"
            );
        }
    });
}

/**
 * PUT /api/locations
 * Update an existing location
 */
export async function PUT(request: NextRequest) {
    return withSecurity(request, async (req) => {
        try {
            const body = await req.json();

            if (!body.id) {
                return apiError("id is required", 400, "missing_field");
            }

            // Check if location exists
            const existing = await getLocation(body.id);
            if (!existing) {
                return apiError("Location not found", 404, "not_found");
            }

            // Prepare update data
            const updateData: Partial<Location> = {};

            if (body.name !== undefined) {
                updateData.name = sanitizeString(body.name);
            }
            if (body.description !== undefined) {
                updateData.description = sanitizeString(body.description);
            }
            if (body.cameraSourceId !== undefined) {
                updateData.cameraSourceId = body.cameraSourceId;
            }
            if (body.isActive !== undefined) {
                updateData.isActive = body.isActive;
            }
            if (body.thresholds) {
                updateData.thresholds = {
                    low: body.thresholds.low || existing.thresholds.low,
                    medium: body.thresholds.medium || existing.thresholds.medium,
                };
            }

            await updateLocation(body.id, updateData);

            const updated = await getLocation(body.id);

            return apiSuccess({ location: updated });
        } catch (error) {
            console.error("Location update error:", error);
            return apiError(
                error instanceof Error ? error.message : "Failed to update location",
                500,
                "update_error"
            );
        }
    });
}

/**
 * DELETE /api/locations
 * Delete a location
 */
export async function DELETE(request: NextRequest) {
    return withSecurity(request, async (req) => {
        try {
            const searchParams = req.nextUrl.searchParams;
            const id = searchParams.get("id");

            if (!id) {
                return apiError("id is required", 400, "missing_field");
            }

            // Check if location exists
            const existing = await getLocation(id);
            if (!existing) {
                return apiError("Location not found", 404, "not_found");
            }

            await deleteLocation(id);

            return apiSuccess({ success: true, deletedId: id });
        } catch (error) {
            console.error("Location deletion error:", error);
            return apiError(
                error instanceof Error ? error.message : "Failed to delete location",
                500,
                "delete_error"
            );
        }
    });
}

/**
 * Helper: Get current status for a location
 */
async function getLocationStatus(location: Location): Promise<LocationStatus> {
    const latestData = await getLatestCrowdData(location.id);

    if (!latestData) {
        return {
            locationId: location.id,
            locationName: location.name,
            currentCount: 0,
            densityLevel: "low" as DensityLevel,
            lastUpdated: new Date(),
            trend: "stable",
        };
    }

    return {
        locationId: location.id,
        locationName: location.name,
        currentCount: latestData.peopleCount,
        densityLevel: latestData.densityLevel,
        lastUpdated: latestData.timestamp,
        trend: "stable", // TODO: Calculate trend from recent data
    };
}
