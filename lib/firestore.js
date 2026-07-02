import {
  collection, doc, addDoc, updateDoc, deleteDoc, setDoc, getDoc,
  onSnapshot, query, orderBy, serverTimestamp, writeBatch,
} from "firebase/firestore";
import { db } from "./firebase";
import { DEFAULT_STRUCTURE } from "./model";

// ---------- Structure (single document) ----------
const STRUCTURE_DOC = doc(db, "config", "structure");

export function subscribeStructure(callback, onError) {
  return onSnapshot(
    STRUCTURE_DOC,
    (snap) => callback(snap.exists() ? snap.data() : DEFAULT_STRUCTURE),
    (err) => onError && onError(err)
  );
}

export async function ensureStructureExists() {
  try {
    const snap = await getDoc(STRUCTURE_DOC);
    if (!snap.exists()) {
      await setDoc(STRUCTURE_DOC, DEFAULT_STRUCTURE);
    }
  } catch (err) {
    // A 'finance' account can't create the initial structure (Firestore rules restrict this to 'owner').
    // This is expected until the owner account has logged in once to initialize it.
    console.warn("Tidak bisa membuat struktur awal (kemungkinan menunggu login pertama dari akun owner):", err.message);
  }
}

export async function addOutlet(structure, cvId, outletName, user) {
  const next = {
    ...structure,
    cvs: structure.cvs.map((cv) =>
      cv.id === cvId
        ? { ...cv, outlets: [...cv.outlets, { id: `${cvId}-o-${Date.now()}`, name: outletName }] }
        : cv
    ),
  };
  await setDoc(STRUCTURE_DOC, next);
}

// ---------- Transactions ----------
const txCol = collection(db, "transactions");

export function subscribeTransactions(callback, onError) {
  const q = query(txCol, orderBy("date", "desc"));
  return onSnapshot(
    q,
    (snap) => callback(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
    (err) => onError && onError(err)
  );
}

export async function addTransactions(txArray, user) {
  const batch = writeBatch(db);
  txArray.forEach((tx) => {
    const ref = doc(txCol);
    batch.set(ref, {
      ...tx,
      createdBy: user?.email || "unknown",
      createdAt: serverTimestamp(),
    });
  });
  await batch.commit();
}

export async function updateTransaction(id, updates, user) {
  await updateDoc(doc(db, "transactions", id), {
    ...updates,
    updatedBy: user?.email || "unknown",
    updatedAt: serverTimestamp(),
  });
}

export async function deleteTransaction(id) {
  await deleteDoc(doc(db, "transactions", id));
}

// ---------- Rencana (budget) ----------
const rencanaCol = collection(db, "rencana");

export function subscribeRencana(callback, onError) {
  return onSnapshot(
    rencanaCol,
    (snap) => callback(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
    (err) => onError && onError(err)
  );
}

export async function addRencana(item, user) {
  await addDoc(rencanaCol, { ...item, createdBy: user?.email || "unknown", createdAt: serverTimestamp() });
}

export async function deleteRencana(id) {
  await deleteDoc(doc(db, "rencana", id));
}

// ---------- Users / roles ----------
export async function ensureUserDoc(user) {
  const ref = doc(db, "users", user.uid);
  const snap = await getDoc(ref);
  if (!snap.exists()) {
    // First person to log in with a given account gets 'finance' by default.
    // Promote an account to 'owner' manually in the Firestore console (users/{uid} -> role: "owner").
    await setDoc(ref, { email: user.email, role: "finance", createdAt: serverTimestamp() });
    return { email: user.email, role: "finance" };
  }
  return snap.data();
}

export function subscribeUserDoc(uid, callback) {
  return onSnapshot(doc(db, "users", uid), (snap) => {
    callback(snap.exists() ? snap.data() : null);
  });
}
