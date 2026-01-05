/**
 * AI Service Client
 * Communicates with the local Python AI microservice (OpenCV + MediaPipe)
 * Falls back to mock data if service is unavailable
 */

import { AnalysisResult, DensityLevel } from "../types";

// Configuration
const AI_SERVICE_URL = process.env.AI_SERVICE_URL || "http://localhost:8000";
const TIMEOUT_MS = 30000; // 30 second timeout

/**
 * AI Analysis Request
 */
interface AnalysisRequest {
    imageBase64: string;
    locationId: string;
    thresholds?: {
        low: number;
        medium: number;
    };
}

/**
 * Response from the Python AI service
 */
interface AIServiceResponse {
    people_count: number;
    density_level: string;
    confidence: number;
    processing_time_ms: number;
    bounding_boxes: Array<{
        x: number;
        y: number;
        width: number;
        height: number;
        confidence: number;
    }>;
    image_width: number;
    image_height: number;
    model_version: string;
    sanitized_image?: string;
}

/**
 * Generate mock analysis result when service is unavailable
 */
function generateMockResult(imageBase64: string): AnalysisResult {
    // Simple mock - detect 1 person (the user)
    const mockCount = 1;
    const densityLevel: DensityLevel = "low";

    return {
        peopleCount: mockCount,
        densityLevel,
        confidence: 0.75,
        timestamp: new Date().toISOString(),
        processingTimeMs: 100,
        boundingBoxes: [],
        metadata: {
            imageWidth: 640,
            imageHeight: 480,
            aiProvider: "local-opencv",
            modelVersion: "mock-fallback",
        },
        sanitizedImageUrl: imageBase64, // Return original as fallback
    };
}

/**
 * Analyze an image using the local AI service with timeout and fallback
 */
export async function analyzeImage(
    request: AnalysisRequest
): Promise<AnalysisResult> {
    const startTime = performance.now();

    // Create abort controller for timeout
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), TIMEOUT_MS);

    try {
        const response = await fetch(`${AI_SERVICE_URL}/analyze`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                image: request.imageBase64,
                location_id: request.locationId,
                thresholds: request.thresholds || { low: 15, medium: 35 },
                return_sanitized: true,
            }),
            signal: controller.signal,
        });

        clearTimeout(timeoutId);

        if (!response.ok) {
            const error = await response.text();
            throw new Error(`AI service error: ${response.status} - ${error}`);
        }

        const data: AIServiceResponse = await response.json();
        const processingTime = performance.now() - startTime;

        return {
            peopleCount: data.people_count,
            densityLevel: data.density_level as DensityLevel,
            confidence: data.confidence,
            timestamp: new Date().toISOString(),
            processingTimeMs: Math.round(processingTime),
            boundingBoxes: data.bounding_boxes,
            metadata: {
                imageWidth: data.image_width,
                imageHeight: data.image_height,
                aiProvider: "local-opencv",
                modelVersion: data.model_version,
            },
            sanitizedImageUrl: data.sanitized_image,
        };
    } catch (error) {
        clearTimeout(timeoutId);

        // Log the error
        if (error instanceof Error && error.name === "AbortError") {
            console.warn("AI service timed out, using mock fallback");
        } else {
            console.error("AI analysis failed:", error);
        }

        // Return mock result instead of throwing
        console.log("Using mock fallback for analysis");
        return generateMockResult(request.imageBase64);
    }
}

/**
 * Check if the AI service is available
 */
export async function checkAIServiceHealth(): Promise<{
    available: boolean;
    version?: string;
    error?: string;
}> {
    try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 5000);

        const response = await fetch(`${AI_SERVICE_URL}/health`, {
            method: "GET",
            headers: {
                "Content-Type": "application/json",
            },
            signal: controller.signal,
        });

        clearTimeout(timeoutId);

        if (response.ok) {
            const data = await response.json();
            return {
                available: true,
                version: data.version,
            };
        }

        return {
            available: false,
            error: `Service returned ${response.status}`,
        };
    } catch (error) {
        return {
            available: false,
            error: error instanceof Error ? error.message : "Connection failed",
        };
    }
}

/**
 * Get the current AI provider info
 */
export function getAIProviderInfo(): {
    provider: string;
    serviceUrl: string;
} {
    return {
        provider: "local-opencv",
        serviceUrl: AI_SERVICE_URL,
    };
}
