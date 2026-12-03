/**
 * ALA-TOO ARCH — Конфигурация Firebase Auth & Firestore (Modular SDK v10.14.1)
 * Проект: secretanddata
 * -------------------------------------------------------------------------
 * Вставьте ваш apiKey, messagingSenderId и appId из Firebase Console
 * (Project Settings -> General -> Your apps -> Web app).
 */

import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js';
import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  GoogleAuthProvider,
  signInWithPopup,
  onAuthStateChanged,
  signOut,
  updateProfile
} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js';
import {
  getFirestore,
  collection,
  doc,
  getDoc,
  setDoc,
  addDoc,
  updateDoc,
  getDocs,
  query,
  where,
  serverTimestamp
} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';

export const firebaseConfig = {
  apiKey: "AIzaSyBw6Ep72EyjfWkI-FUvWKFObD2pVcXA-P4",
  authDomain: "secretanddata.firebaseapp.com",
  projectId: "secretanddata",
  storageBucket: "secretanddata.firebasestorage.app",
  messagingSenderId: "1087695311172",
  appId: "1:1087695311172:web:7d9e6b81dc7503844a4711",
  measurementId: "G-CCK169EP53"
};

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);

export {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  GoogleAuthProvider,
  signInWithPopup,
  onAuthStateChanged,
  signOut,
  updateProfile,
  collection,
  doc,
  getDoc,
  setDoc,
  addDoc,
  updateDoc,
  getDocs,
  query,
  where,
  serverTimestamp
};
