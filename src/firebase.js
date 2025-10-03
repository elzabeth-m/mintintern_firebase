
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

const firebaseConfig = {
  apiKey: "AIzaSyDyYjTOR8nbsTNFKfNQeBdiAH3Omao3IhU",
  authDomain: "mintintern-2bec8.firebaseapp.com",
  projectId: "mintintern-2bec8",
  storageBucket: "mintintern-2bec8.appspot.com",  
  messagingSenderId: "897419764771",
  appId: "1:897419764771:web:ed8c7c0cb2a98e23783d96",
  measurementId: "G-QB74PTM123"
};

const app = initializeApp(firebaseConfig);
export const analytics = getAnalytics(app);

export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);
