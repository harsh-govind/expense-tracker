"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { Input } from "@/components/ui/field";
import { TAG_NAME_LENGTH } from "@/constants/category/category.constants";
import type { TagInputProps } from "@/types/entry/entry.types";

export function TagInput({ tags, value, onChange }: TagInputProps) {
  const [text, setText] = useState("");
  const names = [...new Set([...tags.map(({ name }) => name), ...value])];

  function toggle(name: string) {
    onChange(
      value.includes(name)
        ? value.filter((item) => item !== name)
        : [...value, name],
    );
  }

  function add() {
    const name = text.trim().replace(/^#+/, "").toLowerCase();

    if (name && !value.includes(name)) {
      onChange([...value, name]);
    }

    setText("");
  }

  return (
    <div className="grid gap-2">
      <span className="text-[13px] font-medium text-secondary">Tags</span>
      {names.length ? (
        <div className="flex flex-wrap gap-2">
          {names.map((name) => (
            <Chip
              key={name}
              isSelected={value.includes(name)}
              onClick={() => toggle(name)}
            >
              #{name}
            </Chip>
          ))}
        </div>
      ) : null}
      <div className="flex gap-2">
        <Input
          aria-label="New tag"
          placeholder="New tag"
          value={text}
          maxLength={TAG_NAME_LENGTH}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.nativeEvent.isComposing) {
              event.preventDefault();
              add();
            }
          }}
        />
        <Button variant="secondary" disabled={!text.trim()} onClick={add}>
          Add
        </Button>
      </div>
    </div>
  );
}
