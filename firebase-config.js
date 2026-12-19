// Your web app's Firebase configuration
export const firebaseConfig = {
  apiKey: "AIzaSyBO5r7ioCPUXa_0gnVTlmMv5HMT7DuB2hA",
  authDomain: "yash-portfolio-4bc5a.firebaseapp.com",
  databaseURL: "https://yash-portfolio-4bc5a-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "yash-portfolio-4bc5a",
  storageBucket: "yash-portfolio-4bc5a.firebasestorage.app",
  messagingSenderId: "416635976389",
  appId: "1:416635976389:web:116847fbb587eae962ceac"
};

export function isFirebaseConfigured() {
  const required = [
    firebaseConfig.apiKey,
    firebaseConfig.databaseURL,
    firebaseConfig.projectId
  ];
  return required.every(
    (val) => typeof val === "string" && val.trim() !== "" && !val.includes("PASTE_YOUR_")
  );
}