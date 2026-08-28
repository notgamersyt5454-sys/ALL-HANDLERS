// ========================================
// FIREBASE CONFIGURATION
// ========================================

// Your Firebase configuration object
const firebaseConfig = {
    apiKey: "AIzaSyDLkDDm4k3ohPsidONF2VWQ7yuaThRKvJA",
    authDomain: "all-handlers-27294.firebaseapp.com",
    projectId: "all-handlers-27294",
    storageBucket: "all-handlers-27294.firebasestorage.app",
    messagingSenderId: "453806165277",
    appId: "1:453806165277:web:4dcd7bf039f7bd266825f4",
    measurementId: "G-95TMEJQ955"
};

console.log('🔵 Loading Firebase config...');
console.log('🔵 Firebase object type:', typeof firebase);

// Initialize Firebase
if (typeof firebase !== 'undefined') {
    try {
        firebase.initializeApp(firebaseConfig);
        console.log('✅ Firebase initialized successfully!');
        console.log('✅ Project ID:', firebaseConfig.projectId);
    } catch (error) {
        console.error('❌ Error initializing Firebase:', error);
    }
} else {
    console.error('❌ Firebase SDK not loaded. Please check your HTML includes Firebase SDK scripts.');
    console.error('💡 Make sure these scripts are in your HTML:');
    console.error('   <script src="https://www.gstatic.com/firebasejs/9.22.0/firebase-app-compat.js"></script>');
    console.error('   <script src="https://www.gstatic.com/firebasejs/9.22.0/firebase-firestore-compat.js"></script>');
}