"use client";

import { Combobox } from "@base-ui/react/combobox";
import { useState } from "react";

import { Icon } from "@/components/icon/icon";
import { PersonAvatar } from "@/components/person/person-avatar";
import { TONES } from "@/constants/icon/tone.constants";
import { PERSON_NAME_LENGTH } from "@/constants/person/person.constants";
import { CONTROL_CLASSES } from "@/constants/ui/ui.constants";
import { useAction } from "@/hooks/ui/use-action";
import { createPersonAction } from "@/lib/person/person-actions";
import { searchPeople } from "@/lib/person/person-search";
import { joinClassNames } from "@/lib/styles/class-names";
import type { PersonPickerProps } from "@/types/person/person.types";

const NEW_PERSON = "new";

export function PersonPicker({ people, selected, onChange }: PersonPickerProps) {
  const { isPending, run } = useAction();
  const [query, setQuery] = useState("");
  const { matches, isNew } = searchPeople(people, query);
  const items = [
    ...matches.map(({ id }) => id),
    ...(isNew ? [NEW_PERSON] : []),
  ];

  function addPerson() {
    run(async () => {
      const result = await createPersonAction({
        name: query,
        tone: TONES[people.length % TONES.length],
      });

      if (result.ok) {
        setQuery("");
        onChange([...selected, result.person.id]);
      }

      return result;
    });
  }

  function renderItem(id: string) {
    const person = people.find((option) => option.id === id);

    return (
      <Combobox.Item
        key={id}
        value={id}
        disabled={isPending}
        className="flex min-h-11 cursor-pointer items-center gap-3 rounded-xl px-2.5 text-[15px] outline-none select-none data-disabled:opacity-50 data-highlighted:bg-muted"
      >
        {person ? (
          <PersonAvatar name={person.name} tone={person.tone} size="sm" />
        ) : (
          <span className="flex size-7 shrink-0 items-center justify-center rounded-full border border-dashed">
            <Icon name="plus" className="size-4" />
          </span>
        )}
        <span className="min-w-0 flex-1 truncate">
          {person ? person.name : `Add "${query.trim()}"`}
        </span>
        <Combobox.ItemIndicator>
          <Icon name="check" className="size-4" />
        </Combobox.ItemIndicator>
      </Combobox.Item>
    );
  }

  return (
    <Combobox.Root
      multiple
      autoHighlight
      items={items}
      filteredItems={items}
      value={selected}
      inputValue={query}
      onInputValueChange={setQuery}
      onValueChange={(next, { reason }) => {
        if (reason === "escape-key") {
          return;
        }

        if (next.includes(NEW_PERSON)) {
          addPerson();
          return;
        }

        setQuery("");
        onChange(next);
      }}
    >
      <Combobox.InputGroup className="relative">
        <Icon
          name="search"
          className="pointer-events-none absolute top-3 left-3.5 size-5 text-subtle"
        />
        <Combobox.Input
          aria-label="Search or add people"
          placeholder="Search or add people"
          maxLength={PERSON_NAME_LENGTH}
          autoComplete="off"
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
            }
          }}
          className={joinClassNames(CONTROL_CLASSES, "pl-10.5")}
        />
      </Combobox.InputGroup>
      <Combobox.Portal>
        <Combobox.Positioner
          sideOffset={6}
          collisionPadding={12}
          className="z-60 outline-none"
        >
          <Combobox.Popup
            aria-busy={isPending}
            className="popup w-(--anchor-width) rounded-2xl p-1"
          >
            <Combobox.Empty>
              <p className="px-3 py-2.5 text-sm text-secondary">
                Type a name to add someone.
              </p>
            </Combobox.Empty>
            <Combobox.List className="max-h-[min(16rem,var(--available-height))] overflow-y-auto overscroll-contain outline-none">
              {renderItem}
            </Combobox.List>
          </Combobox.Popup>
        </Combobox.Positioner>
      </Combobox.Portal>
    </Combobox.Root>
  );
}
