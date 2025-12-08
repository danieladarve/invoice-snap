"use client";

import { useCallback, useEffect, useState } from "react";
import { useDropzone } from "react-dropzone";
import { compressImage, blobToBase64 } from "@/lib/image";
import { CameraCapture } from "./CameraCapture";

interface UploadZoneProps {
  onUpload: (base64: string, mimeType: string, preview: string) => void;
  isLoading: boolean;
  disabled?: boolean;
}

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB
const ACCEPTED = {
  "image/*": [".png", ".jpg", ".jpeg", ".webp", ".heic"],
};

export function UploadZone({ onUpload, isLoading, disabled = false }: UploadZoneProps) {
  const [preview, setPreview] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [hasCamera, setHasCamera] = useState(false);
  const [showCamera, setShowCamera] = useState(false);

  useEffect(() => {
    if (typeof navigator !== "undefined" && navigator.mediaDevices?.enumerateDevices) {
      navigator.mediaDevices.enumerateDevices().then((devices) => {
        setHasCamera(devices.some((d) => d.kind === "videoinput"));
      });
    }
  }, []);

  const processBlob = useCallback(
    async (blob: Blob) => {
      setError(null);
      try {
        const file = new File([blob], "capture.jpg", { type: blob.type });
        const compressed = await compressImage(file);
        const base64 = await blobToBase64(compressed);
        const previewUrl = URL.createObjectURL(blob);
        setPreview(previewUrl);
        onUpload(base64, "image/jpeg", previewUrl);
      } catch {
        setError("Failed to process image. Please try again.");
      }
    },
    [onUpload]
  );

  const processFile = useCallback(
    async (file: File) => {
      setError(null);

      if (file.size > MAX_FILE_SIZE) {
        setError("File is too large. Maximum size is 10 MB.");
        return;
      }

      try {
        const compressed = await compressImage(file);
        const base64 = await blobToBase64(compressed);
        const previewUrl = URL.createObjectURL(file);
        setPreview(previewUrl);
        onUpload(base64, "image/jpeg", previewUrl);
      } catch {
        setError("Failed to process image. Please try another file.");
      }
    },
    [onUpload]
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    accept: ACCEPTED,
    maxFiles: 1,
    onDrop: (accepted) => {
      if (accepted.length > 0) {
        processFile(accepted[0]);
      }
    },
    onDropRejected: () => {
      setError("Invalid file type. Please upload an image (PNG, JPG, WebP, or HEIC).");
    },
    disabled: isLoading || disabled,
  });

  const handleCameraCapture = useCallback(
    (blob: Blob) => {
      setShowCamera(false);
      processBlob(blob);
    },
    [processBlob]
  );

  return (
    <div className="space-y-4">
      <div
        {...getRootProps()}
        className={`
          relative flex min-h-[200px] cursor-pointer flex-col items-center justify-center
          rounded-xl border-2 border-dashed p-8 transition-colors
          ${isDragActive
            ? "border-blue-500 bg-blue-50 dark:bg-blue-950"
            : "border-zinc-300 hover:border-zinc-400 dark:border-zinc-700 dark:hover:border-zinc-600"
          }
          ${isLoading || disabled ? "pointer-events-none opacity-50" : ""}
        `}
      >
        <input {...getInputProps()} />

        {isLoading ? (
          <div className="flex flex-col items-center gap-3">
            <div className="h-10 w-10 animate-spin rounded-full border-4 border-zinc-200 border-t-blue-500" />
            <p className="text-sm text-zinc-500">Extracting invoice data...</p>
          </div>
        ) : preview ? (
          <div className="flex flex-col items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={preview}
              alt="Uploaded receipt"
              className="max-h-40 rounded-lg object-contain"
            />
            <p className="text-sm text-zinc-500">
              Drop a new image to replace
            </p>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-3 text-center">
            <svg
              className="h-12 w-12 text-zinc-400"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.5}
                d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
              />
            </svg>
            <div>
              <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
                Drop a receipt or invoice image here
              </p>
              <p className="text-xs text-zinc-500">
                PNG, JPG, WebP, or HEIC up to 10 MB
              </p>
            </div>
          </div>
        )}
      </div>

      {hasCamera && (
        <button
          type="button"
          onClick={() => setShowCamera(true)}
          disabled={isLoading || disabled}
          className="w-full rounded-lg bg-zinc-900 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-zinc-800 disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
        >
          Use Camera
        </button>
      )}

      {disabled && (
        <p className="text-center text-sm text-amber-600 dark:text-amber-400">
          Connect to an AI provider above before uploading
        </p>
      )}

      {showCamera && (
        <CameraCapture
          onCapture={handleCameraCapture}
          onClose={() => setShowCamera(false)}
        />
      )}

      {error && (
        <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
      )}
    </div>
  );
}
