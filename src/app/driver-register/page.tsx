import {CreateAccount} from "@/components/auth/CreateAccount";

/** Shown at /register on the driver site. */
export default function DriverRegisterPage() {
  return <CreateAccount accountType="driver" />;
}
