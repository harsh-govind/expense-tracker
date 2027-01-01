"use client";

import { Icon } from "@/components/icon/icon";
import { PersonPicker } from "@/components/person/person-picker";
import { Chip } from "@/components/ui/chip";
import { Field, Input } from "@/components/ui/field";
import { Segmented } from "@/components/ui/segmented";
import { Select } from "@/components/ui/select";
import { SPLIT_ME, SPLIT_MODES } from "@/constants/entry/entry.constants";
import {
  formatMoney,
  parseMoney,
  toMoneyInput,
} from "@/lib/money/money";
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
  const options = [{ id: SPLIT_ME, name: "You" }, ...people];
  const includesMe = selected.includes(SPLIT_ME);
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

  function toggle(id: string) {
    select(
      selected.includes(id)
        ? selected.filter((other) => other !== id)
        : [...selected, id],
    );
  }

  function getShare(id: string) {
    return split.ok
      ? (split.shares.find(({ personId }) => personId === id)?.amount ?? 0)
      : null;
  }

  return (
    <div className="grid gap-4">
      <div role="group" aria-label="Who's in" className="flex flex-wrap gap-2">
        <Chip isSelected={includesMe} onClick={() => toggle(SPLIT_ME)}>
          You
        </Chip>
        {members
          .filter(({ id }) => id !== SPLIT_ME)
          .map(({ id, name }) => (
            <Chip
              key={id}
              isSelected
              aria-label={`Remove ${name}`}
              aria-pressed={undefined}
              onClick={() => toggle(id)}
            >
              {name}
              <Icon name="close" className="size-4" />
            </Chip>
          ))}
      </div>
      <PersonPicker
        people={people}
        selected={selected.filter((id) => id !== SPLIT_ME)}
        onChange={(ids) => select(includesMe ? [SPLIT_ME, ...ids] : ids)}
      />
      <Field label="Paid by">
        <Select
          value={paidById ?? SPLIT_ME}
          options={options.map(({ id, name }) => ({ value: id, label: name }))}
          onChange={(id) => onPaidByChange(id === SPLIT_ME ? null : id)}
        />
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
