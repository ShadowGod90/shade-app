import { db } from "../firebaseConfig";
import {
  doc, setDoc, getDoc, getDocs, addDoc, updateDoc, deleteDoc, deleteField,
  collection, query, where, orderBy, limit, onSnapshot, serverTimestamp,
  arrayUnion, arrayRemove, writeBatch,
} from "firebase/firestore";

export const lower = (s) => (s || "").trim().toLowerCase();

function clean(obj) {
  const out = {};
  Object.keys(obj).forEach((k) => {
    if (obj[k] !== undefined) out[k] = obj[k];
  });
  return out;
}

function previewOf(m) {
  if (m.type === "image") return "📷 عکس";
  if (m.type === "location") return "📍 موقعیت مکانی";
  return m.text || "";
}

// ---------- users ----------

export async function saveProfile(uid, { username, bio, avatar }) {
  const name = (username || "").trim();
  const key = lower(name);
  if (!key) throw new Error("empty-username");
  const nameRef = doc(db, "usernames", key);
  const nameSnap = await getDoc(nameRef);
  if (nameSnap.exists() && nameSnap.data().uid !== uid) throw new Error("username-taken");
  const userRef = doc(db, "users", uid);
  const oldSnap = await getDoc(userRef);
  const batch = writeBatch(db);
  if (oldSnap.exists()) {
    const oldKey = oldSnap.data().usernameLower;
    if (oldKey && oldKey !== key) batch.delete(doc(db, "usernames", oldKey));
  }
  batch.set(nameRef, { uid });
  batch.set(
    userRef,
    { username: name, usernameLower: key, bio: bio || "", avatar: avatar || "", updatedAt: serverTimestamp() },
    { merge: true }
  );
  await batch.commit();
}

export async function getUser(uid) {
  const snap = await getDoc(doc(db, "users", uid));
  return snap.exists() ? { uid, ...snap.data() } : null;
}

export async function searchUsers(text, myUid) {
  const key = lower(text);
  if (!key) return [];
  const q = query(
    collection(db, "users"),
    where("usernameLower", ">=", key),
    where("usernameLower", "<=", key + "\uf8ff"),
    limit(20)
  );
  const snap = await getDocs(q);
  return snap.docs.filter((d) => d.id !== myUid).map((d) => ({ uid: d.id, ...d.data() }));
}

// ---------- chats ----------

export const directChatId = (a, b) => [a, b].sort().join("_");

export async function openDirectChat(myUid, otherUid) {
  const id = directChatId(myUid, otherUid);
  const ref = doc(db, "chats", id);
  const snap = await getDoc(ref);
  if (!snap.exists()) {
    await setDoc(ref, {
      type: "direct",
      members: [myUid, otherUid],
      createdAt: serverTimestamp(),
      lastMessage: "",
      lastAt: serverTimestamp(),
    });
  }
  return id;
}

export async function createRoom(myUid, { type, name, memberUids, isPublic }) {
  const members = Array.from(new Set([myUid, ...(memberUids || [])]));
  const ref = await addDoc(collection(db, "chats"), {
    type,
    name: name.trim(),
    nameLower: lower(name),
    members,
    owner: myUid,
    isPublic: !!isPublic,
    createdAt: serverTimestamp(),
    lastMessage: "",
    lastAt: serverTimestamp(),
  });
  return ref.id;
}

export function subscribeChats(uid, cb) {
  const q = query(collection(db, "chats"), where("members", "array-contains", uid));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      list.sort((a, b) => ((b.lastAt && b.lastAt.seconds) || 0) - ((a.lastAt && a.lastAt.seconds) || 0));
      cb(list);
    },
    () => cb([])
  );
}

export async function searchRooms(text) {
  const key = lower(text);
  if (!key) return [];
  const q = query(
    collection(db, "chats"),
    where("nameLower", ">=", key),
    where("nameLower", "<=", key + "\uf8ff"),
    limit(30)
  );
  const snap = await getDocs(q);
  return snap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .filter((c) => c.type === "channel" && c.isPublic);
}

export const joinRoom = (chatId, uid) =>
  updateDoc(doc(db, "chats", chatId), { members: arrayUnion(uid) });

export const leaveRoom = (chatId, uid) =>
  updateDoc(doc(db, "chats", chatId), { members: arrayRemove(uid) });

// ---------- messages ----------

export function subscribeMessages(chatId, cb) {
  const q = query(collection(db, "chats", chatId, "messages"), orderBy("createdAt", "asc"));
  return onSnapshot(
    q,
    (snap) => cb(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
    () => cb([])
  );
}

export async function sendMessage(chatId, uid, data) {
  const msg = clean({ senderId: uid, type: "text", createdAt: serverTimestamp(), ...data });
  await addDoc(collection(db, "chats", chatId, "messages"), msg);
  await updateDoc(doc(db, "chats", chatId), {
    lastMessage: previewOf(msg),
    lastAt: serverTimestamp(),
    lastSender: uid,
  });
}

export const setReaction = (chatId, msgId, uid, emoji) =>
  updateDoc(doc(db, "chats", chatId, "messages", msgId), {
    ["reactions." + uid]: emoji ? emoji : deleteField(),
  });

export const setPinned = (chatId, msgId, pinned) =>
  updateDoc(doc(db, "chats", chatId, "messages", msgId), { pinned: !!pinned });

export const deleteMessage = (chatId, msgId) =>
  deleteDoc(doc(db, "chats", chatId, "messages", msgId));

export async function clearHistory(chatId) {
  const snap = await getDocs(collection(db, "chats", chatId, "messages"));
  let batch = writeBatch(db);
  let n = 0;
  for (const d of snap.docs) {
    batch.delete(d.ref);
    n += 1;
    if (n % 400 === 0) {
      await batch.commit();
      batch = writeBatch(db);
    }
  }
  await batch.commit();
  await updateDoc(doc(db, "chats", chatId), { lastMessage: "" });
}

// ---------- blocking ----------

export function subscribeBlocked(uid, cb) {
  return onSnapshot(
    collection(db, "users", uid, "blocked"),
    (snap) => cb(snap.docs.map((d) => d.id)),
    () => cb([])
  );
}

export const blockUser = (uid, otherUid) =>
  setDoc(doc(db, "users", uid, "blocked", otherUid), { at: serverTimestamp() });

export const unblockUser = (uid, otherUid) =>
  deleteDoc(doc(db, "users", uid, "blocked", otherUid));
