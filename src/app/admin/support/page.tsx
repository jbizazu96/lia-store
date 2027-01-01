import {redirect} from "next/navigation";

type Search = Promise<Record<string, string | string[] | undefined>>;

/** Now part of Requests. Emails and saved notifications still lead here. */
export default async function OldSupportPage({searchParams}: {searchParams: Search}) {
  const {request: id} = await searchParams;
  redirect(typeof id === "string" && id ? `/requests/support/${encodeURIComponent(id)}` : "/requests?type=support");
}
