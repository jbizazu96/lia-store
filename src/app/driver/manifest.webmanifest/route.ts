import {workspaceManifest} from "@/utils/workspaceManifest";

export const dynamic = "force-static";

export function GET() {
  return workspaceManifest("LIA Driver");
}
