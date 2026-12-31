import {WorkspaceLogin} from "@/components/auth/WorkspaceLogin";

/** Shown at /login on the admin site. */
export default function AdminLoginPage() {
  return (
    <WorkspaceLogin
      title="LIA Admin"
      subtitle="Sign in to manage LIA"
      tagline="For LIA administrators."
      accountTypes={["admin"]}
      refusal="This sign-in is only for LIA administrators. Customers sign in at customer.liamarketplace.com."
      socialSignIn={false}
      movedNote="The admin has its own address. Please sign in here."
    />
  );
}
