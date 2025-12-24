/**
 * CrowdSense Camera Abstraction Layer
 * Provides a unified interface for different camera sources
 */

import { CameraStatus } from "../types";

// Camera provider interface
export interface CameraProvider {
    initialize(): Promise<void>;
    captureSnapshot(): Promise<string>; // Returns base64 encoded image
    getStatus(): CameraStatus;
    dispose(): void;
}

// Camera provider factory
export type CameraProviderType = "webcam" | "ip-camera" | "rtsp";

export interface CameraConfig {
    type: CameraProviderType;
    deviceId?: string; // For webcam
    streamUrl?: string; // For IP cameras
    username?: string;
    password?: string;
    resolution?: {
        width: number;
        height: number;
    };
}

/**
 * Webcam Provider - Uses browser MediaDevices API
 * For local development and demo purposes
 */
export class WebcamProvider implements CameraProvider {
    private videoElement: HTMLVideoElement | null = null;
    private stream: MediaStream | null = null;
    private status: CameraStatus = {
        isConnected: false,
        isCapturing: false,
    };
    private config: CameraConfig;

    constructor(config: CameraConfig) {
        this.config = config;
    }

    async initialize(): Promise<void> {
        try {
            const constraints: MediaStreamConstraints = {
                video: {
                    deviceId: this.config.deviceId
                        ? { exact: this.config.deviceId }
                        : undefined,
                    width: this.config.resolution?.width || 1280,
                    height: this.config.resolution?.height || 720,
                    facingMode: "environment",
                },
                audio: false,
            };

            this.stream = await navigator.mediaDevices.getUserMedia(constraints);

            // Get device info
            const videoTrack = this.stream.getVideoTracks()[0];
            const settings = videoTrack.getSettings();

            this.status = {
                isConnected: true,
                isCapturing: false,
                deviceId: settings.deviceId,
                deviceLabel: videoTrack.label,
            };
        } catch (error) {
            this.status = {
                isConnected: false,
                isCapturing: false,
                errorMessage:
                    error instanceof Error ? error.message : "Failed to access camera",
            };
            throw error;
        }
    }

    async captureSnapshot(): Promise<string> {
        if (!this.stream) {
            throw new Error("Camera not initialized");
        }

        // Create video element if not exists
        if (!this.videoElement) {
            this.videoElement = document.createElement("video");
            this.videoElement.srcObject = this.stream;
            this.videoElement.autoplay = true;
            this.videoElement.playsInline = true;
            await new Promise<void>((resolve) => {
                this.videoElement!.onloadedmetadata = () => {
                    this.videoElement!.play();
                    resolve();
                };
            });
            // Wait for video to be ready
            await new Promise((resolve) => setTimeout(resolve, 500));
        }

        // Create canvas and capture frame
        const canvas = document.createElement("canvas");
        canvas.width = this.videoElement.videoWidth;
        canvas.height = this.videoElement.videoHeight;

        const ctx = canvas.getContext("2d");
        if (!ctx) {
            throw new Error("Failed to get canvas context");
        }

        ctx.drawImage(this.videoElement, 0, 0);

        this.status.isCapturing = true;
        this.status.lastCaptureTime = new Date();

        // Return base64 encoded JPEG
        const base64 = canvas.toDataURL("image/jpeg", 0.85);
        this.status.isCapturing = false;

        return base64;
    }

    getStatus(): CameraStatus {
        return { ...this.status };
    }

    dispose(): void {
        if (this.stream) {
            this.stream.getTracks().forEach((track) => track.stop());
            this.stream = null;
        }
        if (this.videoElement) {
            this.videoElement.srcObject = null;
            this.videoElement = null;
        }
        this.status = {
            isConnected: false,
            isCapturing: false,
        };
    }
}

/**
 * IP Camera Provider - For CCTV/Network cameras
 * Placeholder for production use
 */
export class IPCameraProvider implements CameraProvider {
    private config: CameraConfig;
    private status: CameraStatus = {
        isConnected: false,
        isCapturing: false,
    };

    constructor(config: CameraConfig) {
        this.config = config;
    }

    async initialize(): Promise<void> {
        // In production, this would establish connection to IP camera
        // For now, throw not implemented
        if (!this.config.streamUrl) {
            throw new Error("Stream URL is required for IP camera");
        }

        // TODO: Implement RTSP/HTTP stream connection
        // This would typically use a backend service to handle RTSP streams
        this.status = {
            isConnected: false,
            isCapturing: false,
            errorMessage: "IP camera support not yet implemented",
        };
        throw new Error("IP camera support not yet implemented");
    }

    async captureSnapshot(): Promise<string> {
        throw new Error("IP camera support not yet implemented");
    }

    getStatus(): CameraStatus {
        return { ...this.status };
    }

    dispose(): void {
        this.status = {
            isConnected: false,
            isCapturing: false,
        };
    }
}

/**
 * Camera Factory - Creates appropriate camera provider based on type
 */
export function createCameraProvider(config: CameraConfig): CameraProvider {
    switch (config.type) {
        case "webcam":
            return new WebcamProvider(config);
        case "ip-camera":
        case "rtsp":
            return new IPCameraProvider(config);
        default:
            throw new Error(`Unknown camera type: ${config.type}`);
    }
}

/**
 * Get available camera devices
 */
export async function getAvailableCameras(): Promise<MediaDeviceInfo[]> {
    try {
        // Request permission first
        await navigator.mediaDevices.getUserMedia({ video: true });
        const devices = await navigator.mediaDevices.enumerateDevices();
        return devices.filter((device) => device.kind === "videoinput");
    } catch {
        console.error("Failed to enumerate camera devices");
        return [];
    }
}
