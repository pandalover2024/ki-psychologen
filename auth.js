import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  onAuthStateChanged,
  signOut
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";

// FIREBASE CONFIG
const firebaseConfig = {
  apiKey: "AIzaSyDPmqaoZsbEs_MEdsdgBKWYlPyzO1qNXU8",
  authDomain: "psychologen-6446d.firebaseapp.com",
  projectId: "psychologen-6446d",
  storageBucket: "psychologen-6446d.appspot.com",
  messagingSenderId: "66336539308",
  appId: "1:66336539308:web:d26809d82947fad5859509"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);

// SWITCH FORMS
window.toggleForms = () => {
  document.getElementById("login-box").style.display =
    document.getElementById("login-box").style.display === "none" ? "block" : "none";

  document.getElementById("register-box").style.display =
    document.getElementById("register-box").style.display === "none" ? "block" : "none";
};

// REGISTER
window.registerUser = async () => {
  const email = document.getElementById("reg-email").value;
  const pass = document.getElementById("reg-pass").value;

  try {
    await createUserWithEmailAndPassword(auth, email, pass);
    alert("Konto erstellt!");
    toggleForms();
  } catch (err) {
    alert(err.message);
  }
};

// LOGIN
window.login = async () => {
  const email = document.getElementById("login-email").value;
  const pass = document.getElementById("login-pass").value;

  try {
    const cred = await signInWithEmailAndPassword(auth, email, pass);
    localStorage.setItem("userUID", cred.user.uid);
    window.location.href = "dashboard.html";
  } catch (err) {
    alert("Login failed: " + err.message);
  }
};

// LOGOUT
window.logout = () => {
  signOut(auth).then(() => {
    localStorage.clear();
    window.location.href = "index.html";
  });
};
