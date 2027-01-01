import {redirect} from "next/navigation";

type Search = Promise<Record<string, string | string[] | undefined>>;

/** Now part of Requests. Emails and saved notifications still lead here. */
export default async function OldRefundClaimsPage({searchParams}: {searchParams: Search}) {
  const {claim: id} = await searchParams;
  redirect(typeof id === "string" && id ? `/requests/refund/${encodeURIComponent(id)}` : "/requests?type=refund");
}
