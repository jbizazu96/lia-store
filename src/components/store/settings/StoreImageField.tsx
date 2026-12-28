"use client";

import Image from "next/image";
import {useRef, useState} from "react";
import {AlertCircle, Camera, CheckCircle2, LoaderCircle, Store} from "lucide-react";
import {focusRing} from "@/components/store/StoreFormFields";
import {storeImageService} from "@/services/store/storeImageService";
import {storeWorkspaceClientService, type StoreWorkspaceStore} from "@/services/store/storeWorkspaceClientService";

interface StoreImageFieldProps {
  field: "logo" | "banner";
  label: string;
  hint: string;
  store: StoreWorkspaceStore;
  /** Receives only the image fields, so unsaved text is kept. */
  onReady: (values: Partial<StoreWorkspaceStore>) => void;
}

type UploadState = {status: "idle" | "uploading" | "processing" | "failed" | "ready"; progress: number; error?: string; file?: File};
const IDLE_UPLOAD: UploadState = {status: "idle", progress: 0};

/** Logo or cover photo. It saves by itself as soon as it is processed. */
export function StoreImageField({field, label, hint, store, onReady}: StoreImageFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [temporaryUrl, setTemporaryUrl] = useState<string | null>(null);
  const [upload, setUpload] = useState<UploadState>(IDLE_UPLOAD);
  const isLogo = field === "logo";
  const savedUrl = isLogo ? store.logoUrl : store.bannerUrl;
  const shownUrl = temporaryUrl ?? savedUrl;
  const busy = upload.status === "uploading" || upload.status === "processing";

  const uploadImage = async (file: File) => {
    const previewUrl = URL.createObjectURL(file);
    setTemporaryUrl(previewUrl);
    setUpload({status: "uploading", progress: 0, file});

    try {
      const {imageId} = await storeImageService.uploadOriginalImage({
        storeId: store.id,
        field,
        file,
        onProgress: (progress) => setUpload({status: "uploading", progress, file}),
      });
      setUpload({status: "processing", progress: 100, file});

      for (let attempt = 0; attempt < 12; attempt += 1) {
        await new Promise((resolve) => window.setTimeout(resolve, Math.min(1_000 * Math.pow(1.5, attempt), 5_000)));
        const {store: latest} = await storeWorkspaceClientService.getSettings(true);
        if ((isLogo ? latest.logoImageId : latest.bannerImageId) !== imageId) continue;
        const status = isLogo ? latest.logoImageStatus : latest.bannerImageStatus;
        if (status === "failed") throw new Error("LIA could not process this image. Please try another image.");
        if (status === "ready") {
          onReady(isLogo
            ? {logoUrl: latest.logoUrl, logoImageId: latest.logoImageId, logoImageStatus: latest.logoImageStatus}
            : {bannerUrl: latest.bannerUrl, bannerImageId: latest.bannerImageId, bannerImageStatus: latest.bannerImageStatus});
          setUpload({status: "ready", progress: 100});
          window.setTimeout(() => setUpload((current) => current.status === "ready" ? IDLE_UPLOAD : current), 3_000);
          return;
        }
      }
      throw new Error("Image processing is taking longer than expected. Retry to check again.");
    } catch (error) {
      setUpload({status: "failed", progress: 0, file, error: error instanceof Error ? error.message : "Image upload failed."});
    } finally {
      setTemporaryUrl(null);
      URL.revokeObjectURL(previewUrl);
    }
  };

  const {status, file} = upload;

  return (
    <div className={isLogo ? "flex items-center gap-4" : ""}>
      <div className={`relative shrink-0 overflow-hidden border border-slate-200 bg-slate-100 ${isLogo ? "h-20 w-20 rounded-2xl" : "aspect-[5/2] w-full rounded-xl sm:aspect-[7/2]"}`}>
        {shownUrl
          ? <Image src={shownUrl} alt={label} fill sizes={isLogo ? "80px" : "(max-width: 768px) 100vw, 900px"} className="object-cover" />
          : <span className="flex h-full items-center justify-center text-slate-300">{isLogo ? <Store aria-hidden="true" className="h-8 w-8" /> : <Camera aria-hidden="true" className="h-10 w-10" />}</span>}
        {busy && <span className="absolute inset-0 flex items-center justify-center bg-slate-900/40 text-white"><LoaderCircle aria-hidden="true" className="h-6 w-6 animate-spin" /></span>}
      </div>
      <div className={isLogo ? "min-w-0 flex-1" : "mt-3 flex flex-wrap items-center justify-between gap-3"}>
        <div>
          <p className="text-sm font-medium text-slate-900">{label}</p>
          <p role="status" className={`mt-0.5 text-sm ${status === "failed" ? "font-medium text-red-700" : status === "ready" ? "font-medium text-green-700" : "text-slate-500"}`}>
            {status === "failed" && <AlertCircle aria-hidden="true" className="mr-1 inline h-4 w-4 align-text-bottom" />}
            {status === "ready" && <CheckCircle2 aria-hidden="true" className="mr-1 inline h-4 w-4 align-text-bottom" />}
            {status === "uploading" ? `Uploading ${upload.progress}%` : status === "processing" ? "Preparing your photo…" : status === "ready" ? "Photo saved" : status === "failed" ? upload.error : hint}
          </p>
        </div>
        <div className={`flex gap-2 ${isLogo ? "mt-2" : ""}`}>
          {status === "failed" && file && <button type="button" onClick={() => void uploadImage(file)} className={`h-10 rounded-xl bg-orange-600 px-4 text-sm font-semibold text-white hover:bg-orange-700 ${focusRing}`}>Try again</button>}
          <button type="button" disabled={busy} onClick={() => inputRef.current?.click()} aria-label={`Change ${label.toLowerCase()}`} className={`h-10 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-50 ${focusRing}`}>{savedUrl ? "Change" : "Add photo"}</button>
        </div>
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/avif,image/heic,image/heif"
          className="hidden"
          onChange={(event) => {
            const selected = event.target.files?.[0];
            event.target.value = "";
            if (selected) void uploadImage(selected);
          }}
        />
      </div>
    </div>
  );
}
