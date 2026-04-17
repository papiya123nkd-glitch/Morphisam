import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getDatabase } from 'firebase/database';

// New Firebase configuration from user
const firebaseConfig = {
  apiKey: "AIzaSyBlpNjW6giQ39ZKKRbNJGx5RnNIOxzH7KY",
  authDomain: "morphisam-7eb1d.firebaseapp.com",
  databaseURL: "https://morphisam-7eb1d-default-rtdb.firebaseio.com",
  projectId: "morphisam-7eb1d",
  storageBucket: "morphisam-7eb1d.firebasestorage.app",
  messagingSenderId: "860401811976",
  appId: "1:860401811976:web:2b2d53fa46e0feda1607bd"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const rtdb = getDatabase(app);
export const db = getFirestore(app);

export default app;
