/**
 * Data API Route
 * CRUD operations for crowd data with filtering and pagination
 */

import { NextRequest } from "next/server";
import {
    getCrowdData,
    getLatestCrowdData,
    getHourlyStats,
    cleanupOldData,
} from "@/lib/firebase/service";
import {
    withSecurity,
    apiError,
    apiSuccess,
} from "@/lib/security/middleware";

/**
 * GET /api/data
 * Retrieve crowd data with optional filters
 * 
 * Query params:
 * - locationId: string (required)
 * - startDate: ISO string
 * - endDate: ISO string
 * - limit: number
 * - type: 'latest' | 'hourly' | 'history'
 */
export async function GET(request: NextRequest) {
    return withSecurity(request, async (req) => {
        try {
            const searchParams = req.nextUrl.searchParams;
            const locationId = searchParams.get("locationId");
            const type = searchParams.get("type") || "latest";
            const startDate = searchParams.get("startDate");
            const endDate = searchParams.get("endDate");
            const limitParam = searchParams.get("limit");

            if (!locationId) {
                return apiError("locationId is required", 400, "missing_field");
            }

            switch (type) {
                case "latest": {
                    const latest = await getLatestCrowdData(locationId);
                    return apiSuccess({
                        data: latest,
                        timestamp: new Date().toISOString(),
                    });
                }

                case "hourly": {
                    const dateParam = searchParams.get("date");
                    const date = dateParam ? new Date(dateParam) : new Date();
                    const stats = await getHourlyStats(locationId, date);
                    return apiSuccess({
                        data: stats,
                        date: date.toISOString().split("T")[0],
                        timestamp: new Date().toISOString(),
                    });
                }

                case "history": {
                    const options: {
                        startDate?: Date;
                        endDate?: Date;
                        pageSize?: number;
                    } = {};

                    if (startDate) {
                        options.startDate = new Date(startDate);
                    }
                    if (endDate) {
                        options.endDate = new Date(endDate);
                    }
                    if (limitParam) {
                        options.pageSize = Math.min(parseInt(limitParam, 10), 500);
                    }

                    const { data } = await getCrowdData(locationId, options);
                    return apiSuccess({
                        data,
                        count: data.length,
                        timestamp: new Date().toISOString(),
                    });
                }

                default:
                    return apiError("Invalid type parameter", 400, "invalid_type");
            }
        } catch (error) {
            console.error("Data retrieval error:", error);
            return apiError(
                error instanceof Error ? error.message : "Failed to retrieve data",
                500,
                "data_error"
            );
        }
    });
}

/**
 * DELETE /api/data
 * Trigger data cleanup (admin only)
 * 
 * Query params:
 * - retentionDays: number (default: 5)
 */
export async function DELETE(request: NextRequest) {
    return withSecurity(request, async (req) => {
        try {
            const searchParams = req.nextUrl.searchParams;
            const retentionDays = parseInt(
                searchParams.get("retentionDays") || "5",
                10
            );

            if (retentionDays < 1 || retentionDays > 30) {
                return apiError(
                    "retentionDays must be between 1 and 30",
                    400,
                    "invalid_param"
                );
            }

            const deletedCount = await cleanupOldData(retentionDays);

            return apiSuccess({
                success: true,
                deletedCount,
                retentionDays,
                timestamp: new Date().toISOString(),
            });
        } catch (error) {
            console.error("Cleanup error:", error);
            return apiError(
                error instanceof Error ? error.message : "Cleanup failed",
                500,
                "cleanup_error"
            );
        }
    });
}
