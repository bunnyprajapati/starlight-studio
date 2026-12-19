/* ==========================================================================
   STARLIGHT STUDIO — FIREBASE RTDB SHAREABLE MAGIC LINKS (?id=...)
   Works 100% on Firebase Spark (Free) Plan by storing compact WebP/JPEG data
   ========================================================================== */

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import {
  getDatabase,
  ref,
  push,
  set,
  get,
  serverTimestamp,
  increment
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-database.js";
import { firebaseConfig, isFirebaseConfigured } from "./firebase-config.js";

const shareBtn = document.getElementById("shareBtn");
const shareModal = document.getElementById("shareModal");
const shareBackdrop = document.getElementById("shareBackdrop");
const shareCloseBtn = document.getElementById("shareCloseBtn");
const shareUrlInput = document.getElementById("shareUrlInput");
const shareCopyBtn = document.getElementById("shareCopyBtn");

const MAX_DATA_URL_LEN = 300000;

function toast(msg) {
  window.StarlightBridge?.showToast?.(msg);
}

function openModal(url) {
  if (!shareModal || !shareUrlInput) return;
  shareUrlInput.value = url;
  shareModal.hidden = false;
}

function closeModal() {
  if (shareModal) shareModal.hidden = true;
}

function compressPhoto(img) {
  const nw = img.naturalWidth || img.width;
  const nh = img.naturalHeight || img.height;
  const maxSides = [460, 380, 300, 240];

  // Try WebP first (keeps transparent PNG cutouts crisp & tiny)
  for (const maxSide of maxSides) {
    const scale = Math.min(1, maxSide / Math.max(nw, nh));
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(nw * scale));
    c.height = Math.max(1, Math.round(nh * scale));
    const g = c.getContext("2d");
    g.clearRect(0, 0, c.width, c.height);
    g.drawImage(img, 0, 0, c.width, c.height);

    for (const q of [0.84, 0.72, 0.58]) {
      const url = c.toDataURL("image/webp", q);
      if (url.startsWith("data:image/webp;base64,") && url.length <= MAX_DATA_URL_LEN) {
        return url;
      }
    }
  }

  // Fallback JPEG on matching #030305 obsidian background (blends invisibly)
  for (const maxSide of maxSides) {
    const scale = Math.min(1, maxSide / Math.max(nw, nh));
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(nw * scale));
    c.height = Math.max(1, Math.round(nh * scale));
    const g = c.getContext("2d");
    g.fillStyle = "#030305";
    g.fillRect(0, 0, c.width, c.height);
    g.drawImage(img, 0, 0, c.width, c.height);

    for (const q of [0.8, 0.68, 0.55]) {
      const url = c.toDataURL("image/jpeg", q);
      if (url.length <= MAX_DATA_URL_LEN) return url;
    }
  }

  return null;
}

if (!isFirebaseConfigured()) {
  console.warn("[Starlight Share] Add your real Firebase config to firebase-config.js.");
  shareBtn?.addEventListener("click", () => toast("Add firebase-config.js first"));
} else {
  const app = initializeApp(firebaseConfig);
  const db = getDatabase(app);

  shareCloseBtn?.addEventListener("click", closeModal);
  shareBackdrop?.addEventListener("click", closeModal);

  shareCopyBtn?.addEventListener("click", async () => {
    const url = shareUrlInput?.value || "";
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      toast("Share link copied!");
    } catch {
      shareUrlInput.select();
      document.execCommand("copy");
      toast("Share link copied!");
    }
  });

  shareBtn?.addEventListener("click", async () => {
    const source = window.StarlightBridge?.getShareSource?.();
    if (!source || !source.img) {
      toast("Upload a photo first");
      return;
    }

    const compressed = compressPhoto(source.img);
    if (!compressed) {
      toast("Image too large to share");
      return;
    }

    const prevHtml = shareBtn.innerHTML;
    shareBtn.disabled = true;
    shareBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i><span class="hide-sm">Saving</span>';

    try {
      const newRef = push(ref(db, "starlight/shares"));
      await set(newRef, {
        image: compressed,
        style: source.style === "dots" ? "dots" : "ascii",
        trueColor: Boolean(source.trueColor),
        detailIdx: Math.min(2, Math.max(0, Math.floor(Number(source.detailIdx) || 0))),
        createdAt: serverTimestamp()
      });

      set(ref(db, "starlight/stats/sharesCreated"), increment(1)).catch(() => {});

      const shareUrl = `${window.location.origin}${window.location.pathname}?id=${newRef.key}`;
      openModal(shareUrl);
      toast("Magic link created!");
    } catch (err) {
      console.error("[Starlight Share] Save failed:", err);
      toast("Share failed — check RTDB Rules");
    } finally {
      shareBtn.disabled = false;
      shareBtn.innerHTML = prevHtml;
    }
  });

  // Auto-load shared portrait if URL has ?id=...
  const shareId = new URLSearchParams(window.location.search).get("id");
  if (shareId && /^[A-Za-z0-9_-]{6,64}$/.test(shareId)) {
    toast("Loading shared portrait...");
    get(ref(db, `starlight/shares/${shareId}`))
      .then((snap) => {
        if (!snap.exists()) {
          toast("Shared link not found");
          return;
        }
        window.StarlightBridge?.loadShared?.(snap.val());
      })
      .catch(() => {
        toast("Could not load shared link");
      });
  }
}