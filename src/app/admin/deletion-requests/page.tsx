import {redirect} from "next/navigation";

/** Now part of Requests. Emails and saved notifications still lead here. */
export default function OldDeletionRequestsPage() {
  redirect("/requests?type=deletion");
}
