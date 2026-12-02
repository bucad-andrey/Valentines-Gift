import { useEffect, useState } from "react";
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signOut,
} from "firebase/auth";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
} from "firebase/firestore";
import { nanoid } from "nanoid";

// ============================================================================
// Firebase SDK Initialization
// ============================================================================

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_APIKEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTHDOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECTID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGEBUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MSID,
  appId: import.meta.env.VITE_FIREBASE_APPID,
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENTID,
};

const app = initializeApp(firebaseConfig);

export const db = getFirestore(app);
export const auth = getAuth(app);
export const analytics = firebaseConfig.measurementId ? getAnalytics(app) : null;
export const googleProvider = new GoogleAuthProvider();

// ============================================================================
// Auth State & Sender Profile
// ============================================================================

export function useAuthState() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  return { user, loading };
}

export async function ensureSenderProfile(user, extra = {}) {
  if (!user?.uid) return;

  const userRef = doc(db, "Senders", user.uid);
  const snapshot = await getDoc(userRef);
  const trimmedUsername =
    typeof extra?.username === "string" ? extra.username.trim() : "";
  const resolvedUsername =
    trimmedUsername || (user.displayName ? user.displayName.trim() : "");

  if (!snapshot.exists()) {
    const payload = {
      uid: user.uid,
      email: user.email || "",
      createdAt: serverTimestamp(),
    };
    if (resolvedUsername) {
      payload.username = resolvedUsername;
    }
    await setDoc(userRef, payload);
    return;
  }

  // Merge username on existing profile only when missing so we never overwrite saved settings.
  const existing = snapshot.data() || {};
  if (resolvedUsername && !existing.username) {
    await setDoc(userRef, { username: resolvedUsername }, { merge: true });
  }
}

export async function fetchSenderProfile(userId) {
  if (!userId) return null;

  const userRef = doc(db, "Senders", userId);
  const snapshot = await getDoc(userRef);

  if (!snapshot.exists()) return null;
  const data = snapshot.data() || {};

  return {
    uid: data.uid || userId,
    email: data.email || "",
    username: typeof data.username === "string" ? data.username.trim() : "",
    giftOccasion:
      data.giftOccasion === "date" || data.giftOccasion === "birthday"
        ? data.giftOccasion
        : null,
  };
}

export async function saveSenderOccasion({ userId, occasion }) {
  if (!userId) throw new Error("Missing userId");
  if (occasion !== "date" && occasion !== "birthday") {
    throw new Error("Invalid gift occasion");
  }

  const userRef = doc(db, "Senders", userId);
  await setDoc(
    userRef,
    {
      uid: userId,
      giftOccasion: occasion,
      occasionUpdatedAt: serverTimestamp(),
    },
    { merge: true }
  );

  return occasion;
}

export async function fetchGiftReadiness(userId) {
  if (!userId) {
    return {
      hasLetter: false,
      memoryCount: 0,
      hasInvitation: false,
      hasPuzzle: false,
    };
  }

  const [letterResult, cardsResult, inviteResult, puzzleResult] =
    await Promise.allSettled([
      fetchMessage(userId),
      fetchLoveCards(userId),
      fetchInvitation(userId),
      fetchLatestPuzzleImages(userId),
    ]);

  const letterText =
    letterResult.status === "fulfilled" ? letterResult.value || "" : "";
  const cards =
    cardsResult.status === "fulfilled" && Array.isArray(cardsResult.value)
      ? cardsResult.value
      : [];
  const invitation =
    inviteResult.status === "fulfilled" ? inviteResult.value : null;
  const puzzles =
    puzzleResult.status === "fulfilled" && Array.isArray(puzzleResult.value)
      ? puzzleResult.value
      : [];

  return {
    hasLetter: letterText.trim().length > 0,
    memoryCount: cards.filter(
      (c) => (c?.value && c.value.trim().length > 0) || Boolean(c?.image)
    ).length,
    hasInvitation: Boolean(invitation),
    hasPuzzle: puzzles.length > 0,
  };
}

export async function signOutUser() {
  await signOut(auth);
}

// ============================================================================
// Cloudinary Media Upload
// ============================================================================

export async function uploadImageToCloudinary(file) {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("upload_preset", import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET);

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${import.meta.env.VITE_CLOUDINARY_CLOUD_NAME}/image/upload`,
    {
      method: "POST",
      body: formData,
    }
  );

  const data = await response.json();

  if (!response.ok || data.error) {
    throw new Error(data?.error?.message || "Cloudinary upload failed");
  }

  return data.secure_url;
}

// ============================================================================
// Letter (Senders/{uid}/message1/message)
// ============================================================================

export async function saveMessage({ userId, message }) {
  if (!userId) throw new Error("Missing userId");

  const docRef = doc(db, "Senders", userId, "message1", "message");

  await setDoc(
    docRef,
    {
      value: message,
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );

  return message;
}

export async function fetchMessage(userId) {
  if (!userId) {
    return localStorage.getItem("letterSent") || "";
  }

  try {
    const docRef = doc(db, "Senders", userId, "message1", "message");
    const snap = await getDoc(docRef);

    if (snap.exists()) {
      return snap.data()?.value || "";
    }

    return localStorage.getItem("letterSent") || "";
  } catch (error) {
    console.error("fetchMessage error:", error);
    return localStorage.getItem("letterSent") || "";
  }
}

export function subscribeToMessage(userId, onValue, onError) {
  const docRef = doc(db, "Senders", userId, "message1", "message");

  return onSnapshot(
    docRef,
    (snap) => {
      onValue(snap.exists() ? snap.data()?.value || "" : "");
    },
    (error) => {
      if (onError) onError(error);
    }
  );
}

// ============================================================================
// Picture Memories (Senders/{uid}/loveCards/card-{index})
// ============================================================================

export async function saveLoveCard({
  userId,
  cardId,
  message,
  imageFile = null,
}) {
  if (!userId) throw new Error("Missing userId");

  let uploadedImageURL = null;

  if (imageFile) {
    uploadedImageURL = await uploadImageToCloudinary(imageFile);
  }

  const docRef = doc(db, "Senders", userId, "loveCards", cardId);
  const payload = {
    value: message,
    updatedAt: serverTimestamp(),
  };

  // Preserve existing image URL when only the caption is updated.
  if (uploadedImageURL !== null) {
    payload.image = uploadedImageURL;
  }

  await setDoc(docRef, payload, { merge: true });
}

export async function fetchLoveCards(userId) {
  if (!userId) return [];

  const collectionRef = collection(db, "Senders", userId, "loveCards");
  const snapshot = await getDocs(collectionRef);

  const cards = [];
  snapshot.forEach((docSnap) => {
    const data = docSnap.data();
    cards.push({
      id: docSnap.id,
      value: data?.value || "",
      image: data?.image || null,
    });
  });

  return cards;
}

// ============================================================================
// Invitation & Receiver Response
//   Senders/{uid}/finalMessage/senderInvitation
//   Senders/{uid}/finalMessage/recieverResponse
// ============================================================================

export async function saveInvitation({
  userId,
  invitationType,
  when,
  whereImageFiles = [],
  existingWhereImages = [],
  selectedWhereIndex = null,
  dressCode = "",
  soundtrackUrl = "",
  message = "",
}) {
  if (!userId) throw new Error("Missing userId");

  // Upload new files while preserving existing URLs at unchanged slots.
  const uploadedWhereImages = await Promise.all(
    whereImageFiles.map(async (file, index) => {
      if (!file) return existingWhereImages?.[index] ?? null;
      return uploadImageToCloudinary(file);
    })
  );

  const docRef = doc(db, "Senders", userId, "finalMessage", "senderInvitation");
  const payload = {
    invitationType: invitationType || "",
    when: when || "",
    where: {
      selectedIndex:
        typeof selectedWhereIndex === "number" ? selectedWhereIndex : null,
      images: uploadedWhereImages,
    },
    dressCode: dressCode || "",
    soundtrackUrl: soundtrackUrl || "",
    message: message || "",
    createdAt: serverTimestamp(),
  };

  await setDoc(docRef, payload, { merge: true });
  return { id: docRef.id, ...payload };
}

export async function fetchInvitation(userId) {
  if (!userId) throw new Error("Missing userId");

  const docRef = doc(db, "Senders", userId, "finalMessage", "senderInvitation");
  const snap = await getDoc(docRef);

  if (!snap.exists()) return null;
  return { id: snap.id, ...snap.data() };
}

export async function saveReceiverResponse({ userId, attending, message }) {
  if (!userId) throw new Error("Missing userId");

  // Preserve stored document name ("recieverResponse") for backwards compatibility.
  const docRef = doc(db, "Senders", userId, "finalMessage", "recieverResponse");

  await setDoc(
    docRef,
    {
      receiverResponse: {
        attending: !!attending,
        message: message || "",
        createdAt: serverTimestamp(),
      },
    },
    { merge: true }
  );
}

// ============================================================================
// Shareable Gift Link (Senders/{uid}/generatedURL/{giftId})
// ============================================================================

const REQUIRED_GIFT_COLLECTIONS = ["message1", "loveCards", "finalMessage"];
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

export async function generateGiftLink({ userId }) {
  if (!userId) throw new Error("You must be signed in to generate a link.");

  const basePath = `Senders/${userId}`;

  for (const page of REQUIRED_GIFT_COLLECTIONS) {
    const snap = await getDocs(collection(db, basePath, page));
    if (snap.empty) {
      throw new Error(`Missing ${page} data`);
    }
  }

  const giftId = nanoid(10);
  const expiresAt = Date.now() + SEVEN_DAYS_MS;

  await setDoc(doc(db, "Senders", userId, "generatedURL", giftId), {
    senderEmail: userId,
    createdAt: serverTimestamp(),
    expiresAt,
    refs: { basePath },
    response: null,
    analytics: {
      openedCount: 0,
      firstOpenedAt: null,
      lastOpenedAt: null,
    },
  });

  return `${window.location.origin}/love/${userId}`;
}

// ============================================================================
// Puzzle Media (Senders/{uid}/game/puzzle/puzzlePictures/{imageId})
// ============================================================================

export async function uploadPuzzleImage({ userId, imageFile }) {
  if (!userId) throw new Error("Missing userId");

  const uploadedUrl = await uploadImageToCloudinary(imageFile);
  const collectionRef = collection(
    db,
    "Senders",
    userId,
    "game",
    "puzzle",
    "puzzlePictures"
  );

  await addDoc(collectionRef, {
    imageUrl: uploadedUrl,
    fileName: imageFile.name,
    fileSize: imageFile.size,
    uploadedAt: serverTimestamp(),
  });

  return uploadedUrl;
}

export async function fetchLatestPuzzleImages(userId) {
  if (!userId) return [];

  const collectionRef = collection(
    db,
    "Senders",
    userId,
    "game",
    "puzzle",
    "puzzlePictures"
  );
  const q = query(collectionRef, orderBy("uploadedAt", "desc"));
  const snapshot = await getDocs(q);

  return snapshot.docs.map((docSnap) => ({
    id: docSnap.id,
    ...docSnap.data(),
  }));
}

export async function cleanupOldPuzzleImages(userId, keepCount = 3) {
  if (!userId) return;

  const collectionRef = collection(
    db,
    "Senders",
    userId,
    "game",
    "puzzle",
    "puzzlePictures"
  );
  const q = query(collectionRef, orderBy("uploadedAt", "desc"));
  const snapshot = await getDocs(q);

  if (snapshot.docs.length <= keepCount) return;

  const oldDocs = snapshot.docs.slice(keepCount);
  await Promise.all(
    oldDocs.map((oldDoc) =>
      deleteDoc(
        doc(db, "Senders", userId, "game", "puzzle", "puzzlePictures", oldDoc.id)
      )
    )
  );
}
