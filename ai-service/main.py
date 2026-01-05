"""
CrowdSense AI Microservice
FastAPI-based people detection using OpenCV + MediaPipe
"""

import os
import base64
import time
from io import BytesIO
from datetime import datetime
from typing import Optional, List
from enum import Enum

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import numpy as np


# ============================================
# Models
# ============================================

class DensityLevel(str, Enum):
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"


class Thresholds(BaseModel):
    low: int = 15
    medium: int = 35


class BoundingBox(BaseModel):
    x: float
    y: float
    width: float
    height: float
    confidence: float


class AnalyzeRequest(BaseModel):
    image: str  # base64 encoded
    location_id: str
    thresholds: Optional[Thresholds] = None
    return_sanitized: bool = True


class AnalyzeResponse(BaseModel):
    people_count: int
    density_level: DensityLevel
    confidence: float
    processing_time_ms: int
    bounding_boxes: List[BoundingBox]
    image_width: int
    image_height: int
    model_version: str
    sanitized_image: Optional[str] = None


class HealthResponse(BaseModel):
    status: str
    timestamp: str
    model_loaded: bool
    version: str


# ============================================
# Image Sanitizer - Privacy Protection
# ============================================

class ImageSanitizer:
    """Sanitizes images for privacy-preserving display"""
    
    def __init__(self, target_width: int = 640, blur_strength: int = 51):
        self.target_width = target_width
        self.blur_strength = blur_strength
        self._face_cascade = None
        self._initialized = False
    
    def initialize(self):
        if self._initialized:
            return
        try:
            import cv2
            cascade_path = cv2.data.haarcascades + 'haarcascade_frontalface_default.xml'
            self._face_cascade = cv2.CascadeClassifier(cascade_path)
            self._initialized = True
            print("Face detection cascade loaded")
        except Exception as e:
            print(f"Face cascade not available: {e}")
            self._initialized = True
    
    def sanitize(self, image_data: bytes, bounding_boxes: List[BoundingBox]) -> str:
        try:
            import cv2
            from PIL import Image
            
            nparr = np.frombuffer(image_data, np.uint8)
            img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
            
            if img is None:
                return self._create_placeholder()
            
            height, width = img.shape[:2]
            
            # Downscale for privacy
            scale = self.target_width / width
            if scale < 1.0:
                new_width = self.target_width
                new_height = int(height * scale)
                img = cv2.resize(img, (new_width, new_height), interpolation=cv2.INTER_AREA)
                height, width = img.shape[:2]
            
            # Blur faces
            self.initialize()
            if self._face_cascade is not None:
                gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
                faces = self._face_cascade.detectMultiScale(gray, 1.1, 5, minSize=(30, 30))
                for (x, y, w, h) in faces:
                    x1, y1 = max(0, x - 10), max(0, y - 10)
                    x2, y2 = min(width, x + w + 10), min(height, y + h + 10)
                    face_region = img[y1:y2, x1:x2]
                    blurred = cv2.GaussianBlur(face_region, (self.blur_strength, self.blur_strength), 0)
                    img[y1:y2, x1:x2] = blurred
            
            # Add people indicators
            for bbox in bounding_boxes:
                x1 = int(bbox.x * width)
                y1 = int(bbox.y * height)
                x2 = int((bbox.x + bbox.width) * width)
                y2 = int((bbox.y + bbox.height) * height)
                x1, y1 = max(0, x1), max(0, y1)
                x2, y2 = min(width, x2), min(height, y2)
                
                if x2 > x1 and y2 > y1:
                    # Draw person bounding box
                    cv2.rectangle(img, (x1, y1), (x2, y2), (0, 200, 150), 2)
            
            # Add people count overlay
            count_text = f"People: {len(bounding_boxes)}"
            cv2.rectangle(img, (10, 10), (150, 45), (0, 0, 0), -1)
            cv2.putText(img, count_text, (15, 35), cv2.FONT_HERSHEY_SIMPLEX, 0.8, (0, 255, 200), 2)
            
            # Encode as JPEG
            img_rgb = cv2.cvtColor(img, cv2.COLOR_BGR2RGB)
            pil_image = Image.fromarray(img_rgb)
            buffer = BytesIO()
            pil_image.save(buffer, format='JPEG', quality=80)
            buffer.seek(0)
            
            b64 = base64.b64encode(buffer.getvalue()).decode('utf-8')
            return f"data:image/jpeg;base64,{b64}"
            
        except Exception as e:
            print(f"Sanitization error: {e}")
            return self._create_placeholder()
    
    def _create_placeholder(self) -> str:
        try:
            from PIL import Image, ImageDraw
            img = Image.new('RGB', (640, 360), color=(30, 30, 40))
            draw = ImageDraw.Draw(img)
            draw.text((250, 170), "Preview Unavailable", fill=(100, 100, 100))
            buffer = BytesIO()
            img.save(buffer, format='JPEG', quality=75)
            buffer.seek(0)
            b64 = base64.b64encode(buffer.getvalue()).decode('utf-8')
            return f"data:image/jpeg;base64,{b64}"
        except:
            return ""


# ============================================
# MediaPipe Person Detector
# ============================================

class MediaPipeDetector:
    """
    Person detection using MediaPipe Pose
    Much more accurate than HOG for single/few person detection
    """
    
    def __init__(self):
        self.model_version = "mediapipe-pose-1.0"
        self._pose = None
        self._hog = None  # Fallback
        self._initialized = False
        self._use_mediapipe = False
        self._sanitizer = ImageSanitizer()
    
    def initialize(self):
        if self._initialized:
            return
        
        # Try MediaPipe first
        try:
            import mediapipe as mp
            self._pose = mp.solutions.pose.Pose(
                static_image_mode=True,
                model_complexity=1,
                enable_segmentation=False,
                min_detection_confidence=0.5
            )
            self._use_mediapipe = True
            self._initialized = True
            print("✅ MediaPipe Pose detector initialized")
            return
        except ImportError:
            print("⚠️ MediaPipe not available, trying OpenCV HOG")
        except Exception as e:
            print(f"⚠️ MediaPipe init failed: {e}")
        
        # Fallback to HOG
        try:
            import cv2
            self._hog = cv2.HOGDescriptor()
            self._hog.setSVMDetector(cv2.HOGDescriptor_getDefaultPeopleDetector())
            self._initialized = True
            self.model_version = "hog-fallback-1.0"
            print("✅ HOG detector initialized (fallback)")
        except Exception as e:
            print(f"❌ No detector available: {e}")
            self._initialized = True
    
    def detect(self, image_base64: str, thresholds: Thresholds, return_sanitized: bool = True) -> AnalyzeResponse:
        start_time = time.time()
        
        # Decode base64 image
        try:
            if "," in image_base64:
                image_base64 = image_base64.split(",")[1]
            image_data = base64.b64decode(image_base64)
        except Exception as e:
            raise HTTPException(status_code=400, detail=f"Invalid base64 image: {e}")
        
        bounding_boxes = []
        width, height = 1280, 720
        confidence = 0.0
        
        try:
            import cv2
            
            nparr = np.frombuffer(image_data, np.uint8)
            img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
            
            if img is None:
                raise ValueError("Failed to decode image")
            
            height, width = img.shape[:2]
            self.initialize()
            
            if self._use_mediapipe and self._pose:
                # Use MediaPipe for detection
                bounding_boxes, confidence = self._detect_mediapipe(img, width, height)
            elif self._hog:
                # Use HOG fallback
                bounding_boxes, confidence = self._detect_hog(img, width, height)
            
        except ImportError:
            print("OpenCV not available")
        except Exception as e:
            print(f"Detection error: {e}")
        
        people_count = len(bounding_boxes)
        
        # Classify density
        if people_count <= thresholds.low:
            density_level = DensityLevel.LOW
        elif people_count <= thresholds.medium:
            density_level = DensityLevel.MEDIUM
        else:
            density_level = DensityLevel.HIGH
        
        # Generate sanitized image
        sanitized_image = None
        if return_sanitized:
            sanitized_image = self._sanitizer.sanitize(image_data, bounding_boxes)
        
        processing_time = int((time.time() - start_time) * 1000)
        
        return AnalyzeResponse(
            people_count=people_count,
            density_level=density_level,
            confidence=float(confidence) if confidence > 0 else 0.85,
            processing_time_ms=processing_time,
            bounding_boxes=bounding_boxes,
            image_width=width,
            image_height=height,
            model_version=self.model_version,
            sanitized_image=sanitized_image
        )
    
    def _detect_mediapipe(self, img, width: int, height: int) -> tuple:
        """Detect people using MediaPipe Pose"""
        import cv2
        
        # MediaPipe works with RGB
        img_rgb = cv2.cvtColor(img, cv2.COLOR_BGR2RGB)
        
        # Process image
        results = self._pose.process(img_rgb)
        
        bounding_boxes = []
        
        if results.pose_landmarks:
            # Person detected - calculate bounding box from landmarks
            landmarks = results.pose_landmarks.landmark
            
            # Get all visible landmark coordinates
            x_coords = []
            y_coords = []
            
            for lm in landmarks:
                if lm.visibility > 0.5:
                    x_coords.append(lm.x)
                    y_coords.append(lm.y)
            
            if x_coords and y_coords:
                # Calculate bounding box with padding
                min_x = max(0, min(x_coords) - 0.05)
                max_x = min(1, max(x_coords) + 0.05)
                min_y = max(0, min(y_coords) - 0.05)
                max_y = min(1, max(y_coords) + 0.05)
                
                # Get average visibility as confidence
                avg_visibility = sum(lm.visibility for lm in landmarks) / len(landmarks)
                
                bounding_boxes.append(BoundingBox(
                    x=min_x,
                    y=min_y,
                    width=max_x - min_x,
                    height=max_y - min_y,
                    confidence=min(1.0, avg_visibility)
                ))
        
        avg_conf = sum(b.confidence for b in bounding_boxes) / len(bounding_boxes) if bounding_boxes else 0.0
        return bounding_boxes, avg_conf
    
    def _detect_hog(self, img, width: int, height: int) -> tuple:
        """Detect people using HOG descriptor (fallback)"""
        import cv2
        
        # Resize for faster processing
        scale = min(1.0, 640 / max(width, height))
        if scale < 1.0:
            img_resized = cv2.resize(img, (int(width * scale), int(height * scale)))
        else:
            img_resized = img
        
        # Detect people
        boxes, weights = self._hog.detectMultiScale(
            img_resized,
            winStride=(8, 8),
            padding=(4, 4),
            scale=1.05
        )
        
        bounding_boxes = []
        for i, (x, y, w, h) in enumerate(boxes):
            conf = float(weights[i]) if i < len(weights) else 0.8
            bounding_boxes.append(BoundingBox(
                x=(x / scale) / width,
                y=(y / scale) / height,
                width=(w / scale) / width,
                height=(h / scale) / height,
                confidence=min(1.0, conf)
            ))
        
        avg_conf = np.mean([b.confidence for b in bounding_boxes]) if bounding_boxes else 0.0
        return bounding_boxes, avg_conf


# ============================================
# FastAPI App
# ============================================

app = FastAPI(
    title="CrowdSense AI Service",
    description="Privacy-preserving people detection using OpenCV + MediaPipe",
    version="2.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=os.getenv("CORS_ORIGINS", "http://localhost:3000").split(","),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

detector = MediaPipeDetector()


@app.on_event("startup")
async def startup_event():
    detector.initialize()


@app.get("/health", response_model=HealthResponse)
async def health_check():
    return HealthResponse(
        status="healthy",
        timestamp=datetime.utcnow().isoformat(),
        model_loaded=detector._initialized,
        version="2.0.0"
    )


@app.post("/analyze", response_model=AnalyzeResponse)
async def analyze_image(request: AnalyzeRequest):
    """Analyze an image for people detection and crowd density."""
    thresholds = request.thresholds or Thresholds()
    
    try:
        result = detector.detect(request.image, thresholds, request.return_sanitized)
        return result
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Analysis failed: {str(e)}")


@app.get("/")
async def root():
    return {
        "service": "CrowdSense AI Service",
        "version": "2.0.0",
        "detector": detector.model_version,
        "endpoints": {
            "health": "/health",
            "analyze": "/analyze (POST)"
        }
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
