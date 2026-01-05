/**
 * Analyze API Route
 * Orchestrates snapshot analysis through local AI service
 */

import { NextRequest, NextResponse } from "next/server";
import { analyzeImage, checkAIServiceHealth } from "@/lib/ai/client";
import { saveCrowdDataPoint } from "@/lib/firebase/service";
import {
    withSecurity,
    validateBase64Image,
    checkImageSize,
    apiError,
    apiSuccess,
} from "@/lib/security/middleware";
import { CaptureRequest, CaptureResponse } from "@/lib/types";

/**
 * POST /api/analyze
 * Analyze a captured snapshot using local OpenCV + MediaPipe service
 */
export async function POST(request: NextRequest) {
    return withSecurity(request, async (req) => {
        try {
            const body: CaptureRequest = await req.json();

            // Validate required fields
            if (!body.imageData) {
                return apiError("imageData is required", 400, "missing_field");
            }

            if (!body.locationId) {
                return apiError("locationId is required", 400, "missing_field");
            }

            // Validate image
            if (!validateBase64Image(body.imageData)) {
                return apiError("Invalid image format", 400, "invalid_image");
            }

            // Check image size (max 5MB)
            if (!checkImageSize(body.imageData, 5)) {
                return apiError("Image too large (max 5MB)", 400, "image_too_large");
            }

            // Analyze image with local AI service
            const analysisResult = await analyzeImage({
                imageBase64: body.imageData,
                locationId: body.locationId,
            });

            // Save extracted metadata to database
            const savedData = await saveCrowdDataPoint({
                locationId: body.locationId,
                timestamp: new Date(body.capturedAt || new Date().toISOString()),
                peopleCount: analysisResult.peopleCount,
                densityLevel: analysisResult.densityLevel,
                confidence: analysisResult.confidence,
                processingTimeMs: analysisResult.processingTimeMs,
                aiProvider: "local-opencv",
            });

            // Note: Image is NOT stored - only metadata is persisted
            const response: CaptureResponse = {
                success: true,
                analysisId: savedData.id,
                result: analysisResult,
            };

            return apiSuccess(response, 200);
        } catch (error) {
            console.error("Analysis error:", error);
            return apiError(
                error instanceof Error ? error.message : "Analysis failed",
                500,
                "analysis_error"
            );
        }
    });
}

/**
 * GET /api/analyze/health
 * Check AI service health
 */
export async function GET(request: NextRequest) {
    return withSecurity(request, async () => {
        try {
            const health = await checkAIServiceHealth();

            return apiSuccess({
                status: health.available ? "healthy" : "unavailable",
                version: health.version,
                error: health.error,
                timestamp: new Date().toISOString(),
            });
        } catch (error) {
            return apiError(
                error instanceof Error ? error.message : "Health check failed",
                500
            );
        }
    });
}
