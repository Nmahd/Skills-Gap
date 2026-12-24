import { JdWorkspaceClient } from "@/components/jd-workspace-client";

export default async function JdWorkspacePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <JdWorkspaceClient jdId={id} />;
}
