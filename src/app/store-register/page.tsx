import {CreateAccount} from "@/components/auth/CreateAccount";

/** Shown at /register on the store site. */
export default function StoreRegisterPage() {
  return <CreateAccount accountType="store_owner" />;
}
