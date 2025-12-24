"""
CrowdSense AI Microservice
FastAPI-based people detection and crowd analysis service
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
    return_sanitized: bool = True  # Return sanitized image for display


class AnalyzeResponse(BaseModel):
    people_count: int
    density_level: DensityLevel
    confidence: float
    processing_time_ms: int
    bounding_boxes: List[BoundingBox]
    image_width: int
    image_height: int
    model_version: str
    sanitized_image: Optional[str] = None  # Base64 sanitized image for display


class HealthResponse(BaseModel):
    status: str
    timestamp: str
    model_loaded: bool
    version: str


# ============================================
# Image Sanitizer - Privacy Protection
# ============================================

class ImageSanitizer:
    """
    Sanitizes images for privacy-preserving display:
    - Face blurring
    - Body anonymization (silhouette)
    - Resolution downscaling
    - Metadata stripping
    """
    
    def __init__(self, target_width: int = 640, blur_strength: int = 51):
        self.target_width = target_width
        self.blur_strength = blur_strength
        self._face_cascade = None
        self._initialized = False
    
    def initialize(self):
        """Load face detection model"""
        if self._initialized:
            return
        
        try:
            import cv2
            # Use Haar cascade for face detection
            cascade_path = cv2.data.haarcascades + 'haarcascade_frontalface_default.xml'
            self._face_cascade = cv2.CascadeClassifier(cascade_path)
            self._initialized = True
            print("Face detection cascade loaded successfully")
        except Exception as e:
            print(f"Face cascade not available: {e}")
            self._initialized = True
    
    def sanitize(self, image_data: bytes, bounding_boxes: List[BoundingBox]) -> str:
        """
        Sanitize an image for privacy-preserving display:
        1. Downscale resolution
        2. Blur detected faces
        3. Apply silhouette overlay on detected people
        4. Strip all metadata
        
        Returns base64 encoded sanitized image
        """
        try:
            import cv2
            from PIL import Image
            
            # Decode image
            nparr = np.frombuffer(image_data, np.uint8)
            img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
            
            if img is None:
                return self._create_placeholder()
            
            height, width = img.shape[:2]
            
            # 1. Downscale for privacy (and performance)
            scale = self.target_width / width
            if scale < 1.0:
                new_width = self.target_width
                new_height = int(height * scale)
                img = cv2.resize(img, (new_width, new_height), interpolation=cv2.INTER_AREA)
                height, width = img.shape[:2]
            
            # 2. Detect and blur faces
            self.initialize()
            if self._face_cascade is not None:
                gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
                faces = self._face_cascade.detectMultiScale(
                    gray, 
                    scaleFactor=1.1, 
                    minNeighbors=5,
                    minSize=(30, 30)
                )
                
                for (x, y, w, h) in faces:
                    # Expand face region slightly
                    x1 = max(0, x - 10)
                    y1 = max(0, y - 10)
                    x2 = min(width, x + w + 10)
                    y2 = min(height, y + h + 10)
                    
                    # Apply strong Gaussian blur to face
                    face_region = img[y1:y2, x1:x2]
                    blurred = cv2.GaussianBlur(face_region, (self.blur_strength, self.blur_strength), 0)
                    img[y1:y2, x1:x2] = blurred
            
            # 3. Apply silhouette overlay on detected people
            for bbox in bounding_boxes:
                x1 = int(bbox.x * width)
                y1 = int(bbox.y * height)
                x2 = int((bbox.x + bbox.width) * width)
                y2 = int((bbox.y + bbox.height) * height)
                
                # Clamp to image bounds
                x1, y1 = max(0, x1), max(0, y1)
                x2, y2 = min(width, x2), min(height, y2)
                
                if x2 > x1 and y2 > y1:
                    # Apply a semi-transparent overlay
                    overlay = img.copy()
                    cv2.rectangle(overlay, (x1, y1), (x2, y2), (100, 100, 100), -1)
                    cv2.addWeighted(overlay, 0.3, img, 0.7, 0, img)
                    
                    # Draw person indicator (simple silhouette icon)
                    center_x = (x1 + x2) // 2
                    head_y = y1 + (y2 - y1) // 6
                    head_radius = max(5, (x2 - x1) // 6)
                    cv2.circle(img, (center_x, head_y), head_radius, (60, 60, 60), -1)
                    
                    # Draw body outline
                    cv2.rectangle(img, (x1 + 5, y1), (x2 - 5, y2), (80, 80, 80), 2)
            
            # 4. Encode as JPEG with no metadata (PIL strips EXIF by default)
            img_rgb = cv2.cvtColor(img, cv2.COLOR_BGR2RGB)
            pil_image = Image.fromarray(img_rgb)
            
            buffer = BytesIO()
            pil_image.save(buffer, format='JPEG', quality=75, optimize=True)
            buffer.seek(0)
            
            # Return as base64 data URL
            b64 = base64.b64encode(buffer.getvalue()).decode('utf-8')
            return f"data:image/jpeg;base64,{b64}"
            
        except ImportError:
            return self._create_placeholder()
        except Exception as e:
            print(f"Sanitization error: {e}")
            return self._create_placeholder()
    
    def _create_placeholder(self) -> str:
        """Create a simple placeholder image when processing fails"""
        try:
            from PIL import Image, ImageDraw
            
            img = Image.new('RGB', (640, 360), color=(30, 30, 40))
            draw = ImageDraw.Draw(img)
            draw.text((280, 170), "Preview\nUnavailable", fill=(100, 100, 100))
            
            buffer = BytesIO()
            img.save(buffer, format='JPEG', quality=75)
            buffer.seek(0)
            
            b64 = base64.b64encode(buffer.getvalue()).decode('utf-8')
            return f"data:image/jpeg;base64,{b64}"
        except:
            return ""


# ============================================
# Detection Service
# ============================================

class PeopleDetector:
    """
    People detection using OpenCV and HOG descriptor
    For production, consider using MediaPipe or a deep learning model
    """
    
    def __init__(self):
        self.model_version = "hog-1.0"
        self._hog = None
        self._initialized = False
        self._sanitizer = ImageSanitizer()
    
    def initialize(self):
        """Lazy initialization of HOG detector"""
        if self._initialized:
            return
        
        try:
            import cv2
            self._hog = cv2.HOGDescriptor()
            self._hog.setSVMDetector(cv2.HOGDescriptor_getDefaultPeopleDetector())
            self._initialized = True
            print("HOG detector initialized successfully")
        except ImportError:
            print("OpenCV not available, using mock detector")
            self._initialized = True
    
    def detect(self, image_base64: str, thresholds: Thresholds, return_sanitized: bool = True) -> AnalyzeResponse:
        """Detect people in an image"""
        start_time = time.time()
        
        # Decode base64 image
        try:
            # Remove data URL prefix if present
            if "," in image_base64:
                image_base64 = image_base64.split(",")[1]
            
            image_data = base64.b64decode(image_base64)
        except Exception as e:
            raise HTTPException(status_code=400, detail=f"Invalid base64 image: {e}")
        
        bounding_boxes = []
        width, height = 1280, 720
        avg_confidence = 0.85
        
        # Try OpenCV detection
        try:
            import cv2
            
            # Convert to numpy array
            nparr = np.frombuffer(image_data, np.uint8)
            img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
            
            if img is None:
                raise ValueError("Failed to decode image")
            
            height, width = img.shape[:2]
            
            # Initialize if needed
            self.initialize()
            
            if self._hog is not None:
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
                
                # Convert to bounding boxes
                for i, (x, y, w, h) in enumerate(boxes):
                    conf = float(weights[i]) if i < len(weights) else 0.8
                    # Scale back to original size
                    bounding_boxes.append(BoundingBox(
                        x=(x / scale) / width,
                        y=(y / scale) / height,
                        width=(w / scale) / width,
                        height=(h / scale) / height,
                        confidence=min(1.0, conf)
                    ))
                
                avg_confidence = np.mean([b.confidence for b in bounding_boxes]) if bounding_boxes else 0.85
            else:
                # Fallback to mock
                people_count, bounding_boxes, avg_confidence = self._mock_detect()
            
        except ImportError:
            # OpenCV not available, use mock detection
            people_count, bounding_boxes, avg_confidence = self._mock_detect()
        
        people_count = len(bounding_boxes)
        
        # Classify density
        if people_count <= thresholds.low:
            density_level = DensityLevel.LOW
        elif people_count <= thresholds.medium:
            density_level = DensityLevel.MEDIUM
        else:
            density_level = DensityLevel.HIGH
        
        # Generate sanitized image if requested
        sanitized_image = None
        if return_sanitized:
            sanitized_image = self._sanitizer.sanitize(image_data, bounding_boxes)
        
        processing_time = int((time.time() - start_time) * 1000)
        
        return AnalyzeResponse(
            people_count=people_count,
            density_level=density_level,
            confidence=float(avg_confidence),
            processing_time_ms=processing_time,
            bounding_boxes=bounding_boxes,
            image_width=width,
            image_height=height,
            model_version=self.model_version,
            sanitized_image=sanitized_image
        )
    
    def _mock_detect(self):
        """Mock detection for development without OpenCV"""
        # Generate realistic mock data based on time
        hour = datetime.now().hour
        
        if 11 <= hour <= 14:
            base_count = 35  # Lunch
        elif 17 <= hour <= 20:
            base_count = 28  # Dinner
        elif 8 <= hour <= 10:
            base_count = 18  # Morning
        elif 0 <= hour <= 6:
            base_count = 2  # Night
        else:
            base_count = 15
        
        people_count = max(0, base_count + int(np.random.uniform(-7, 7)))
        confidence = 0.85 + np.random.uniform(0, 0.1)
        
        # Generate mock bounding boxes
        bounding_boxes = []
        for i in range(people_count):
            bounding_boxes.append(BoundingBox(
                x=np.random.uniform(0.1, 0.8),
                y=np.random.uniform(0.1, 0.7),
                width=np.random.uniform(0.05, 0.15),
                height=np.random.uniform(0.2, 0.4),
                confidence=confidence + np.random.uniform(-0.05, 0.05)
            ))
        
        return people_count, bounding_boxes, confidence


# ============================================
# FastAPI App
# ============================================

app = FastAPI(
    title="CrowdSense AI Service",
    description="Privacy-preserving people detection and crowd analysis",
    version="1.0.0"
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=os.getenv("CORS_ORIGINS", "http://localhost:3000").split(","),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize detector
detector = PeopleDetector()


@app.on_event("startup")
async def startup_event():
    """Initialize detector on startup"""
    detector.initialize()


@app.get("/health", response_model=HealthResponse)
async def health_check():
    """Health check endpoint"""
    return HealthResponse(
        status="healthy",
        timestamp=datetime.utcnow().isoformat(),
        model_loaded=detector._initialized,
        version="1.0.0"
    )


@app.post("/analyze", response_model=AnalyzeResponse)
async def analyze_image(request: AnalyzeRequest):
    """
    Analyze an image for people detection and crowd density.
    
    The image is processed immediately and not stored.
    Returns a sanitized version with faces blurred and people anonymized.
    """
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
    """Root endpoint with service info"""
    return {
        "service": "CrowdSense AI Service",
        "version": "1.0.0",
        "endpoints": {
            "health": "/health",
            "analyze": "/analyze (POST)"
        }
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
