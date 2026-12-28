"use client";
/* eslint-disable @next/next/no-img-element -- private onboarding upload previews use temporary URLs */

import {useId, useRef, type ChangeEvent} from "react";
import {Camera, CheckCircle2, ImagePlus} from "lucide-react";
import {FieldError, focusRing} from "@/components/store/StoreFormFields";

interface PhotoFieldProps {
  label: string;
  hint: string;
  optional?: boolean;
  preview?: string;
  /** Saved already, even if its picture is still being prepared. */
  added: boolean;
  /** Show the whole picture instead of filling the frame. */
  contain?: boolean;
  error?: string;
  onSelect: (file: File) => void;
}

const actionClass = "inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl border border-slate-300 bg-white px-3.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50";

/** Choose a photo, or take one on a phone. It is uploaded when the page is saved. */
export function PhotoField({label, hint, optional = false, preview, added, contain = false, error, onSelect}: PhotoFieldProps) {
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);
  const choose = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (file) onSelect(file);
  };

  return (
    <div className="min-w-0">
      <p id={`${id}-label`} className="text-sm font-medium text-slate-700">{label}{optional && <span className="font-normal text-slate-500"> (optional)</span>}</p>
      <p id={`${id}-hint`} className="mt-0.5 text-sm text-slate-500">{hint}</p>
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        aria-labelledby={`${id}-label ${id}-action`}
        aria-describedby={error ? `${id}-hint ${id}-error` : `${id}-hint`}
        data-invalid={error ? true : undefined}
        className={`group relative mt-2 flex aspect-video w-full sm:aspect-[4/3] flex-col items-center justify-center gap-2 overflow-hidden rounded-2xl border-2 bg-orange-50/50 text-sm font-semibold text-orange-700 transition-colors hover:border-orange-500 hover:bg-orange-50 ${preview || added ? "border-solid border-slate-200" : "border-dashed"} ${error ? "border-red-400" : preview || added ? "" : "border-orange-300"} ${focusRing}`}
      >
        {preview ? (
          <>
            <img src={preview} alt="" className={`h-full w-full ${contain ? "bg-white object-contain p-2" : "object-cover"}`} />
            <span className="absolute bottom-2 right-2 rounded-lg bg-white px-3 py-1.5 text-slate-800 shadow-md"><span id={`${id}-action`}>Change</span></span>
          </>
        ) : added ? (
          <><CheckCircle2 aria-hidden="true" className="h-8 w-8 text-green-600" /><span id={`${id}-action`} className="text-slate-700">Photo saved · Change</span></>
        ) : (
          <><ImagePlus aria-hidden="true" className="h-8 w-8" /><span id={`${id}-action`}>Choose photo</span></>
        )}
      </button>
      <input ref={inputRef} type="file" accept="image/*" onChange={choose} className="hidden" />
      <input ref={cameraRef} type="file" accept="image/*" capture="environment" onChange={choose} className="hidden" />
      {/* Only touch screens can open a camera from here. */}
      <div className="mt-2 hidden [@media(pointer:coarse)]:block">
        <button type="button" onClick={() => cameraRef.current?.click()} aria-label={`Take a photo: ${label}`} className={`${actionClass} ${focusRing}`}><Camera aria-hidden="true" className="h-4 w-4" /> Take a photo</button>
      </div>
      {error && <FieldError id={`${id}-error`}>{error}</FieldError>}
    </div>
  );
}
