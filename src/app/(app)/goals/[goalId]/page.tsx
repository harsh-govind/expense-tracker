import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { GoalDetail } from "@/components/goal/goal-detail";
import { todayKey } from "@/lib/date/date";
import { requireUser } from "@/services/auth/session.service";
import { getGoal } from "@/services/goal/goal.service";
import type { GoalPageProps } from "@/types/goal/goal.types";

export const metadata: Metadata = {
  title: "Goal",
};

export default async function GoalPage({ params }: GoalPageProps) {
  const [{ goalId }, user] = await Promise.all([params, requireUser()]);
  const goal = await getGoal(user.id, goalId);

  if (!goal) {
    notFound();
  }

  return <GoalDetail goal={goal} today={todayKey()} />;
}
