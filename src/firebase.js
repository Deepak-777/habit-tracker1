// Firebase initialization and exports.
// Replace the config object with your Firebase project credentials.
import { initializeApp } from 'firebase/app';
import {
  getAuth,
  onAuthStateChanged,
  updateEmail,
  updatePassword
} from 'firebase/auth';
import {
  getFirestore,
  serverTimestamp,
  doc,
  setDoc,
  getDoc,
  collection,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  getDocs,
  orderBy
} from 'firebase/firestore';
import {
  getDatabase,
  ref,
  onValue,
  set,
  update as rtdbUpdate,
  remove,
  push
} from 'firebase/database';

const firebaseConfig = {
  apiKey: 'AIzaSyBg96AAmpC8R-uZp0NRWxbUIN7HH5x1MFA',
  authDomain: 'habit-tracker-35f11.firebaseapp.com',
  projectId: 'habit-tracker-35f11',
  storageBucket: 'habit-tracker-35f11.firebasestorage.app',
  messagingSenderId: '172159110970',
  appId: '1:172159110970:web:677f11cdf228b381f24a03',
  databaseURL: 'https://habit-tracker-35f11-default-rtdb.firebaseio.com/'
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const rtdb = getDatabase(app);

// Common Firestore helpers for habits and logs
export const HABITS_COLLECTION = 'habits';
export const LOGS_COLLECTION = 'habitLogs';

export {
  onAuthStateChanged,
  updateEmail,
  updatePassword,
  serverTimestamp,
  doc,
  setDoc,
  getDoc,
  collection,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  getDocs,
  orderBy,
  // Realtime Database helpers
  ref,
  onValue,
  set,
  rtdbUpdate,
  remove,
  push
};

