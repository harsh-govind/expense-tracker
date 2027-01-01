import { MoneyText } from "@/components/money/money";
import { getDiffLines } from "@/lib/history/history-diff";
import { joinClassNames } from "@/lib/styles/class-names";
import type { DiffLine, HistoryDiffProps } from "@/types/history/history.types";

const LINES: Record<
  DiffLine["kind"],
  { sign: string; label: string; line: string; word: string }
> = {
  added: {
    sign: "+",
    label: "Added: ",
    line: "bg-positive/10",
    word: "bg-positive/30",
  },
  removed: {
    sign: "−",
    label: "Removed: ",
    line: "bg-negative/10",
    word: "bg-negative/30",
  },
  same: { sign: "", label: "", line: "text-subtle", word: "" },
};

export function HistoryDiff({ changes }: HistoryDiffProps) {
  return (
    <div className="overflow-hidden rounded-xl border font-mono text-[13px]">
      {changes.map((change) => (
        <div key={change.field} className="border-b last:border-b-0">
          <p className="bg-muted px-3 py-1 text-xs text-secondary">
            {change.field}
          </p>
          {getDiffLines(change).map(({ kind, parts }, index) => (
            <p key={index} className={joinClassNames("flex", LINES[kind].line)}>
              <span
                aria-hidden="true"
                className={joinClassNames(
                  "w-7 shrink-0 py-1 text-center select-none",
                  kind === "added" && "text-positive",
                  kind === "removed" && "text-negative",
                )}
              >
                {LINES[kind].sign}
              </span>
              <span className="min-w-0 flex-1 py-1 pr-3 wrap-anywhere whitespace-pre-wrap">
                <span className="sr-only">{LINES[kind].label}</span>
                {parts.map(({ text, isChanged }, position) =>
                  isChanged ? (
                    <mark
                      key={position}
                      className={joinClassNames(
                        "rounded-[3px] text-inherit",
                        LINES[kind].word,
                      )}
                    >
                      <MoneyText text={text} />
                    </mark>
                  ) : (
                    <MoneyText key={position} text={text} />
                  ),
                )}
              </span>
            </p>
          ))}
        </div>
      ))}
    </div>
  );
}
