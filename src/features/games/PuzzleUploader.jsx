import { useState } from "react";
import {
  auth,
  cleanupOldPuzzleImages,
  uploadPuzzleImage,
} from "../../lib/firebase";

const STORAGE_KEY = "puzzleUploaderDraft";
const ALLOWED_TYPES = ["image/png", "image/jpeg", "image/webp"];
const MAX_FILE_SIZE = 5 * 1024 * 1024;

function savePuzzleDraft(payload) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch (error) {
    console.error("[PuzzleUploader] draft save error:", error);
  }
}

function getPuzzleDraft() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (error) {
    console.error("[PuzzleUploader] draft restore error:", error);
    return null;
  }
}

function clearPuzzleDraft() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch (error) {
    console.error("[PuzzleUploader] draft clear error:", error);
  }
}

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
  });
}

function usePuzzleUploader(userId) {
  const [imageFile, setImageFile] = useState(null);
  const [preview, setPreview] = useState(() => getPuzzleDraft()?.preview || "");
  const [uploadedUrl, setUploadedUrl] = useState(
    () => getPuzzleDraft()?.uploadedUrl || ""
  );
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState("");
  const [savedNotice, setSavedNotice] = useState(false);

  const handleImageChange = async (event) => {
    try {
      setError("");
      setSavedNotice(false);

      const file = event.target.files?.[0];
      if (!file) return;

      if (!ALLOWED_TYPES.includes(file.type)) {
        throw new Error("Unsupported image type.");
      }

      if (file.size > MAX_FILE_SIZE) {
        throw new Error("Image exceeds 5MB limit.");
      }

      const base64 = await fileToBase64(file);
      setImageFile(file);
      setPreview(base64);

      savePuzzleDraft({
        preview: base64,
        uploadedUrl: "",
      });
    } catch (err) {
      console.error("[PuzzleUploader] image selection error:", err);
      setError(err?.message || "Failed to read image.");
    }
  };

  const handleSave = async () => {
    try {
      const resolvedUserId = userId || auth.currentUser?.uid;
      if (!resolvedUserId) {
        throw new Error("You must be signed in to upload a puzzle photo.");
      }

      if (!imageFile) {
        throw new Error("No image selected");
      }

      setError("");
      setSavedNotice(false);
      setIsUploading(true);

      const cloudinaryUrl = await uploadPuzzleImage({
        userId: resolvedUserId,
        imageFile,
      });

      await cleanupOldPuzzleImages(resolvedUserId);

      setUploadedUrl(cloudinaryUrl);
      setSavedNotice(true);
      savePuzzleDraft({
        preview: cloudinaryUrl,
        uploadedUrl: cloudinaryUrl,
      });
    } catch (err) {
      console.error("[PuzzleUploader] upload error:", err);
      setError(err?.message || "Upload failed.");
    } finally {
      setIsUploading(false);
    }
  };

  const handleRemove = () => {
    setImageFile(null);
    setPreview("");
    setUploadedUrl("");
    setError("");
    setSavedNotice(false);
    clearPuzzleDraft();
  };

  return {
    preview,
    uploadedUrl,
    isUploading,
    error,
    savedNotice,
    handleImageChange,
    handleSave,
    handleRemove,
  };
}

export default function PuzzleUploader({ userId }) {
  const {
    preview,
    isUploading,
    error,
    savedNotice,
    handleImageChange,
    handleSave,
    handleRemove,
  } = usePuzzleUploader(userId);

  return (
    <section className="flex justify-center items-center">
      <div className="flex flex-col gap-4 p-4 rounded-2xl border w-full max-w-lg">
        <input
          type="file"
          accept="image/png,image/jpeg,image/webp"
          onChange={handleImageChange}
        />

        {preview && (
          <div className="w-full">
            <img
              src={preview}
              alt="Puzzle Preview"
              className="w-full max-w-md rounded-2xl border object-cover"
            />
          </div>
        )}

        {error && <p className="text-red-500 text-sm">{error}</p>}
        {savedNotice && (
          <p className="text-green-600 text-sm">Puzzle photo uploaded!</p>
        )}

        <div className="flex gap-2">
          <button
            type="button"
            onClick={handleSave}
            disabled={isUploading}
            className="px-4 py-2 rounded-xl bg-black text-white disabled:opacity-50"
          >
            {isUploading ? "Uploading..." : "Save"}
          </button>

          <button
            type="button"
            onClick={handleRemove}
            className="px-4 py-2 rounded-xl border"
          >
            Remove
          </button>
        </div>
      </div>
    </section>
  );
}
