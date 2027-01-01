import type { Metadata } from "next";

import { GoalManager } from "@/components/goal/goal-manager";
import { todayKey } from "@/lib/date/date";
import { requireUser } from "@/services/auth/session.service";
import { getGoals } from "@/services/goal/goal.service";

export const metadata: Metadata = {
  title: "Goals",
};

export default async function GoalsPage() {
  const user = await requireUser();

  return <GoalManager goals={await getGoals(user.id)} today={todayKey()} />;
}
