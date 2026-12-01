import { useEffect, useRef, useState } from "react";

export default function LoveCard({
  index,
  mode = "edit",
  imageUrl = null,
  messageText = "",
  onImageFileChange,
  onMessageChange,
  onFlip,
}) {
  const fileInputRef = useRef(null);
  const blobUrlRef = useRef(null);

  const [localPreview, setLocalPreview] = useState(null);
  const [side, setSide] = useState("front");

  const displayedImage = localPreview ?? imageUrl;

  useEffect(() => {
    return () => {
      if (blobUrlRef.current) {
        URL.revokeObjectURL(blobUrlRef.current);
      }
    };
  }, []);

  const handleFlip = () => {
    if (mode === "edit" && !displayedImage) {
      fileInputRef.current?.click();
      return;
    }

    setSide((prev) => {
      const next = prev === "front" ? "back" : "front";
      onFlip?.(index, next);
      return next;
    });
  };

  const handleFileChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (blobUrlRef.current) {
      URL.revokeObjectURL(blobUrlRef.current);
    }

    const preview = URL.createObjectURL(file);
    blobUrlRef.current = preview;
    setLocalPreview(preview);
    onImageFileChange?.(index, file);
  };

  const handleReplaceImage = (event) => {
    event.stopPropagation();
    fileInputRef.current?.click();
  };

  return (
    <div className="relative w-full h-72 [perspective:1200px]">
      <div
        className={`absolute inset-0 transition-transform duration-700 [transform-style:preserve-3d] ${
          side === "back" ? "[transform:rotateY(180deg)]" : ""
        }`}
      >
        {/* Front — Image */}
        <div className="absolute inset-0 rounded-2xl shadow-2xl bg-surface-glass backdrop-blur-xl [backface-visibility:hidden]">
          <div
            onClick={handleFlip}
            className="w-full h-full flex items-center justify-center cursor-pointer"
          >
            {displayedImage ? (
              <img
                src={displayedImage}
                alt="Love memory"
                className="w-full h-full object-cover rounded-2xl"
              />
            ) : (
              <p className="text-black text-center px-6">
                Click to upload a memory ❤️
              </p>
            )}
          </div>

          {mode === "edit" && displayedImage && side === "front" && (
            <button
              type="button"
              onClick={handleReplaceImage}
              className="absolute bottom-3 right-3 bg-white/80 backdrop-blur text-sm px-3 py-1 rounded-lg shadow hover:bg-white"
            >
              Replace
            </button>
          )}

          {mode === "edit" && (
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*,gif"
              hidden
              onChange={handleFileChange}
            />
          )}
        </div>

        {/* Back — Story / Caption */}
        <div
          className="absolute inset-0 rounded-2xl shadow-2xl bg-surface-glass backdrop-blur-xl p-8 flex items-center cursor-pointer [transform:rotateY(180deg)] [backface-visibility:hidden]"
          onClick={handleFlip}
        >
          {mode === "edit" ? (
            <textarea
              placeholder="Write the story behind this memory..."
              value={messageText}
              onClick={(event) => event.stopPropagation()}
              onChange={(event) => onMessageChange?.(index, event.target.value)}
              className="w-full h-full resize-none bg-white/70 rounded-xl p-3 text-black focus:outline-none"
            />
          ) : (
            <p className="w-full h-full bg-white/70 rounded-xl p-3 text-black whitespace-pre-wrap">
              {messageText || "No story added yet."}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
