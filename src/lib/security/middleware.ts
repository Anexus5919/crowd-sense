/**
 * Security Middleware
 * Rate limiting, token validation, CORS, and request sanitization
 */

import { NextRequest, NextResponse } from "next/server";

// Configuration
const RATE_LIMIT_MAX = parseInt(process.env.RATE_LIMIT_MAX || "100", 10);
const RATE_LIMIT_WINDOW_MS = parseInt(
    process.env.RATE_LIMIT_WINDOW_MS || "60000",
    10
);
const CORS_ALLOWED_ORIGINS = (
    process.env.CORS_ALLOWED_ORIGINS || "http://localhost:3000"
).split(",");
const API_SECRET_KEY = process.env.API_SECRET_KEY;
const ALLOWED_ACCESS_MODE = process.env.ALLOWED_ACCESS_MODE || "local";

// In-memory rate limit store (use Redis in production)
const rateLimitStore = new Map<
    string,
    { count: number; resetTime: number }
>();

/**
 * Rate limiter result
 */
interface RateLimitResult {
    allowed: boolean;
    remaining: number;
    resetTime: number;
}

/**
 * Check rate limit for a client IP
 */
export function checkRateLimit(clientIp: string): RateLimitResult {
    const now = Date.now();
    const key = clientIp;

    let record = rateLimitStore.get(key);

    // Reset if window has passed
    if (!record || now > record.resetTime) {
        record = {
            count: 0,
            resetTime: now + RATE_LIMIT_WINDOW_MS,
        };
    }

    record.count++;
    rateLimitStore.set(key, record);

    return {
        allowed: record.count <= RATE_LIMIT_MAX,
        remaining: Math.max(0, RATE_LIMIT_MAX - record.count),
        resetTime: record.resetTime,
    };
}

/**
 * Get client IP from request
 */
export function getClientIp(request: NextRequest): string {
    // Check forwarded headers (for proxies/load balancers)
    const forwarded = request.headers.get("x-forwarded-for");
    if (forwarded) {
        return forwarded.split(",")[0].trim();
    }

    const realIp = request.headers.get("x-real-ip");
    if (realIp) {
        return realIp;
    }

    // Fallback
    return "unknown";
}

/**
 * Validate API token
 */
export function validateApiToken(request: NextRequest): boolean {
    // If no API secret is configured, allow all requests (development mode)
    if (!API_SECRET_KEY) {
        return true;
    }

    const authHeader = request.headers.get("authorization");
    if (!authHeader) {
        return false;
    }

    const [type, token] = authHeader.split(" ");
    if (type !== "Bearer" || token !== API_SECRET_KEY) {
        return false;
    }

    return true;
}

/**
 * Check access mode
 */
export function checkAccessMode(request: NextRequest): boolean {
    const clientIp = getClientIp(request);

    switch (ALLOWED_ACCESS_MODE) {
        case "local":
            // Only allow localhost
            return (
                clientIp === "127.0.0.1" ||
                clientIp === "::1" ||
                clientIp === "localhost" ||
                clientIp === "unknown"
            );
        case "network":
            // Allow local network (simplified check)
            return (
                clientIp.startsWith("192.168.") ||
                clientIp.startsWith("10.") ||
                clientIp.startsWith("172.") ||
                clientIp === "127.0.0.1" ||
                clientIp === "::1" ||
                clientIp === "unknown"
            );
        case "admin":
            // Require valid API token
            return validateApiToken(request);
        case "public":
            // Allow all
            return true;
        default:
            return true;
    }
}

/**
 * Get CORS headers
 */
export function getCorsHeaders(request: NextRequest): HeadersInit {
    const origin = request.headers.get("origin") || "";

    const headers: HeadersInit = {
        "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
        "Access-Control-Allow-Headers":
            "Content-Type, Authorization, X-Requested-With",
        "Access-Control-Max-Age": "86400",
    };

    // Check if origin is allowed
    if (CORS_ALLOWED_ORIGINS.includes(origin) || CORS_ALLOWED_ORIGINS.includes("*")) {
        headers["Access-Control-Allow-Origin"] = origin || "*";
        headers["Access-Control-Allow-Credentials"] = "true";
    }

    return headers;
}

/**
 * Security headers for all responses
 */
export function getSecurityHeaders(): HeadersInit {
    return {
        "X-Content-Type-Options": "nosniff",
        "X-Frame-Options": "DENY",
        "X-XSS-Protection": "1; mode=block",
        "Referrer-Policy": "strict-origin-when-cross-origin",
        "Content-Security-Policy":
            "default-src 'self'; img-src 'self' data: blob:; script-src 'self' 'unsafe-eval' 'unsafe-inline'; style-src 'self' 'unsafe-inline';",
    };
}

/**
 * Create API error response
 */
export function apiError(
    message: string,
    status: number = 400,
    code?: string
): NextResponse {
    return NextResponse.json(
        {
            error: {
                code: code || `error_${status}`,
                message,
            },
        },
        { status }
    );
}

/**
 * Create API success response
 */
export function apiSuccess<T>(data: T, status: number = 200): NextResponse {
    return NextResponse.json(data, { status });
}

/**
 * Middleware to apply all security checks
 */
export async function withSecurity(
    request: NextRequest,
    handler: (request: NextRequest) => Promise<NextResponse>
): Promise<NextResponse> {
    // Handle CORS preflight
    if (request.method === "OPTIONS") {
        return new NextResponse(null, {
            status: 204,
            headers: getCorsHeaders(request),
        });
    }

    // Check access mode
    if (!checkAccessMode(request)) {
        return apiError("Access denied", 403, "access_denied");
    }

    // Check rate limit
    const clientIp = getClientIp(request);
    const rateLimit = checkRateLimit(clientIp);

    if (!rateLimit.allowed) {
        return apiError("Rate limit exceeded", 429, "rate_limit_exceeded");
    }

    try {
        // Execute handler
        const response = await handler(request);

        // Add security headers
        const headers = new Headers(response.headers);
        Object.entries(getCorsHeaders(request)).forEach(([key, value]) => {
            headers.set(key, value);
        });
        Object.entries(getSecurityHeaders()).forEach(([key, value]) => {
            headers.set(key, value);
        });

        // Add rate limit headers
        headers.set("X-RateLimit-Limit", String(RATE_LIMIT_MAX));
        headers.set("X-RateLimit-Remaining", String(rateLimit.remaining));
        headers.set("X-RateLimit-Reset", String(rateLimit.resetTime));

        return new NextResponse(response.body, {
            status: response.status,
            statusText: response.statusText,
            headers,
        });
    } catch (error) {
        console.error("API handler error:", error);
        return apiError(
            error instanceof Error ? error.message : "Internal server error",
            500,
            "internal_error"
        );
    }
}

/**
 * Sanitize input string to prevent XSS
 */
export function sanitizeString(input: string): string {
    return input
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#x27;")
        .replace(/\//g, "&#x2F;");
}

/**
 * Validate base64 image
 */
export function validateBase64Image(base64: string): boolean {
    // Check if it's a valid data URL or raw base64
    const dataUrlPattern = /^data:image\/(jpeg|jpg|png|webp);base64,/;
    const rawBase64Pattern = /^[A-Za-z0-9+/]+=*$/;

    if (dataUrlPattern.test(base64)) {
        const base64Data = base64.replace(dataUrlPattern, "");
        return rawBase64Pattern.test(base64Data) && base64Data.length > 0;
    }

    return rawBase64Pattern.test(base64) && base64.length > 0;
}

/**
 * Limit image size
 */
export function checkImageSize(
    base64: string,
    maxSizeMB: number = 5
): boolean {
    // Base64 is ~33% larger than binary
    const sizeInBytes = (base64.length * 3) / 4;
    const maxSizeBytes = maxSizeMB * 1024 * 1024;
    return sizeInBytes <= maxSizeBytes;
}
