/**
 * Firebase Database Service
 * CRUD operations for crowd data, locations, and insights
 */

import {
    collection,
    doc,
    addDoc,
    getDoc,
    getDocs,
    updateDoc,
    deleteDoc,
    query,
    where,
    orderBy,
    limit,
    Timestamp,
    DocumentData,
    QueryConstraint,
    startAfter,
    DocumentSnapshot,
} from "firebase/firestore";
import {
    ref,
    uploadString,
    getDownloadURL,
    deleteObject,
} from "firebase/storage";
import {
    getFirestoreDb,
    getFirebaseStorage,
    COLLECTIONS,
    isFirebaseConfigured,
} from "./config";
import {
    CrowdDataPoint,
    Location,
    DailyInsight,
    HourlyStats,
    DensityLevel,
} from "../types";
import { getDensityLevel } from "../utils";

// ============================================
// Mock Data for Development (when Firebase not configured)
// ============================================

const mockLocations: Location[] = [
    {
        id: "loc-1",
        name: "Main Canteen",
        description: "Central campus cafeteria",
        cameraSourceId: "0",
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
        thresholds: { low: 15, medium: 35 },
    },
    {
        id: "loc-2",
        name: "Library Reading Hall",
        description: "Ground floor reading area",
        cameraSourceId: "1",
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
        thresholds: { low: 10, medium: 25 },
    },
    {
        id: "loc-3",
        name: "Stationery Shop",
        description: "Near main entrance",
        cameraSourceId: "2",
        isActive: false,
        createdAt: new Date(),
        updatedAt: new Date(),
        thresholds: { low: 5, medium: 12 },
    },
];

function generateMockCrowdData(locationId: string, startDate?: Date, endDate?: Date): CrowdDataPoint[] {
    const data: CrowdDataPoint[] = [];

    // Default to today if no dates provided
    const targetDate = startDate || new Date();
    const start = startDate || new Date(targetDate.getFullYear(), targetDate.getMonth(), targetDate.getDate(), 0, 0, 0);
    const end = endDate || new Date(targetDate.getFullYear(), targetDate.getMonth(), targetDate.getDate(), 23, 59, 59);

    // Generate data for each hour in the range
    const startHour = start.getHours();
    const endHour = end.getHours();
    const totalHours = endHour - startHour + 1;

    for (let i = 0; i < totalHours; i++) {
        const timestamp = new Date(start);
        timestamp.setHours(startHour + i);
        const hour = timestamp.getHours();

        // Simulate realistic patterns - higher during meal times
        let baseCount = 10;
        if (hour >= 11 && hour <= 14) baseCount = 35; // Lunch rush
        else if (hour >= 17 && hour <= 20) baseCount = 28; // Dinner
        else if (hour >= 8 && hour <= 10) baseCount = 18; // Morning
        else if (hour >= 0 && hour <= 6) baseCount = 2; // Night

        const count = Math.max(0, baseCount + Math.floor(Math.random() * 15 - 7));

        data.push({
            id: `data-${locationId}-${timestamp.getTime()}`,
            locationId,
            timestamp,
            peopleCount: count,
            densityLevel: getDensityLevel(count),
            confidence: 0.85 + Math.random() * 0.1,
            processingTimeMs: 150 + Math.floor(Math.random() * 100),
            aiProvider: "google-vision",
        });
    }

    return data;
}

// ============================================
// Location Operations
// ============================================

export async function getLocations(): Promise<Location[]> {
    if (!isFirebaseConfigured()) {
        return mockLocations;
    }

    const db = getFirestoreDb();
    const locationsRef = collection(db, COLLECTIONS.LOCATIONS);
    const snapshot = await getDocs(locationsRef);

    return snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data().createdAt?.toDate(),
        updatedAt: doc.data().updatedAt?.toDate(),
    })) as Location[];
}

export async function getLocation(id: string): Promise<Location | null> {
    if (!isFirebaseConfigured()) {
        return mockLocations.find((l) => l.id === id) || null;
    }

    const db = getFirestoreDb();
    const docRef = doc(db, COLLECTIONS.LOCATIONS, id);
    const snapshot = await getDoc(docRef);

    if (!snapshot.exists()) {
        return null;
    }

    return {
        id: snapshot.id,
        ...snapshot.data(),
        createdAt: snapshot.data().createdAt?.toDate(),
        updatedAt: snapshot.data().updatedAt?.toDate(),
    } as Location;
}

export async function createLocation(
    data: Omit<Location, "id" | "createdAt" | "updatedAt">
): Promise<Location> {
    if (!isFirebaseConfigured()) {
        const newLocation: Location = {
            ...data,
            id: `loc-${Date.now()}`,
            createdAt: new Date(),
            updatedAt: new Date(),
        };
        mockLocations.push(newLocation);
        return newLocation;
    }

    const db = getFirestoreDb();
    const locationsRef = collection(db, COLLECTIONS.LOCATIONS);
    const docRef = await addDoc(locationsRef, {
        ...data,
        createdAt: Timestamp.now(),
        updatedAt: Timestamp.now(),
    });

    return {
        id: docRef.id,
        ...data,
        createdAt: new Date(),
        updatedAt: new Date(),
    };
}

export async function updateLocation(
    id: string,
    data: Partial<Location>
): Promise<void> {
    if (!isFirebaseConfigured()) {
        const index = mockLocations.findIndex((l) => l.id === id);
        if (index !== -1) {
            mockLocations[index] = {
                ...mockLocations[index],
                ...data,
                updatedAt: new Date(),
            };
        }
        return;
    }

    const db = getFirestoreDb();
    const docRef = doc(db, COLLECTIONS.LOCATIONS, id);
    await updateDoc(docRef, {
        ...data,
        updatedAt: Timestamp.now(),
    });
}

export async function deleteLocation(id: string): Promise<void> {
    if (!isFirebaseConfigured()) {
        const index = mockLocations.findIndex((l) => l.id === id);
        if (index !== -1) {
            mockLocations.splice(index, 1);
        }
        return;
    }

    const db = getFirestoreDb();
    const docRef = doc(db, COLLECTIONS.LOCATIONS, id);
    await deleteDoc(docRef);
}

// ============================================
// Crowd Data Operations
// ============================================

export async function saveCrowdDataPoint(
    data: Omit<CrowdDataPoint, "id">
): Promise<CrowdDataPoint> {
    if (!isFirebaseConfigured()) {
        const newPoint: CrowdDataPoint = {
            ...data,
            id: `data-${Date.now()}`,
        };
        return newPoint;
    }

    const db = getFirestoreDb();
    const crowdDataRef = collection(db, COLLECTIONS.CROWD_DATA);
    const docRef = await addDoc(crowdDataRef, {
        ...data,
        timestamp: Timestamp.fromDate(data.timestamp),
    });

    return {
        id: docRef.id,
        ...data,
    };
}

export async function getCrowdData(
    locationId: string,
    options: {
        startDate?: Date;
        endDate?: Date;
        pageSize?: number;
        lastDoc?: DocumentSnapshot<DocumentData>;
    } = {}
): Promise<{
    data: CrowdDataPoint[];
    lastDoc: DocumentSnapshot<DocumentData> | null;
}> {
    if (!isFirebaseConfigured()) {
        const mockData = generateMockCrowdData(locationId, options.startDate, options.endDate);
        return { data: mockData, lastDoc: null };
    }

    const db = getFirestoreDb();
    const crowdDataRef = collection(db, COLLECTIONS.CROWD_DATA);

    const constraints: QueryConstraint[] = [
        where("locationId", "==", locationId),
        orderBy("timestamp", "desc"),
        limit(options.pageSize || 100),
    ];

    if (options.startDate) {
        constraints.push(
            where("timestamp", ">=", Timestamp.fromDate(options.startDate))
        );
    }

    if (options.endDate) {
        constraints.push(
            where("timestamp", "<=", Timestamp.fromDate(options.endDate))
        );
    }

    if (options.lastDoc) {
        constraints.push(startAfter(options.lastDoc));
    }

    const q = query(crowdDataRef, ...constraints);
    const snapshot = await getDocs(q);

    const data = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
        timestamp: doc.data().timestamp?.toDate(),
    })) as CrowdDataPoint[];

    return {
        data,
        lastDoc: snapshot.docs[snapshot.docs.length - 1] || null,
    };
}

export async function getLatestCrowdData(
    locationId: string
): Promise<CrowdDataPoint | null> {
    if (!isFirebaseConfigured()) {
        const mockData = generateMockCrowdData(locationId);
        return mockData[0] || null;
    }

    const db = getFirestoreDb();
    const crowdDataRef = collection(db, COLLECTIONS.CROWD_DATA);

    const q = query(
        crowdDataRef,
        where("locationId", "==", locationId),
        orderBy("timestamp", "desc"),
        limit(1)
    );

    const snapshot = await getDocs(q);

    if (snapshot.empty) {
        return null;
    }

    const doc = snapshot.docs[0];
    return {
        id: doc.id,
        ...doc.data(),
        timestamp: doc.data().timestamp?.toDate(),
    } as CrowdDataPoint;
}

// ============================================
// Data Cleanup (Rolling Window)
// ============================================

export async function cleanupOldData(retentionDays: number = 5): Promise<number> {
    if (!isFirebaseConfigured()) {
        console.log(`[Mock] Would cleanup data older than ${retentionDays} days`);
        return 0;
    }

    const db = getFirestoreDb();
    const crowdDataRef = collection(db, COLLECTIONS.CROWD_DATA);

    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - retentionDays);

    const q = query(
        crowdDataRef,
        where("timestamp", "<", Timestamp.fromDate(cutoffDate)),
        limit(500) // Batch delete to avoid timeout
    );

    const snapshot = await getDocs(q);
    let deletedCount = 0;

    // Delete in batches
    for (const docSnapshot of snapshot.docs) {
        await deleteDoc(docSnapshot.ref);
        deletedCount++;
    }

    console.log(`Cleaned up ${deletedCount} old data points`);
    return deletedCount;
}

// ============================================
// Statistics & Analytics
// ============================================

export async function getHourlyStats(
    locationId: string,
    date?: Date
): Promise<HourlyStats[]> {
    const targetDate = date || new Date();
    const startOfDay = new Date(targetDate);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(targetDate);
    endOfDay.setHours(23, 59, 59, 999);

    const { data } = await getCrowdData(locationId, {
        startDate: startOfDay,
        endDate: endOfDay,
    });

    // Group by hour
    const hourlyMap = new Map<number, CrowdDataPoint[]>();
    for (let i = 0; i < 24; i++) {
        hourlyMap.set(i, []);
    }

    for (const point of data) {
        const hour = point.timestamp.getHours();
        hourlyMap.get(hour)?.push(point);
    }

    // Calculate stats
    const stats: HourlyStats[] = [];
    for (const [hour, points] of hourlyMap) {
        if (points.length === 0) {
            stats.push({
                hour,
                averageCount: 0,
                maxCount: 0,
                minCount: 0,
                dataPoints: 0,
                densityLevel: "low",
            });
            continue;
        }

        const counts = points.map((p) => p.peopleCount);
        const avg = counts.reduce((a, b) => a + b, 0) / counts.length;

        stats.push({
            hour,
            averageCount: Math.round(avg),
            maxCount: Math.max(...counts),
            minCount: Math.min(...counts),
            dataPoints: points.length,
            densityLevel: getDensityLevel(Math.round(avg)),
        });
    }

    return stats.sort((a, b) => a.hour - b.hour);
}

// ============================================
// Temporary Snapshot Storage
// ============================================

export async function uploadTempSnapshot(
    base64Image: string,
    filename: string
): Promise<string> {
    if (!isFirebaseConfigured()) {
        console.log(`[Mock] Would upload snapshot: ${filename}`);
        return `mock://temp/${filename}`;
    }

    const storage = getFirebaseStorage();
    const snapshotRef = ref(storage, `temp-snapshots/${filename}`);

    await uploadString(snapshotRef, base64Image, "data_url");
    return await getDownloadURL(snapshotRef);
}

export async function deleteTempSnapshot(filename: string): Promise<void> {
    if (!isFirebaseConfigured()) {
        console.log(`[Mock] Would delete snapshot: ${filename}`);
        return;
    }

    const storage = getFirebaseStorage();
    const snapshotRef = ref(storage, `temp-snapshots/${filename}`);

    try {
        await deleteObject(snapshotRef);
    } catch (error) {
        console.error("Failed to delete temp snapshot:", error);
    }
}

// ============================================
// Insights
// ============================================

export async function getDailyInsight(
    locationId: string,
    date: string
): Promise<DailyInsight | null> {
    if (!isFirebaseConfigured()) {
        // Generate mock insight
        return {
            id: `insight-${locationId}-${date}`,
            locationId,
            date,
            peakHours: [
                { start: "12:00", end: "13:30", averageCount: 42 },
                { start: "18:00", end: "19:00", averageCount: 35 },
            ],
            lowTrafficWindows: [
                { start: "14:30", end: "16:00", averageCount: 8 },
                { start: "20:30", end: "22:00", averageCount: 5 },
            ],
            averagePeopleCount: 22,
            averageDensity: "medium",
            suggestions: [
                "Best time to visit: 2:30 PM - 4:00 PM (Low crowd expected)",
                "Avoid lunch rush: 12:00 PM - 1:30 PM (High density)",
                "Evening is moderately busy after 6 PM",
            ],
            generatedAt: new Date(),
        };
    }

    const db = getFirestoreDb();
    const insightsRef = collection(db, COLLECTIONS.INSIGHTS);

    const q = query(
        insightsRef,
        where("locationId", "==", locationId),
        where("date", "==", date),
        limit(1)
    );

    const snapshot = await getDocs(q);

    if (snapshot.empty) {
        return null;
    }

    const doc = snapshot.docs[0];
    return {
        id: doc.id,
        ...doc.data(),
        generatedAt: doc.data().generatedAt?.toDate(),
    } as DailyInsight;
}

export async function saveInsight(
    insight: Omit<DailyInsight, "id">
): Promise<DailyInsight> {
    if (!isFirebaseConfigured()) {
        return {
            ...insight,
            id: `insight-${Date.now()}`,
        };
    }

    const db = getFirestoreDb();
    const insightsRef = collection(db, COLLECTIONS.INSIGHTS);

    const docRef = await addDoc(insightsRef, {
        ...insight,
        generatedAt: Timestamp.now(),
    });

    return {
        id: docRef.id,
        ...insight,
        generatedAt: new Date(),
    };
}
