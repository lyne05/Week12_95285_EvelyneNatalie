import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyCqlJScGQL7YBeCp3O8-CDSN_pZjgGigvs",
  authDomain: "if670-week12-notificatio-9d0ce.firebaseapp.com",
  projectId: "if670-week12-notificatio-9d0ce",
  storageBucket: "if670-week12-notificatio-9d0ce.firebasestorage.app",
  messagingSenderId: "861178595484",
  appId: "1:861178595484:web:7442dce2ca5b9406698559",
  measurementId: "G-N3D2BV91CK",
};

const app = initializeApp(firebaseConfig);

export const db = getFirestore(app);
