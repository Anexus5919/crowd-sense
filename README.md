# CrowdSense

<div align="center">

![CrowdSense Logo](https://img.shields.io/badge/CrowdSense-AI%20Crowd%20Monitoring-06b6d4?style=for-the-badge&logo=data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIyNCIgaGVpZ2h0PSIyNCIgdmlld0JveD0iMCAwIDI0IDI0IiBmaWxsPSJub25lIiBzdHJva2U9IndoaXRlIiBzdHJva2Utd2lkdGg9IjIiPjxwYXRoIGQ9Ik0yMiAxMmgtNGwtMyA5TDkgM2wtMyA5SDIiLz48L3N2Zz4=)

**Privacy-Preserving, AI-Powered Crowd Density Monitoring**

[![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=next.js)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-blue?logo=typescript)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-4-38bdf8?logo=tailwindcss)](https://tailwindcss.com/)
[![Python](https://img.shields.io/badge/Python-3.11-yellow?logo=python)](https://python.org/)
[![License](https://img.shields.io/badge/License-MIT-green)](LICENSE)

</div>

---

## 🎯 Overview

CrowdSense is a production-ready, enterprise-grade crowd monitoring system designed for college campuses, canteens, and common areas. It provides real-time crowd density awareness while maintaining strict privacy through snapshot-based analysis.

### Key Features

- **🔒 Privacy First**: No live video streaming. Only periodic snapshots captured every 60 seconds
- **🤖 AI-Powered Analysis**: People detection using Google Vision API or local OpenCV
- **📊 Real-time Dashboard**: Live crowd status, density badges, and trend visualization
- **💡 Smart Insights**: AI-generated suggestions for optimal visit times
- **📈 Historical Analytics**: Pattern analysis and peak hour detection
- **🗑️ Data Minimization**: Rolling 5-day retention with automatic cleanup

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        Frontend (Next.js)                        │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐              │
│  │  Dashboard  │  │   Charts    │  │  Insights   │              │
│  └─────────────┘  └─────────────┘  └─────────────┘              │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                      API Layer (Next.js)                         │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐        │
│  │ /analyze │  │  /data   │  │/locations│  │/insights │        │
│  └──────────┘  └──────────┘  └──────────┘  └──────────┘        │
└─────────────────────────────────────────────────────────────────┘
         │                                        │
         ▼                                        ▼
┌─────────────────────┐                ┌─────────────────────────┐
│   AI Service        │                │    Firebase/Firestore   │
│   (Python/FastAPI)  │                │    (Metadata Only)      │
│   - HOG Detection   │                │    - Crowd Data         │
│   - Google Vision   │                │    - Locations          │
└─────────────────────┘                └─────────────────────────┘
```

---

## 🚀 Quick Start

### Prerequisites

- Node.js 18+
- Python 3.11+ (for AI service)
- npm or pnpm

### Installation

1. **Clone and install dependencies**:
   ```bash
   git clone <repository-url>
   cd crowd-sense
   npm install
   ```

2. **Configure environment variables**:
   ```bash
   cp .env.example .env.local
   # Edit .env.local with your configuration
   ```

3. **Start the development server**:
   ```bash
   npm run dev
   ```

4. **Start the AI service** (optional, for enhanced detection):
   ```bash
   cd ai-service
   pip install -r requirements.txt
   python main.py
   ```

5. **Open the dashboard**: [http://localhost:3000](http://localhost:3000)

---

## 📋 Configuration

### Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `NEXT_PUBLIC_FIREBASE_*` | Firebase client configuration | - |
| `FIREBASE_ADMIN_*` | Firebase Admin SDK credentials | - |
| `GOOGLE_VISION_API_KEY` | Google Cloud Vision API key | - |
| `AI_SERVICE_URL` | Python AI service endpoint | `http://localhost:8000` |
| `AI_PROVIDER` | AI provider (`google-vision`, `local-opencv`, `mock`) | `mock` |
| `SNAPSHOT_INTERVAL_SECONDS` | Capture frequency | `60` |
| `DATA_RETENTION_DAYS` | Rolling window for data | `5` |
| `RATE_LIMIT_MAX` | API rate limit | `100` |

### AI Provider Options

1. **Mock Mode** (default): Simulates realistic crowd patterns for demo
2. **Local OpenCV**: Uses HOG descriptor for people detection
3. **Google Vision API**: Production-grade detection (requires API key)

---

## 📁 Project Structure

```
crowd-sense/
├── app/                      # Next.js App Router pages
│   ├── api/                  # API routes
│   │   ├── analyze/          # Snapshot analysis endpoint
│   │   ├── data/             # Crowd data CRUD
│   │   ├── insights/         # AI suggestions
│   │   └── locations/        # Location management
│   ├── analytics/            # Historical analytics page
│   ├── locations/            # Location management page
│   ├── settings/             # Configuration page
│   └── page.tsx              # Main dashboard
├── src/
│   ├── components/           # React components
│   │   ├── camera/           # Camera capture component
│   │   ├── dashboard/        # Dashboard widgets
│   │   ├── layout/           # Navigation & layout
│   │   └── ui/               # shadcn/ui components
│   └── lib/                  # Utilities & services
│       ├── ai/               # AI client
│       ├── camera/           # Camera abstraction
│       ├── firebase/         # Database service
│       └── security/         # Middleware
├── ai-service/               # Python AI microservice
│   ├── main.py               # FastAPI application
│   ├── requirements.txt      # Python dependencies
│   └── Dockerfile            # Container configuration
└── public/                   # Static assets
```

---

## 🔒 Security & Privacy

### Privacy Guarantees

| Aspect | Implementation |
|--------|----------------|
| **No Live Video** | Only 1 snapshot per minute captured |
| **No Image Storage** | Images deleted immediately after AI analysis |
| **No Face Recognition** | People counted, not identified |
| **Data Minimization** | Only metadata stored (count, density, timestamp) |
| **Rolling Retention** | Automatic deletion after 5 days (FIFO) |

### Security Measures

- **Rate Limiting**: 100 requests/minute per IP
- **Access Control**: Local-only, network, or admin modes
- **Input Validation**: Base64 image verification, size limits
- **CORS**: Configurable allowed origins
- **Security Headers**: XSS, CSRF, and clickjacking protection

---

## ☁️ Deployment

### Google Cloud Run (Recommended)

1. **Build and push Next.js app**:
   ```bash
   gcloud builds submit --tag gcr.io/PROJECT_ID/crowdsense
   gcloud run deploy crowdsense --image gcr.io/PROJECT_ID/crowdsense
   ```

2. **Deploy AI service**:
   ```bash
   cd ai-service
   gcloud builds submit --tag gcr.io/PROJECT_ID/crowdsense-ai
   gcloud run deploy crowdsense-ai --image gcr.io/PROJECT_ID/crowdsense-ai
   ```

### Firebase Hosting

```bash
npm run build
firebase deploy --only hosting
```

### Docker

```bash
# Build
docker build -t crowdsense .
docker build -t crowdsense-ai ./ai-service

# Run
docker run -p 3000:3000 crowdsense
docker run -p 8000:8000 crowdsense-ai
```

---

## 📊 Firestore Data Schema

```typescript
// Collection: locations
{
  id: string,
  name: "Main Canteen",
  description: "Central campus cafeteria",
  cameraSourceId: "0",
  isActive: true,
  thresholds: { low: 15, medium: 35 },
  createdAt: Timestamp
}

// Collection: crowdData
{
  id: string,
  locationId: string,
  timestamp: Timestamp,
  peopleCount: 28,
  densityLevel: "medium",
  confidence: 0.87,
  processingTimeMs: 245,
  aiProvider: "google-vision"
}

// Collection: insights
{
  id: string,
  locationId: string,
  date: "2024-12-25",
  peakHours: [{ start: "12:00", end: "13:30", averageCount: 42 }],
  lowTrafficWindows: [{ start: "14:30", end: "16:00", averageCount: 8 }],
  suggestions: ["Best time to visit: 2:30 PM - 4:00 PM"]
}
```

---

## 🧪 Testing

```bash
# Run linter
npm run lint

# Build check
npm run build

# AI service health check
curl http://localhost:8000/health
```

---

## 🗺️ Roadmap

- [ ] Mobile app (React Native)
- [ ] Multi-camera support
- [ ] RTSP/IP camera integration
- [ ] Push notifications
- [ ] Occupancy predictions
- [ ] Admin dashboard

---

## 📄 License

MIT License - see [LICENSE](LICENSE) for details.

---

<div align="center">

**Built for Smart Campuses** 🎓

*Making informed decisions about when to visit common areas*

</div>
