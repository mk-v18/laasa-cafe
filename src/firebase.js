import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyAcVj-0lbIjw0VP-Tn8AfUCpWN9j6HySAQ",
  authDomain: "laasa-cafe.firebaseapp.com",
  projectId: "laasa-cafe",
  storageBucket: "laasa-cafe.firebasestorage.app",
  messagingSenderId: "934817591795",
  appId: "1:934817591795:web:bfdeb7e97b75e7c200e286"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);