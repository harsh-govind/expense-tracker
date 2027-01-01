"use server";

import { revalidatePath } from "next/cache";

import {
  parsePersonInput,
  parseSettlementInput,
} from "@/lib/person/person-input";
import { requireUser } from "@/services/auth/session.service";
import {
  createPerson,
  removePerson,
  removeSettlement,
  saveSettlement,
  updatePerson,
} from "@/services/person/person.service";
import type { ActionResult } from "@/types/action/action.types";
import type { CreatePersonResult } from "@/types/person/person.types";

export async function createPersonAction(
  input: unknown,
): Promise<CreatePersonResult> {
  const user = await requireUser();
  const parsed = parsePersonInput(input);

  if (!parsed.ok) {
    return parsed;
  }

  const result = await createPerson(user.id, parsed.value);
  revalidatePath("/", "layout");
  return result;
}

export async function updatePersonAction(
  id: string,
  input: unknown,
): Promise<ActionResult> {
  const user = await requireUser();
  const parsed = parsePersonInput(input);

  if (!parsed.ok) {
    return parsed;
  }

  const result = await updatePerson(user.id, String(id), parsed.value);
  revalidatePath("/", "layout");
  return result;
}

export async function removePersonAction(id: string): Promise<ActionResult> {
  const user = await requireUser();
  const result = await removePerson(user.id, String(id));
  revalidatePath("/", "layout");
  return result;
}

export async function saveSettlementAction(
  id: string | null,
  input: unknown,
): Promise<ActionResult> {
  const user = await requireUser();
  const parsed = parseSettlementInput(input);

  if (!parsed.ok) {
    return parsed;
  }

  const result = await saveSettlement(
    user.id,
    id ? String(id) : null,
    parsed.value,
  );
  revalidatePath("/", "layout");
  return result;
}

export async function removeSettlementAction(
  id: string,
): Promise<ActionResult> {
  const user = await requireUser();
  const result = await removeSettlement(user.id, String(id));
  revalidatePath("/", "layout");
  return result;
}
