// Import the functions you need from the SDKs
import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAnalytics } from "firebase/analytics";

// Your Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyDuymqLwqwBaqZyUsJmob9DVcRjEGb7e_4",
  authDomain: "sample-e7a0d.firebaseapp.com",
  projectId: "sample-e7a0d",
  storageBucket: "sample-e7a0d.firebasestorage.app",
  messagingSenderId: "233185126284",
  appId: "1:233185126284:web:3f8430628a3a9e8c7f58a9",
  measurementId: "G-SM5TLRMP6P"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);

// Initialize Firestore
export const db = getFirestore(app);
