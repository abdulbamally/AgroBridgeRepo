import { getAuth } from "firebase/auth";
import { getFirestore, doc, getDoc } from "firebase/firestore";
import { app } from "../context/AuthContext";

export async function getAccountTypeForUser(uid: string): Promise<string | null> {
  const db = getFirestore(app);
  const userDoc = await getDoc(doc(db, "users", uid));
  if (userDoc.exists()) {
    return userDoc.data().accountType || null;
  } 
  return null;
}
