import { useState } from "react";
import { auth, generateGiftLink } from "../../lib/firebase";
import Guide from "../../shared/Guide";

export default function ShareLink() {
  const [generatedUrl, setGeneratedUrl] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState("");

  const handleGenerate = async () => {
    setError("");
    setIsGenerating(true);

    try {
      const url = await generateGiftLink({ userId: auth.currentUser?.uid });
      setGeneratedUrl(url);
    } catch (err) {
      console.error("Generation failed:", err);
      const message = err?.message || "Failed to generate gift link.";
      setError(message);
      alert(message);
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <section className="flex justify-center items-center flex-col space-y-10">
      <Guide topic="share" />

      <button
        type="button"
        onClick={handleGenerate}
        disabled={isGenerating}
        className="vg-btn-primary text-white font-semibold px-6 py-3 rounded-2xl disabled:opacity-60"
      >
        {isGenerating ? "Generating..." : "Generate Url"}
      </button>

      {error && <p className="text-error text-sm">{error}</p>}

      {generatedUrl && (
        <a href={generatedUrl} target="_blank" rel="noreferrer">
          {generatedUrl}
        </a>
      )}
    </section>
  );
}
