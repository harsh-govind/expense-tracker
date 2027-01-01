"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { Field, Input, Select } from "@/components/ui/field";
import { Segmented } from "@/components/ui/segmented";
import { SPLIT_ME, SPLIT_MODES } from "@/constants/entry/entry.constants";
import { TONES } from "@/constants/icon/tone.constants";
import { PERSON_NAME_LENGTH } from "@/constants/person/person.constants";
import { useAction } from "@/hooks/ui/use-action";
import {
  formatMoney,
  parseMoney,
  toMoneyInput,
} from "@/lib/money/money";
import { createPersonAction } from "@/lib/person/person-actions";
import { FULL_PERCENT, splitAmount } from "@/lib/split/split";
import { getEvenValues } from "@/lib/split/split-values";
import type { SplitEditorProps } from "@/types/entry/entry.types";
import type { SplitModeName } from "@/types/split/split.types";

export function SplitEditor({
  amount,
  people,
  paidById,
  mode,
  selected,
  values,
  onPaidByChange,
  onModeChange,
  onSelectedChange,
  onValuesChange,
}: SplitEditorProps) {
  const { isPending, run } = useAction();
  const [name, setName] = useState("");
  const options = [{ id: SPLIT_ME, name: "You" }, ...people];
  const members = options.filter(({ id }) => selected.includes(id));
  const target = mode === "PERCENT" ? FULL_PERCENT : amount;
  const split = splitAmount(
    amount,
    mode,
    members.map(({ id }) => ({
      personId: id,
      value: parseMoney(values[id] ?? "") ?? 0,
    })),
  );
  const assigned = members.reduce(
    (total, { id }) => total + (parseMoney(values[id] ?? "") ?? 0),
    0,
  );
  const left = target - assigned;
  const leftLabel =
    mode === "PERCENT"
      ? `${toMoneyInput(Math.abs(left))}%`
      : formatMoney(Math.abs(left));

  function select(next: string[]) {
    onSelectedChange(next);
    onValuesChange(getEvenValues(amount, mode, next));
  }

  function changeMode(next: SplitModeName) {
    onModeChange(next);
    onValuesChange(getEvenValues(amount, next, selected));
  }

  function changeValue(id: string, value: string) {
    const next = { ...values, [id]: value };
    const other = members.find((member) => member.id !== id);
    const typed = parseMoney(value);

    if (members.length === 2 && other && typed !== null && typed <= target) {
      next[other.id] = toMoneyInput(target - typed);
    }

    onValuesChange(next);
  }

  function addPerson() {
    run(async () => {
      const result = await createPersonAction({
        name,
        tone: TONES[people.length % TONES.length],
      });

      if (result.ok) {
        setName("");
        select([...selected, result.person.id]);
      }

      return result;
    });
  }

  function getShare(id: string) {
    return split.ok
      ? (split.shares.find(({ personId }) => personId === id)?.amount ?? 0)
      : null;
  }

  return (
    <div className="grid gap-4">
      <div role="group" aria-label="Who's in" className="flex flex-wrap gap-2">
        {options.map((person) => (
          <Chip
            key={person.id}
            isSelected={selected.includes(person.id)}
            onClick={() =>
              select(
                selected.includes(person.id)
                  ? selected.filter((id) => id !== person.id)
                  : [...selected, person.id],
              )
            }
          >
            {person.name}
          </Chip>
        ))}
      </div>
      <div className="flex gap-2">
        <Input
          aria-label="New person"
          placeholder="Add someone new"
          value={name}
          maxLength={PERSON_NAME_LENGTH}
          onChange={(event) => setName(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.nativeEvent.isComposing) {
              event.preventDefault();

              if (name.trim() && !isPending) {
                addPerson();
              }
            }
          }}
        />
        <Button
          variant="secondary"
          disabled={!name.trim()}
          isPending={isPending}
          onClick={addPerson}
        >
          Add
        </Button>
      </div>
      <Field label="Paid by">
        <Select
          value={paidById ?? SPLIT_ME}
          onChange={(event) => {
            const id = event.target.value;
            onPaidByChange(id === SPLIT_ME ? null : id);
          }}
        >
          {options.map((person) => (
            <option key={person.id} value={person.id}>
              {person.name}
            </option>
          ))}
        </Select>
      </Field>
      <Segmented
        label="How to split"
        value={mode}
        options={SPLIT_MODES}
        onChange={changeMode}
      />
      <ul className="grid gap-2">
        {members.map((person) => {
          const share = getShare(person.id);
          return (
            <li key={person.id} className="flex min-h-11 items-center gap-3">
              <span className="min-w-0 flex-1 truncate text-[15px]">
                {person.name}
              </span>
              {mode !== "EXACT" && share !== null ? (
                <span className="text-sm text-secondary tabular-nums">
                  {formatMoney(share)}
                </span>
              ) : null}
              {mode === "EQUAL" ? null : (
                <span className="flex w-32 items-center gap-1.5 text-secondary">
                  {mode === "EXACT" ? "₹" : null}
                  <Input
                    aria-label={
                      person.id === SPLIT_ME
                        ? "Your share"
                        : `${person.name}'s share`
                    }
                    inputMode="decimal"
                    value={values[person.id] ?? ""}
                    onChange={(event) =>
                      changeValue(person.id, event.target.value)
                    }
                    className="text-right tabular-nums"
                  />
                  {mode === "PERCENT" ? "%" : null}
                </span>
              )}
            </li>
          );
        })}
      </ul>
      {mode !== "EQUAL" && left !== 0 ? (
        <p role="status" className="text-sm text-negative">
          {left > 0 ? `${leftLabel} left to assign` : `${leftLabel} too much`}
        </p>
      ) : null}
    </div>
  );
}
