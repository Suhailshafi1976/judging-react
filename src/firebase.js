// firebase.js
import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

// 🔹 Use your Firebase project config here
const firebaseConfig = {
  apiKey: "AIzaSyBFLvmi4LnfbUhstk4f-VIN2J3ao87aBw8",
  authDomain: "judge-9ad43.firebaseapp.com",
  projectId: "judge-9ad43",
  storageBucket: "judge-9ad43.firebasestorage.app",
  messagingSenderId: "527937437246",
  appId: "1:527937437246:web:a727e5bc6bc794b7679b6f"
};

// Initialize Firebase only once
const app = initializeApp(firebaseConfig);

// Initialize Firestore
const db = getFirestore(app);

// Export Firestore
export { db };

