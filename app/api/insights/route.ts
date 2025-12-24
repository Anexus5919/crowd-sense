/**
 * Insights API Route
 * AI-generated suggestions and pattern analysis
 */

import { NextRequest } from "next/server";
import {
    getDailyInsight,
    getHourlyStats,
    getLocation,
    saveInsight,
} from "@/lib/firebase/service";
import {
    withSecurity,
    apiError,
    apiSuccess,
} from "@/lib/security/middleware";
import { AISuggestion, DailyInsight, TimeRange } from "@/lib/types";

/**
 * GET /api/insights
 * Retrieve AI insights for a location
 * 
 * Query params:
 * - locationId: string (required)
 * - date: YYYY-MM-DD (optional, defaults to today)
 * - type: 'daily' | 'suggestions' | 'patterns'
 */
export async function GET(request: NextRequest) {
    return withSecurity(request, async (req) => {
        try {
            const searchParams = req.nextUrl.searchParams;
            const locationId = searchParams.get("locationId");
            const dateParam = searchParams.get("date");
            const type = searchParams.get("type") || "daily";

            if (!locationId) {
                return apiError("locationId is required", 400, "missing_field");
            }

            // Verify location exists
            const location = await getLocation(locationId);
            if (!location) {
                return apiError("Location not found", 404, "not_found");
            }

            const date = dateParam || new Date().toISOString().split("T")[0];

            switch (type) {
                case "daily": {
                    let insight = await getDailyInsight(locationId, date);

                    // Generate insight if not exists
                    if (!insight) {
                        insight = await generateDailyInsight(locationId, date);
                    }

                    return apiSuccess({ insight });
                }

                case "suggestions": {
                    const suggestions = await generateSuggestions(locationId, date);
                    return apiSuccess({ suggestions });
                }

                case "patterns": {
                    const patterns = await analyzePatterns(locationId);
                    return apiSuccess({ patterns });
                }

                default:
                    return apiError("Invalid type parameter", 400, "invalid_type");
            }
        } catch (error) {
            console.error("Insights error:", error);
            return apiError(
                error instanceof Error ? error.message : "Failed to generate insights",
                500,
                "insights_error"
            );
        }
    });
}

/**
 * POST /api/insights/generate
 * Force regenerate insights for a location
 */
export async function POST(request: NextRequest) {
    return withSecurity(request, async (req) => {
        try {
            const body = await req.json();

            if (!body.locationId) {
                return apiError("locationId is required", 400, "missing_field");
            }

            const date = body.date || new Date().toISOString().split("T")[0];
            const insight = await generateDailyInsight(body.locationId, date);

            return apiSuccess({ insight, generated: true });
        } catch (error) {
            console.error("Insight generation error:", error);
            return apiError(
                error instanceof Error ? error.message : "Failed to generate insight",
                500,
                "generation_error"
            );
        }
    });
}

/**
 * Generate daily insight from hourly stats
 */
async function generateDailyInsight(
    locationId: string,
    date: string
): Promise<DailyInsight> {
    const stats = await getHourlyStats(locationId, new Date(date));

    // Find peak hours (top 3 by average count)
    const sortedByCount = [...stats]
        .filter((s) => s.dataPoints > 0)
        .sort((a, b) => b.averageCount - a.averageCount);

    const peakHours: TimeRange[] = sortedByCount.slice(0, 3).map((s) => ({
        start: `${s.hour.toString().padStart(2, "0")}:00`,
        end: `${((s.hour + 1) % 24).toString().padStart(2, "0")}:00`,
        averageCount: s.averageCount,
    }));

    // Find low traffic windows (bottom 3 by average count, during operating hours)
    const operatingHours = stats.filter(
        (s) => s.hour >= 8 && s.hour <= 22 && s.dataPoints > 0
    );
    const sortedLow = [...operatingHours].sort(
        (a, b) => a.averageCount - b.averageCount
    );

    const lowTrafficWindows: TimeRange[] = sortedLow.slice(0, 3).map((s) => ({
        start: `${s.hour.toString().padStart(2, "0")}:00`,
        end: `${((s.hour + 1) % 24).toString().padStart(2, "0")}:00`,
        averageCount: s.averageCount,
    }));

    // Calculate averages
    const totalCount = stats.reduce((sum, s) => sum + s.averageCount, 0);
    const dataPointCount = stats.filter((s) => s.dataPoints > 0).length;
    const avgCount = dataPointCount > 0 ? Math.round(totalCount / dataPointCount) : 0;

    // Determine average density
    let avgDensity: "low" | "medium" | "high" = "low";
    if (avgCount > 35) avgDensity = "high";
    else if (avgCount > 15) avgDensity = "medium";

    // Generate suggestions
    const suggestions = generateSuggestionTexts(
        peakHours,
        lowTrafficWindows,
        avgDensity
    );

    const insight: DailyInsight = {
        id: `insight-${locationId}-${date}`,
        locationId,
        date,
        peakHours,
        lowTrafficWindows,
        averagePeopleCount: avgCount,
        averageDensity: avgDensity,
        suggestions,
        generatedAt: new Date(),
    };

    // Save to database
    await saveInsight(insight);

    return insight;
}

/**
 * Generate AI-style suggestion cards
 */
async function generateSuggestions(
    locationId: string,
    date: string
): Promise<AISuggestion[]> {
    const insight = await getDailyInsight(locationId, date);
    const suggestions: AISuggestion[] = [];

    if (insight) {
        // Best time suggestion
        if (insight.lowTrafficWindows.length > 0) {
            const best = insight.lowTrafficWindows[0];
            suggestions.push({
                id: "best-time",
                type: "best-time",
                title: "Best Time to Visit",
                description: `${best.start} - ${best.end} typically has the lowest crowd (avg ${best.averageCount} people)`,
                timeRange: best,
                confidence: 0.85,
                priority: "high",
            });
        }

        // Peak warning
        if (insight.peakHours.length > 0) {
            const peak = insight.peakHours[0];
            suggestions.push({
                id: "peak-warning",
                type: "peak-warning",
                title: "Avoid Peak Hours",
                description: `${peak.start} - ${peak.end} is the busiest time (avg ${peak.averageCount} people)`,
                timeRange: peak,
                confidence: 0.9,
                priority: "medium",
            });
        }

        // Trend suggestion
        suggestions.push({
            id: "trend",
            type: "trend",
            title: "Daily Pattern",
            description:
                insight.averageDensity === "high"
                    ? "This location tends to be busy. Consider visiting during early morning or late evening."
                    : insight.averageDensity === "medium"
                        ? "Moderate crowds expected. Timing your visit can make a difference."
                        : "Generally low crowds. Most times are good for visiting.",
            confidence: 0.75,
            priority: "low",
        });
    } else {
        // No data available
        suggestions.push({
            id: "no-data",
            type: "trend",
            title: "Building Insights",
            description:
                "We're collecting data to provide personalized suggestions. Check back soon!",
            confidence: 0.5,
            priority: "low",
        });
    }

    return suggestions;
}

/**
 * Analyze weekly patterns
 */
async function analyzePatterns(locationId: string): Promise<{
    weekdayAverage: number;
    weekendAverage: number;
    busiestDay: string;
    quietestDay: string;
    recommendation: string;
}> {
    // This would analyze last 7 days of data
    // For now, return mock pattern data

    return {
        weekdayAverage: 28,
        weekendAverage: 15,
        busiestDay: "Wednesday",
        quietestDay: "Sunday",
        recommendation:
            "Weekends have 46% less crowd on average. If flexible, consider visiting on Sundays.",
    };
}

/**
 * Generate human-readable suggestion texts
 */
function generateSuggestionTexts(
    peakHours: TimeRange[],
    lowTrafficWindows: TimeRange[],
    avgDensity: "low" | "medium" | "high"
): string[] {
    const suggestions: string[] = [];

    if (lowTrafficWindows.length > 0) {
        const best = lowTrafficWindows[0];
        suggestions.push(
            `🟢 Best time to visit: ${best.start} - ${best.end} (Low crowd expected, ~${best.averageCount} people)`
        );
    }

    if (peakHours.length > 0) {
        const peak = peakHours[0];
        suggestions.push(
            `🔴 Avoid peak hours: ${peak.start} - ${peak.end} (High density, ~${peak.averageCount} people)`
        );
    }

    if (avgDensity === "high") {
        suggestions.push(
            "⚠️ This location is generally busy. Plan your visit during off-peak hours."
        );
    } else if (avgDensity === "low") {
        suggestions.push(
            "✨ This location typically has low crowds. Feel free to visit anytime!"
        );
    }

    if (lowTrafficWindows.length > 1) {
        const alt = lowTrafficWindows[1];
        suggestions.push(
            `💡 Alternative quiet time: ${alt.start} - ${alt.end} (~${alt.averageCount} people)`
        );
    }

    return suggestions;
}
