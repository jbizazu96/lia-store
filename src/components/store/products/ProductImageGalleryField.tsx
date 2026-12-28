"use client";

/*
|--------------------------------------------------------------------------
| Product Image Gallery Field
|--------------------------------------------------------------------------
|
| The two customer-facing photos. The front photo is used across the
| marketplace; the back photo appears only on the product details page.
|
| A saved front photo can be replaced but not removed, because every product
| needs one. This component contains no Firestore or Storage logic.
|
*/

import {useState, type DragEvent} from "react";
import Image from "next/image";
import {ImagePlus, RefreshCw, RotateCcw, Trash2} from "lucide-react";
import {useStoreWording} from "@/hooks/useStoreWording";
import type {ProductGalleryImageSelection, ProductImageRole} from "@/types/productForm";
import {FieldError} from "@/components/store/StoreFormFields";

interface ProductImageGalleryFieldProps {
  images: ProductGalleryImageSelection[];
  onChange: (images: ProductGalleryImageSelection[]) => void;
  disabled?: boolean;
  frontInputId: string;
  frontError?: string;
}

const ACCEPTED_IMAGE_TYPES = "image/jpeg,image/png,image/webp,image/avif,image/heic,image/heif";
const actionClass = "inline-flex min-h-10 items-center gap-1.5 rounded-lg px-2.5 text-sm font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-orange-500 disabled:opacity-50";

function releasePreview(url: string | undefined): void {
  /* Only temporary browser URLs are released, never saved photo URLs. */
  if (url?.startsWith("blob:")) URL.revokeObjectURL(url);
}

export function ProductImageGalleryField({images, onChange, disabled = false, frontInputId, frontError}: ProductImageGalleryFieldProps) {
  const wording = useStoreWording();
  const [dragRole, setDragRole] = useState<ProductImageRole | null>(null);
  const roles: Array<{role: ProductImageRole; title: string; description: string}> = [
    {role: "front", title: wording.frontImageTitle, description: "The main photo customers see."},
    {role: "back", title: wording.backImageTitle, description: wording.backImageDescription},
  ];

  const setRole = (role: ProductImageRole, next: ProductGalleryImageSelection | null) => {
    const others = images.filter((image) => image.role !== role);
    onChange(next ? [...others, next] : others);
  };

  const selectFile = (role: ProductImageRole, file: File | undefined) => {
    if (!file || disabled) return;
    const current = images.find((image) => image.role === role);
    const savedPreviewUrl = current?.savedPreviewUrl ?? (current?.existingImageId && !current.file ? current.previewUrl : undefined);
    releasePreview(current?.previewUrl);
    setRole(role, {
      role,
      existingImageId: current?.existingImageId ?? null,
      file,
      previewUrl: URL.createObjectURL(file),
      savedPreviewUrl,
      markedForRemoval: false,
    });
  };

  /* Drops a new file, or brings back the saved photo it replaced or removed. */
  const restore = (image: ProductGalleryImageSelection) => {
    releasePreview(image.previewUrl);
    setRole(image.role, image.existingImageId
      ? {...image, file: null, previewUrl: image.savedPreviewUrl ?? "", markedForRemoval: false}
      : null);
  };

  const remove = (image: ProductGalleryImageSelection) => {
    setRole(image.role, {...image, file: null, previewUrl: "", savedPreviewUrl: image.savedPreviewUrl ?? image.previewUrl, markedForRemoval: true});
  };

  const onDrop = (role: ProductImageRole, event: DragEvent) => {
    event.preventDefault();
    setDragRole(null);
    const file = event.dataTransfer.files[0];
    if (file?.type.startsWith("image/")) selectFile(role, file);
  };

  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-5">
      {roles.map(({role, title, description}) => {
        const image = images.find((candidate) => candidate.role === role);
        const isRemoved = image?.markedForRemoval === true;
        const hasPhoto = Boolean(image && !isRemoved);
        const inputId = role === "front" ? frontInputId : `${frontInputId}-back`;
        const error = role === "front" ? frontError : undefined;
        const errorId = `${inputId}-message`;
        const fileInput = (
          <input
            id={inputId}
            type="file"
            accept={ACCEPTED_IMAGE_TYPES}
            disabled={disabled}
            aria-label={hasPhoto ? `Replace ${title}` : `Add ${title}`}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? errorId : undefined}
            className="peer sr-only"
            onChange={(event) => {
              selectFile(role, event.target.files?.[0]);
              /* Lets the same file be chosen again. */
              event.target.value = "";
            }}
          />
        );

        return (
          <div
            key={role}
            className="min-w-0"
            onDragOver={(event) => {event.preventDefault(); if (!disabled) setDragRole(role);}}
            onDragLeave={() => setDragRole(null)}
            onDrop={(event) => onDrop(role, event)}
          >
            <p className="mb-1.5 text-sm font-medium text-slate-700">
              {title}
              {role === "back" && <span className="hidden font-normal text-slate-500 sm:inline"> (optional)</span>}
            </p>

            {image && hasPhoto ? (
              <>
                <div className={`relative aspect-square overflow-hidden rounded-2xl border bg-white sm:aspect-[4/3] ${dragRole === role ? "border-orange-500 ring-2 ring-orange-100" : "border-slate-200"}`}>
                  {image.previewUrl
                    ? <Image src={image.previewUrl} alt={title} fill sizes="(max-width: 640px) 50vw, 360px" className="object-contain p-2" />
                    : <span className="absolute inset-0 flex items-center justify-center text-sm text-slate-500">Saved photo</span>}
                  {image.file && <span className="absolute left-2 top-2 rounded-full bg-orange-600 px-2.5 py-0.5 text-xs font-semibold text-white">New</span>}
                </div>
                <div className="mt-1.5 flex flex-wrap gap-x-1">
                  <div>
                    {fileInput}
                    <label htmlFor={inputId} className={`${actionClass} cursor-pointer text-slate-700 hover:bg-slate-100 peer-focus-visible:ring-2 peer-focus-visible:ring-orange-500`}>
                      <RefreshCw aria-hidden="true" className="h-4 w-4" /> Replace
                    </label>
                  </div>
                  {image.file ? (
                    <button type="button" onClick={() => restore(image)} className={`${actionClass} text-slate-700 hover:bg-slate-100`}>
                      {image.existingImageId ? <RotateCcw aria-hidden="true" className="h-4 w-4" /> : <Trash2 aria-hidden="true" className="h-4 w-4" />}
                      {image.existingImageId ? "Undo" : "Remove"}
                    </button>
                  ) : role === "back" && (
                    <button type="button" onClick={() => remove(image)} className={`${actionClass} text-red-700 hover:bg-red-50`}>
                      <Trash2 aria-hidden="true" className="h-4 w-4" /> Remove
                    </button>
                  )}
                </div>
              </>
            ) : (
              <>
                {fileInput}
                <label
                  htmlFor={inputId}
                  className={`flex aspect-square flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed p-3 text-center transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-orange-500 peer-focus-visible:ring-offset-2 sm:aspect-[4/3] ${disabled ? "cursor-not-allowed opacity-60" : "cursor-pointer hover:border-orange-400 hover:bg-orange-50/60"} ${
                    dragRole === role ? "border-orange-500 bg-orange-50" : error ? "border-red-300 bg-red-50/50" : "border-slate-300 bg-slate-50"
                  }`}
                >
                  <span aria-hidden="true" className="flex h-11 w-11 items-center justify-center rounded-full bg-orange-100 text-orange-700"><ImagePlus className="h-5 w-5" /></span>
                  <span className="text-sm font-semibold text-slate-900">Add photo</span>
                  <span className="hidden text-sm text-slate-500 sm:block">Click to choose, or drop it here</span>
                </label>
                {isRemoved && image && (
                  <p className="mt-1.5 flex flex-wrap items-center gap-x-1 text-sm text-slate-600">
                    Removed when you save.
                    <button type="button" onClick={() => restore(image)} className={`${actionClass} text-orange-700 hover:bg-orange-50`}><RotateCcw aria-hidden="true" className="h-4 w-4" /> Undo</button>
                  </p>
                )}
              </>
            )}
            {error ? <FieldError id={errorId}>{error}</FieldError> : !hasPhoto && !isRemoved && <p className="mt-1.5 text-sm text-slate-500">{role === "back" && <span className="sm:hidden">Optional. </span>}{description}</p>}
          </div>
        );
      })}
    </div>
  );
}
