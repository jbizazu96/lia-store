import {getStorage} from "firebase-admin/storage";

export interface ShipdayProof {
  signaturePath?: string | null;
  imageUrls?: unknown;
}

interface ProofFile {
  storagePath: string;
  contentType: string;
}

export interface DeliveryProof {
  signature: ProofFile | null;
  images: ProofFile[];
}

const MAXIMUM_FILE_BYTES = 10 * 1024 * 1024;
const DOWNLOAD_TIMEOUT_MS = 15_000;

const text = (value: unknown) => typeof value === "string" ? value.trim() : "";

export function shipdayProofUrls(proof: ShipdayProof | null | undefined): {signatureUrl: string; imageUrls: string[]} {
  return {
    signatureUrl: text(proof?.signaturePath),
    imageUrls: Array.isArray(proof?.imageUrls) ? proof.imageUrls.map(text).filter(Boolean) : [],
  };
}

/* The type comes from the file's first bytes: storage services often send a wrong or empty label. */
export function imageType(bytes: Buffer): {contentType: string; extension: string} | null {
  if (bytes.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return {contentType: "image/jpeg", extension: "jpg"};
  if (bytes.subarray(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47]))) return {contentType: "image/png", extension: "png"};
  if (bytes.toString("latin1", 0, 4) === "RIFF" && bytes.toString("latin1", 8, 12) === "WEBP") {
    return {contentType: "image/webp", extension: "webp"};
  }
  return null;
}

/* Shipday keeps its files on Amazon. Never let its answer make this server open any other address. */
export function isShipdayFileUrl(value: string): boolean {
  try {
    const {protocol, hostname} = new URL(value);
    return protocol === "https:" && hostname.endsWith(".amazonaws.com");
  } catch {
    return false;
  }
}

/* Copies one file to `basePath` plus the right ending in LIA's private storage. */
async function copyFile(url: string, basePath: string): Promise<ProofFile> {
  if (!isShipdayFileUrl(url)) throw new Error("The file is at an unexpected address.");
  const response = await fetch(url, {signal: AbortSignal.timeout(DOWNLOAD_TIMEOUT_MS)});
  if (!response.ok) throw new Error(`The download failed (${response.status}).`);
  if (Number(response.headers.get("content-length") ?? 0) > MAXIMUM_FILE_BYTES) throw new Error("The file is too large.");
  const bytes = Buffer.from(await response.arrayBuffer());
  if (bytes.length === 0 || bytes.length > MAXIMUM_FILE_BYTES) throw new Error(`The file has ${bytes.length} bytes.`);
  const type = imageType(bytes);
  if (!type) {
    throw new Error(`Not a supported image: labelled "${response.headers.get("content-type")}", starts with ${bytes.toString("hex", 0, 12)}.`);
  }
  const storagePath = `${basePath}.${type.extension}`;
  await getStorage().bucket().file(storagePath).save(bytes, {
    metadata: {contentType: type.contentType, cacheControl: "private, no-store"},
  });
  return {storagePath, contentType: type.contentType};
}

function savedFile(value: unknown): ProofFile | null {
  const file = value as Partial<ProofFile> | null | undefined;
  return typeof file?.storagePath === "string" && typeof file.contentType === "string" ? file as ProofFile : null;
}

/*
 * Copies the signature and photos LIA doesn't have yet. Each file is on its
 * own: one that fails is logged and doesn't lose the others.
 * `complete` means Shipday has proof and LIA now has all of it.
 */
export async function copyDeliveryProof(orderId: string, shipdayProof: ShipdayProof | null | undefined, existing: unknown): Promise<{
  proof: DeliveryProof;
  changed: boolean;
  complete: boolean;
}> {
  const {signatureUrl, imageUrls} = shipdayProofUrls(shipdayProof);
  const previous = (existing ?? {}) as {signature?: unknown; images?: unknown};
  const previousImages = Array.isArray(previous.images) ? previous.images.flatMap((image) => savedFile(image) ?? []) : [];
  let changed = false;
  let failed = false;

  const copy = async (url: string, name: string, saved: ProofFile | null | undefined) => {
    if (saved || !url) return saved ?? null;
    try {
      const file = await copyFile(url, `orders/${orderId}/delivery-proof/${name}`);
      changed = true;
      return file;
    } catch (error) {
      failed = true;
      console.error("Unable to copy a delivery proof file.", {orderId, name, error: error instanceof Error ? error.message : error});
      return null;
    }
  };

  const [signature, ...images] = await Promise.all([
    copy(signatureUrl, "signature", savedFile(previous.signature)),
    ...Array.from({length: Math.max(imageUrls.length, previousImages.length)}, (_, index) => {
      const name = `photo-${index + 1}`;
      return copy(imageUrls[index] ?? "", name, previousImages.find(({storagePath}) => storagePath.includes(`/${name}.`)));
    }),
  ]);
  return {
    proof: {signature, images: images.filter((image) => image !== null)},
    changed,
    complete: !failed && Boolean(signatureUrl || imageUrls.length),
  };
}

const LINK_DURATION_MS = 10 * 60 * 1000;

/* Private links, for 10 minutes, to an order's saved proof; null when LIA has none. Check who is asking first. */
export async function deliveryProofLinks(orderId: string, saved: unknown): Promise<{signatureUrl: string | null; imageUrls: string[]} | null> {
  const {signature, images} = (saved ?? {}) as {signature?: unknown; images?: unknown};
  const link = async (value: unknown): Promise<string | null> => {
    const path = text((value as Partial<ProofFile> | null | undefined)?.storagePath);
    if (!path.startsWith(`orders/${orderId}/delivery-proof/`)) return null;
    const file = getStorage().bucket().file(path);
    if (!(await file.exists())[0]) return null;
    return (await file.getSignedUrl({action: "read", expires: Date.now() + LINK_DURATION_MS, version: "v4"}))[0];
  };
  const [signatureUrl, ...imageUrls] = await Promise.all([signature, ...(Array.isArray(images) ? images : [])].map(link));
  const found = imageUrls.filter((url) => url !== null);
  return signatureUrl || found.length ? {signatureUrl, imageUrls: found} : null;
}
