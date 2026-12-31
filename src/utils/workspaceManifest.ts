import type {MetadataRoute} from "next";

/** For adding a site to a phone's home screen, which iPhones need for notifications. */
export function workspaceManifest(name: string): Response {
  const manifest: MetadataRoute.Manifest = {
    name,
    short_name: name,
    id: "/",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#f8fafc",
    theme_color: "#f97316",
    icons: [
      {src: "/icon/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any"},
      {src: "/icon/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any"},
      {src: "/icon/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable"},
    ],
  };
  return Response.json(manifest, {headers: {"Content-Type": "application/manifest+json"}});
}
