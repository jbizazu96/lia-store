import {CreateAccount} from "@/components/auth/CreateAccount";

/** For customers. Stores and drivers have their own page on their own site. */
export default function RegisterPage() {
  return <CreateAccount accountType="customer" />;
}
