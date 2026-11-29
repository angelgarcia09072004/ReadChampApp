import { initializeApp, getApps, getApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyBkii6fsaBg-IPDMIZbXCn9NAUWk8EsXR0",
  authDomain: "readchamp-cf57c.firebaseapp.com",
  projectId: "readchamp-cf57c",
  storageBucket: "readchamp-cf57c.firebasestorage.app",
  messagingSenderId: "1072706028730",
  appId: "1:1072706028730:web:a539b0615e23fc38a22e83",
  measurementId: "G-5QQEJBGQFM"
};

// Initialize Firebase App
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

// Export Firestore Database (replaces HeidiSQL)
export const db = getFirestore(app);
export default app;