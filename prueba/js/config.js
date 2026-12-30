// Único lugar donde se configura la aplicación.
export const firebaseConfig = {
  apiKey: 'AIzaSyBI4O0d_Mec38FDiuhirujCnX99PFKiXW4',
  authDomain: 'projekt-pc.firebaseapp.com',
  databaseURL: 'https://projekt-pc-default-rtdb.europe-west1.firebasedatabase.app',
  projectId: 'projekt-pc',
  storageBucket: 'projekt-pc.appspot.com',
  messagingSenderId: '90098431634',
  appId: '1:90098431634:web:7cb61800d03533c2a6984b',
};

// Solo decide si se muestra la pantalla; el permiso real lo dan las reglas de Firebase.
export const adminEmail = 'vinicio@geomira.se';

// Si cambias estos límites, cambia también firebase/reglas-canada-coin.json.
export const withdrawal = { min: 10, dailyMax: 5000, feeRate: 0.005, minFee: 5, minFeeInternational: 20 };
