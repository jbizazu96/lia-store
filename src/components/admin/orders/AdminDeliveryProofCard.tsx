"use client";

/* The signature and photos the driver took when the order was delivered. */

import {useCallback, useEffect, useRef, useState} from "react";
import Image from "next/image";
import {X} from "lucide-react";
import {focusRing} from "@/components/store/StoreFormFields";
import {adminWorkspaceClientService} from "@/services/admin/adminWorkspaceClientService";
import type {AdminDeliveryProof} from "@/types/adminWorkspace";

/* `unoptimized`: the links are private, so Next.js must not keep copies of the pictures. */
export function AdminDeliveryProofCard({orderId}: {orderId: string}) {
  const [proof, setProof] = useState<AdminDeliveryProof | null>();
  const [failed, setFailed] = useState(false);
  const [openPhoto, setOpenPhoto] = useState<string | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);

  const load = useCallback(() => adminWorkspaceClientService.getDeliveryProof(orderId)
    .then((result) => {
      setProof(result);
      setFailed(false);
    })
    .catch((error: unknown) => {
      console.error("Failed to load the proof of delivery:", error);
      setFailed(true);
    }), [orderId]);

  useEffect(() => {
    void load();
  }, [load]);

  const show = (url: string) => {
    setOpenPhoto(url);
    dialog.current?.showModal();
  };

  return (
    <section className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 print:break-inside-avoid">
      <h2 className="text-base font-semibold text-slate-900">Proof of delivery</h2>
      {failed ? (
        <p className="mt-2 text-sm text-slate-600">
          The proof didn’t load.{" "}
          <button data-admin-read-action type="button" onClick={() => void load()} className={`rounded font-semibold text-orange-700 hover:text-orange-800 ${focusRing}`}>Try again</button>
        </p>
      ) : proof === undefined ? (
        <div role="status" className="mt-4 h-36 animate-pulse rounded-xl bg-slate-100"><span className="sr-only">Loading the proof of delivery</span></div>
      ) : proof === null ? (
        <p className="mt-2 text-sm text-slate-600">LIA has no signature or photo for this delivery.</p>
      ) : (
        <div className="mt-4 grid gap-5 sm:grid-cols-2">
          {proof.signatureUrl && (
            <figure className="min-w-0">
              <figcaption className="mb-2 text-sm font-medium text-slate-700">Signature</figcaption>
              <Image unoptimized src={proof.signatureUrl} alt="Signature given at delivery" width={640} height={320} className="h-44 w-full rounded-xl border border-slate-200 bg-slate-50 object-contain p-3" />
            </figure>
          )}
          {proof.imageUrls.map((url, index) => {
            const name = proof.imageUrls.length === 1 ? "Photo" : `Photo ${index + 1}`;
            return (
              <figure key={url} className="min-w-0">
                <figcaption className="mb-2 text-sm font-medium text-slate-700">{name}</figcaption>
                <button data-admin-read-action type="button" onClick={() => show(url)} aria-label={`Make ${name.toLowerCase()} bigger`} className={`block w-full cursor-zoom-in overflow-hidden rounded-xl border border-slate-200 bg-slate-50 ${focusRing}`}>
                  <Image unoptimized src={url} alt={`Delivery ${name.toLowerCase()}`} width={640} height={320} className="h-44 w-full object-cover" />
                </button>
              </figure>
            );
          })}
        </div>
      )}

      <dialog ref={dialog} aria-label="Delivery photo" onClose={() => setOpenPhoto(null)} onClick={() => dialog.current?.close()} className="m-auto max-w-[92vw] rounded-2xl bg-white p-2 backdrop:bg-slate-900/70">
        {openPhoto && <Image unoptimized src={openPhoto} alt="Delivery photo" width={1200} height={1200} className="h-auto max-h-[85vh] w-auto max-w-full rounded-xl object-contain" />}
        <button data-admin-read-action type="button" aria-label="Close photo" className={`absolute right-4 top-4 flex h-11 w-11 items-center justify-center rounded-full bg-white text-slate-700 shadow ${focusRing}`}>
          <X aria-hidden="true" className="h-5 w-5" />
        </button>
      </dialog>
    </section>
  );
}
