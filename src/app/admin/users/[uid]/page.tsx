import {AdminTeamMemberView} from "@/components/admin/team/AdminTeamMemberView";

export default async function AdminUserPage({params}: {params: Promise<{uid: string}>}) {
  const {uid} = await params;
  return <AdminTeamMemberView key={uid} uid={uid} />;
}
