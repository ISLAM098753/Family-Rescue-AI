import { getRescueState } from "@/lib/rescue-server";
import { RescueDashboard } from "@/components/rescue-dashboard";
export const dynamic = "force-dynamic";
export default async function RescuePage() {
  const state = await getRescueState();
  return <RescueDashboard initial={JSON.parse(JSON.stringify(state))} />;
}
