import {redirect} from "next/navigation";

/* Notifications open at the side of a page, like the cart. Old links still work. */
export default function NotificationsPage() {
  redirect("/home?notifications=open");
}
