/**
 * Firebase Configuration
 * Client and Admin SDK initialization
 */

import { initializeApp, getApps, FirebaseApp } from "firebase/app";
import {
    getFirestore,
    Firestore,
    connectFirestoreEmulator,
} from "firebase/firestore";
import {
    getStorage,
    FirebaseStorage,
    connectStorageEmulator,
} from "firebase/storage";

// Firebase client configuration (public)
const firebaseConfig = {
    apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
    authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
    projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
    appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

// Singleton instances
let firebaseApp: FirebaseApp | undefined;
let firestoreDb: Firestore | undefined;
let firebaseStorage: FirebaseStorage | undefined;

/**
 * Check if Firebase is configured
 */
export function isFirebaseConfigured(): boolean {
    return !!(
        firebaseConfig.apiKey &&
        firebaseConfig.projectId &&
        firebaseConfig.authDomain
    );
}

/**
 * Get or initialize Firebase App
 */
export function getFirebaseApp(): FirebaseApp {
    if (firebaseApp) {
        return firebaseApp;
    }

    if (!isFirebaseConfigured()) {
        console.warn(
            "Firebase is not configured. Using mock data mode. Set environment variables to enable Firebase."
        );
        // Return a minimal mock - in production, you'd throw an error
        throw new Error("Firebase configuration is missing");
    }

    const existingApps = getApps();
    if (existingApps.length > 0) {
        firebaseApp = existingApps[0];
    } else {
        firebaseApp = initializeApp(firebaseConfig);
    }

    return firebaseApp;
}

/**
 * Get Firestore instance
 */
export function getFirestoreDb(): Firestore {
    if (firestoreDb) {
        return firestoreDb;
    }

    const app = getFirebaseApp();
    firestoreDb = getFirestore(app);

    // Connect to emulator in development
    if (
        process.env.NODE_ENV === "development" &&
        process.env.USE_FIREBASE_EMULATOR === "true"
    ) {
        try {
            connectFirestoreEmulator(firestoreDb, "localhost", 8080);
            console.log("Connected to Firestore emulator");
        } catch {
            // Emulator might already be connected
        }
    }

    return firestoreDb;
}

/**
 * Get Firebase Storage instance
 */
export function getFirebaseStorage(): FirebaseStorage {
    if (firebaseStorage) {
        return firebaseStorage;
    }

    const app = getFirebaseApp();
    firebaseStorage = getStorage(app);

    // Connect to emulator in development
    if (
        process.env.NODE_ENV === "development" &&
        process.env.USE_FIREBASE_EMULATOR === "true"
    ) {
        try {
            connectStorageEmulator(firebaseStorage, "localhost", 9199);
            console.log("Connected to Storage emulator");
        } catch {
            // Emulator might already be connected
        }
    }

    return firebaseStorage;
}

/**
 * Collection names
 */
export const COLLECTIONS = {
    LOCATIONS: "locations",
    CROWD_DATA: "crowdData",
    INSIGHTS: "insights",
    TEMP_SNAPSHOTS: "tempSnapshots",
} as const;

/**
 * Firebase error codes
 */
export const FIREBASE_ERRORS = {
    NOT_CONFIGURED: "firebase/not-configured",
    PERMISSION_DENIED: "firebase/permission-denied",
    NOT_FOUND: "firebase/not-found",
    ALREADY_EXISTS: "firebase/already-exists",
} as const;
