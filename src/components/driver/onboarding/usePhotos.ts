import {useCallback, useEffect, useRef, useState} from "react";

const MAX_BYTES = 10 * 1024 * 1024;

/** Photos chosen on a page and not sent yet. */
export function usePhotos<Key extends string>() {
  const [files, setFiles] = useState<Partial<Record<Key, File>>>({});
  const [previews, setPreviews] = useState<Partial<Record<Key, string>>>({});
  const urls = useRef<string[]>([]);
  useEffect(() => () => urls.current.forEach((url) => URL.revokeObjectURL(url)), []);

  const pick = useCallback((key: Key, file: File) => {
    const url = URL.createObjectURL(file);
    urls.current.push(url);
    setFiles((current) => ({...current, [key]: file}));
    setPreviews((current) => ({...current, [key]: url}));
  }, []);

  const tooLarge = Object.entries<File | undefined>(files).filter(([, file]) => file && file.size > MAX_BYTES);
  const sizeErrors: Record<string, string> = Object.fromEntries(tooLarge.map(([key]) => [key, "This photo is over 10 MB. Choose a smaller one."]));
  return {files, previews, sizeErrors, pick};
}
