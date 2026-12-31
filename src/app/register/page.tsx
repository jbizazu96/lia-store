import {CreateAccount} from "@/components/auth/CreateAccount";

/** For customers, and for drivers with ?as=driver. Stores have their own page on the store site. */
export default async function RegisterPage({searchParams}: {searchParams: Promise<{as?: string | string[]}>}) {
  const accountType = (await searchParams).as === "driver" ? "driver" : "customer";
  return <CreateAccount key={accountType} accountType={accountType} />;
}
