// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { initializeAuth, getReactNativePersistence } from "firebase/auth";
import ReactNativeAsyncStorage from "@react-native-async-storage/async-storage"
import { getFirestore } from "firebase/firestore"
import { getStorage } from "firebase/storage";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
const firebaseConfig = {
    apiKey: "AIzaSyBXs8WgyPhi6FQrtW6eSuefei59G8bcaC4",
    authDomain: "qibo-eb870.firebaseapp.com",
    projectId: "qibo-eb870",
    storageBucket: "qibo-eb870.firebasestorage.app",
    messagingSenderId: "1031435982090",
    appId: "1:1031435982090:web:13529646927456811716f3"
};

// Initialize Firebase
export const app = initializeApp(firebaseConfig);
export const auth = initializeAuth(app, {
    persistence: getReactNativePersistence(ReactNativeAsyncStorage)
})

export const db = getFirestore(app);
export const storage = getStorage(app);