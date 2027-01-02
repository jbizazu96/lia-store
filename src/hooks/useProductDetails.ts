"use client";

import {useEffect, useState} from "react";
import {productGalleryService} from "@/services/product/productGalleryService";
import {productService} from "@/services/product/productService";
import type {Product, ProductGalleryImage} from "@/types/product";
import {getProductImageUrl} from "../../shared/product/productImageSelector";

interface Loaded {
  id: string;
  /* Null when the product is gone. */
  product: Product | null;
  failed: boolean;
}

const galleryUrl = ({imageVariants, imageUrl}: ProductGalleryImage) =>
  imageVariants?.large?.url ?? imageVariants?.medium?.url ?? imageVariants?.small?.url ?? imageUrl ?? "";

/** A product as it is now, with its choices and all its pictures. Lists carry only a short copy. */
export function useProductDetails(id: string, known: Product | null) {
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [gallery, setGallery] = useState<{id: string; urls: string[]}>({id: "", urls: []});
  const [tries, setTries] = useState(0);

  useEffect(() => {
    let active = true;
    productService.getProduct(id)
      .then((product) => { if (active) setLoaded({id, product, failed: false}); })
      .catch((error) => {
        console.error("Unable to load a product:", error);
        if (active) setLoaded({id, product: null, failed: true});
      });
    /* The product can be bought without its other pictures. */
    productGalleryService.getProductImages(id)
      .then((images) => { if (active) setGallery({id, urls: images.map(galleryUrl).filter(Boolean)}); })
      .catch((error) => console.error("Unable to load a product's pictures:", error));
    return () => { active = false; };
  }, [id, tries]);

  const ready = loaded?.id === id ? loaded : null;
  const product = ready?.product ?? (ready && !ready.failed ? null : known);
  const main = product ? getProductImageUrl(product, "details") ?? "" : "";
  const urls = gallery.id === id && gallery.urls.length ? gallery.urls : main ? [main] : [];
  return {
    product,
    pictures: urls,
    /* Its choices and stock are known. */
    ready: Boolean(ready?.product),
    gone: Boolean(ready && !ready.failed && !ready.product),
    failed: Boolean(ready?.failed),
    retry: () => {
      setLoaded(null);
      setTries((count) => count + 1);
    },
  };
}
