// Toda la comunicación con Firebase pasa por aquí.
import { firebaseConfig } from './config.js';
import {
  initializeApp, getAuth, onAuthStateChanged, signInWithEmailAndPassword, signOut,
  sendPasswordResetEmail, EmailAuthProvider, reauthenticateWithCredential, updatePassword, getDatabase, ref, onValue, update, query, orderByChild, equalTo,
} from './vendor/firebase.js';

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getDatabase(app);

export const onUser = (cb) => onAuthStateChanged(auth, cb);
export const login = (email, password) => signInWithEmailAndPassword(auth, email, password);
export const logout = () => signOut(auth);
export const resetPassword = (email) => sendPasswordResetEmail(auth, email);
export async function changePassword(current, next) {
  const user = auth.currentUser;
  await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, current));
  await updatePassword(user, next);
}
export const watch = (path, cb, onError) => onValue(ref(db, path), (s) => cb(s.val()), onError);
export const watchWhere = (path, child, value, cb, onError) => onValue(query(ref(db, path), orderByChild(child), equalTo(value)), (s) => cb(s.val()), onError);
// Escribe todas las rutas a la vez: o se guardan todas o ninguna.
export const save = (updates) => update(ref(db), updates);
