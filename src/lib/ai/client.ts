/**
 * AI Service Client
 * Communicates with the Python AI microservice or Google Vision API
 */

import { AnalysisResult, AnalysisMetadata, DensityLevel } from "../types";
import { getDensityLevel } from "../utils";

// AI Provider types
export type AIProvider = "google-vision" | "local-opencv" | "mock";

// Configuration
const AI_SERVICE_URL = process.env.AI_SERVICE_URL || "http://localhost:8000";
const AI_PROVIDER = (process.env.AI_PROVIDER || "mock") as AIProvider;
const CONFIDENCE_THRESHOLD = parseFloat(
    process.env.AI_CONFIDENCE_THRESHOLD || "0.7"
);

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
 * Analyze an image using the configured AI provider
 */
export async function analyzeImage(
    request: AnalysisRequest
): Promise<AnalysisResult> {
    const startTime = performance.now();

    try {
        let result: AnalysisResult;

        switch (AI_PROVIDER) {
            case "google-vision":
                result = await analyzeWithGoogleVision(request, startTime);
                break;
            case "local-opencv":
                result = await analyzeWithLocalService(request, startTime);
                break;
            case "mock":
            default:
                result = await analyzeWithMock(request, startTime);
                break;
        }

        // Apply confidence threshold
        if (result.confidence < CONFIDENCE_THRESHOLD) {
            console.warn(
                `Low confidence detection: ${result.confidence}. Using conservative estimate.`
            );
        }

        return result;
    } catch (error) {
        console.error("AI analysis failed:", error);
        throw error;
    }
}

/**
 * Analyze using Google Cloud Vision API
 */
async function analyzeWithGoogleVision(
    request: AnalysisRequest,
    startTime: number
): Promise<AnalysisResult> {
    const apiKey = process.env.GOOGLE_VISION_API_KEY;
    if (!apiKey) {
        throw new Error("GOOGLE_VISION_API_KEY not configured");
    }

    // Extract base64 data (remove data URL prefix if present)
    const base64Data = request.imageBase64.replace(
        /^data:image\/[a-z]+;base64,/,
        ""
    );

    const requestBody = {
        requests: [
            {
                image: {
                    content: base64Data,
                },
                features: [
                    {
                        type: "OBJECT_LOCALIZATION",
                        maxResults: 100,
                    },
                    {
                        type: "FACE_DETECTION",
                        maxResults: 100,
                    },
                ],
            },
        ],
    };

    const response = await fetch(
        `https://vision.googleapis.com/v1/images:annotate?key=${apiKey}`,
        {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify(requestBody),
        }
    );

    if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Google Vision API error: ${response.status} - ${errorText}`);
    }

    const data = await response.json();
    const processingTimeMs = Math.round(performance.now() - startTime);

    // Count people from object detection
    const objects = data.responses?.[0]?.localizedObjectAnnotations || [];
    const personObjects = objects.filter(
        (obj: { name: string; score: number }) =>
            obj.name.toLowerCase() === "person" && obj.score >= CONFIDENCE_THRESHOLD
    );

    // Also count faces as additional signal
    const faces = data.responses?.[0]?.faceAnnotations || [];
    const confidentFaces = faces.filter(
        (face: { detectionConfidence: number }) =>
            face.detectionConfidence >= CONFIDENCE_THRESHOLD
    );

    // Use max of person objects or faces as count
    const peopleCount = Math.max(personObjects.length, confidentFaces.length);

    // Calculate average confidence
    const confidences = [
        ...personObjects.map((p: { score: number }) => p.score),
        ...confidentFaces.map((f: { detectionConfidence: number }) => f.detectionConfidence),
    ];
    const avgConfidence =
        confidences.length > 0
            ? confidences.reduce((a: number, b: number) => a + b, 0) / confidences.length
            : 0.5;

    const thresholds = request.thresholds || { low: 15, medium: 35 };
    const densityLevel = getDensityLevel(peopleCount, thresholds);

    return {
        peopleCount,
        densityLevel,
        confidence: avgConfidence,
        processingTimeMs,
        timestamp: new Date().toISOString(),
        boundingBoxes: personObjects.map(
            (obj: { boundingPoly: { normalizedVertices: Array<{ x: number; y: number }> }; score: number }) => {
                const vertices = obj.boundingPoly.normalizedVertices;
                return {
                    x: vertices[0]?.x || 0,
                    y: vertices[0]?.y || 0,
                    width: (vertices[2]?.x || 0) - (vertices[0]?.x || 0),
                    height: (vertices[2]?.y || 0) - (vertices[0]?.y || 0),
                    confidence: obj.score,
                };
            }
        ),
        metadata: {
            aiProvider: "google-vision",
            imageWidth: 0, // Not available from API response
            imageHeight: 0,
            modelVersion: "v1",
        },
    };
}

/**
 * Analyze using local Python AI service
 */
async function analyzeWithLocalService(
    request: AnalysisRequest,
    startTime: number
): Promise<AnalysisResult> {
    const response = await fetch(`${AI_SERVICE_URL}/analyze`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify({
            image: request.imageBase64,
            location_id: request.locationId,
            thresholds: request.thresholds,
        }),
    });

    if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Local AI service error: ${response.status} - ${errorText}`);
    }

    const data = await response.json();
    const processingTimeMs = Math.round(performance.now() - startTime);

    return {
        peopleCount: data.people_count,
        densityLevel: data.density_level as DensityLevel,
        confidence: data.confidence,
        processingTimeMs,
        timestamp: new Date().toISOString(),
        boundingBoxes: data.bounding_boxes,
        metadata: {
            aiProvider: "local-opencv",
            imageWidth: data.image_width,
            imageHeight: data.image_height,
            modelVersion: data.model_version,
        },
    };
}

/**
 * Mock analysis for development without AI service
 */
async function analyzeWithMock(
    request: AnalysisRequest,
    startTime: number
): Promise<AnalysisResult> {
    // Simulate processing delay
    await new Promise((resolve) => setTimeout(resolve, 200 + Math.random() * 300));

    const processingTimeMs = Math.round(performance.now() - startTime);

    // Generate realistic mock data based on time of day
    const hour = new Date().getHours();
    let baseCount = 10;

    // Simulate realistic patterns
    if (hour >= 11 && hour <= 14) baseCount = 35; // Lunch rush
    else if (hour >= 17 && hour <= 20) baseCount = 28; // Dinner
    else if (hour >= 8 && hour <= 10) baseCount = 18; // Morning
    else if (hour >= 0 && hour <= 6) baseCount = 2; // Night

    // Add some randomness
    const peopleCount = Math.max(0, baseCount + Math.floor(Math.random() * 15 - 7));

    const thresholds = request.thresholds || { low: 15, medium: 35 };
    const densityLevel = getDensityLevel(peopleCount, thresholds);

    // In mock mode, return the original image as "sanitized"
    // Real sanitization (face blur, etc.) happens in Python AI service
    const sanitizedImageUrl = request.imageBase64;

    return {
        peopleCount,
        densityLevel,
        confidence: 0.85 + Math.random() * 0.1,
        processingTimeMs,
        timestamp: new Date().toISOString(),
        boundingBoxes: [],
        sanitizedImageUrl,
        metadata: {
            aiProvider: "local-opencv",
            imageWidth: 1280,
            imageHeight: 720,
            modelVersion: "mock-1.0",
        },
    };
}

/**
 * Check AI service health
 */
export async function checkAIServiceHealth(): Promise<{
    healthy: boolean;
    provider: AIProvider;
    message: string;
}> {
    if (AI_PROVIDER === "mock") {
        return {
            healthy: true,
            provider: "mock",
            message: "Using mock AI provider",
        };
    }

    if (AI_PROVIDER === "google-vision") {
        const apiKey = process.env.GOOGLE_VISION_API_KEY;
        return {
            healthy: !!apiKey,
            provider: "google-vision",
            message: apiKey
                ? "Google Vision API configured"
                : "GOOGLE_VISION_API_KEY not set",
        };
    }

    try {
        const response = await fetch(`${AI_SERVICE_URL}/health`, {
            method: "GET",
            signal: AbortSignal.timeout(5000),
        });

        return {
            healthy: response.ok,
            provider: AI_PROVIDER,
            message: response.ok ? "AI service is healthy" : "AI service unhealthy",
        };
    } catch (error) {
        return {
            healthy: false,
            provider: AI_PROVIDER,
            message: `AI service unreachable: ${error}`,
        };
    }
}
