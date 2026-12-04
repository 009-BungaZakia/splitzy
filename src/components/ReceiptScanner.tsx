
"use client";

import { useState } from "react";
import Tesseract from "tesseract.js";

type ReceiptScannerProps = {
  onTextExtracted: (text: string) => void;
};

export default function ReceiptScanner({
  onTextExtracted,
}: ReceiptScannerProps) {
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState("");
  const [ocrText, setOcrText] = useState("");

function handleTextExtracted(text: string) {
  setOcrText(text);
}

  async function handleUpload(
    event: React.ChangeEvent<HTMLInputElement>
  ) {
    const file = event.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError("File harus berupa gambar.");
      return;
    }

    setLoading(true);
    setError("");
    setProgress(0);

    try {
      const result = await Tesseract.recognize(file, "ind", {
        logger: (message) => {
          if (message.status === "recognizing text") {
            setProgress(Math.round(message.progress * 100));
          }
        },
      });

      onTextExtracted(result.data.text);
    } catch (err) {
      console.error(err);
      setError("Gagal membaca struk. Coba gunakan foto yang lebih jelas.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="rounded-2xl border border-dashed border-gray-300 p-6 text-center">
      <h3 className="text-lg font-semibold">Scan struk belanja</h3>

      <p className="mt-2 text-sm text-gray-500">
        Upload foto struk untuk membaca daftar item dan harganya.
      </p>

      <input
        type="file"
        accept="image/*"
        onChange={handleUpload}
        disabled={loading}
        className="mt-4 block w-full text-sm"
      />

      {loading && (
        <div className="mt-4">
          <p className="text-sm">Sedang membaca struk... {progress}%</p>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-gray-200">
            <div
              className="h-full bg-blue-600 transition-all"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      )}

      {error && (
        <p className="mt-3 text-sm text-red-600">{error}</p>
      )}
    </div>
  );
}
