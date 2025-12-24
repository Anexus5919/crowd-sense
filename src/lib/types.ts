/**
 * CrowdSense AI Types
 * Type definitions for AI analysis results and crowd data
 */

// Crowd density levels
export type DensityLevel = "low" | "medium" | "high";

// Analysis result from AI service
export interface AnalysisResult {
    peopleCount: number;
    densityLevel: DensityLevel;
    confidence: number;
    processingTimeMs: number;
    timestamp: string;
    boundingBoxes?: BoundingBox[];
    metadata: AnalysisMetadata;
    sanitizedImageUrl?: string; // Privacy-sanitized image for display (faces blurred)
}

// Bounding box for detected people (optional, not stored)
export interface BoundingBox {
    x: number;
    y: number;
    width: number;
    height: number;
    confidence: number;
}

// Additional analysis metadata
export interface AnalysisMetadata {
    aiProvider: "google-vision" | "local-opencv" | "mediapipe";
    imageWidth: number;
    imageHeight: number;
    modelVersion?: string;
}

// Crowd data point stored in database
export interface CrowdDataPoint {
    id: string;
    locationId: string;
    timestamp: Date;
    peopleCount: number;
    densityLevel: DensityLevel;
    confidence: number;
    processingTimeMs: number;
    aiProvider: string;
}

// Location configuration
export interface Location {
    id: string;
    name: string;
    description: string;
    cameraSourceId: string;
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
    thresholds: DensityThresholds;
}

// Thresholds for density classification
export interface DensityThresholds {
    low: number; // count <= low is "low"
    medium: number; // count <= medium is "medium", else "high"
}

// Daily insight generated from historical data
export interface DailyInsight {
    id: string;
    locationId: string;
    date: string; // YYYY-MM-DD format
    peakHours: TimeRange[];
    lowTrafficWindows: TimeRange[];
    averagePeopleCount: number;
    averageDensity: DensityLevel;
    suggestions: string[];
    generatedAt: Date;
}

// Time range for peak/low traffic windows
export interface TimeRange {
    start: string; // HH:mm format
    end: string; // HH:mm format
    averageCount: number;
}

// Hourly statistics for charts
export interface HourlyStats {
    hour: number; // 0-23
    averageCount: number;
    maxCount: number;
    minCount: number;
    dataPoints: number;
    densityLevel: DensityLevel;
}

// Real-time status for a location
export interface LocationStatus {
    locationId: string;
    locationName: string;
    currentCount: number;
    densityLevel: DensityLevel;
    lastUpdated: Date;
    trend: "increasing" | "decreasing" | "stable";
    lastSnapshotUrl?: string;
}

// Snapshot capture request
export interface CaptureRequest {
    locationId: string;
    imageData: string; // base64 encoded
    capturedAt: string; // ISO timestamp
}

// Snapshot capture response
export interface CaptureResponse {
    success: boolean;
    analysisId?: string;
    result?: AnalysisResult;
    sanitizedImageUrl?: string; // Privacy-sanitized snapshot for display
    error?: string;
}

// API error response
export interface ApiError {
    code: string;
    message: string;
    details?: Record<string, unknown>;
}

// Pagination parameters
export interface PaginationParams {
    page: number;
    limit: number;
    sortBy?: string;
    sortOrder?: "asc" | "desc";
}

// Paginated response
export interface PaginatedResponse<T> {
    data: T[];
    pagination: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
    };
}

// Chart data format for Recharts
export interface ChartDataPoint {
    time: string;
    count: number;
    density: DensityLevel;
    label?: string;
}

// AI suggestion card data
export interface AISuggestion {
    id: string;
    type: "best-time" | "peak-warning" | "trend" | "comparison";
    title: string;
    description: string;
    timeRange?: TimeRange;
    confidence: number;
    priority: "low" | "medium" | "high";
}

// Camera status
export interface CameraStatus {
    isConnected: boolean;
    isCapturing: boolean;
    lastCaptureTime?: Date;
    errorMessage?: string;
    deviceId?: string;
    deviceLabel?: string;
}

// Configuration for capture interval
export interface CaptureConfig {
    intervalSeconds: number;
    isEnabled: boolean;
    locationId: string;
}

// WebSocket event types for real-time updates
export type WebSocketEventType =
    | "analysis_complete"
    | "location_update"
    | "error"
    | "heartbeat";

export interface WebSocketMessage {
    type: WebSocketEventType;
    payload: unknown;
    timestamp: string;
}
