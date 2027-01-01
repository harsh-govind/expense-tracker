"use client";

import { Form } from "@base-ui/react/form";
import { type FormEvent, useRef, useState } from "react";
import { toast } from "sonner";

import { ImportReview } from "@/components/data/import-review";
import { Icon } from "@/components/icon/icon";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { Select } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import {
  CSV_COLUMNS,
  IMPORT_MAX_BYTES,
  IMPORT_MAX_ROWS,
} from "@/constants/data/data.constants";
import { useAction } from "@/hooks/ui/use-action";
import { parseCsv } from "@/lib/data/csv";
import {
  importEntriesAction,
  previewImportAction,
} from "@/lib/data/data-actions";
import { PdfPasswordError, readPdfLines } from "@/lib/data/pdf-reader";
import { readPdfStatement } from "@/lib/data/pdf-statement";
import { detectColumns, readStatement } from "@/lib/data/statement";
import type {
  CsvColumns,
  CsvTable,
  ImportFormProps,
  ImportReviewProps,
} from "@/types/data/data.types";

function isPdf(file: File) {
  return file.type === "application/pdf" || /\.pdf$/i.test(file.name);
}

export function ImportForm({ accounts, categories }: ImportFormProps) {
  const input = useRef<HTMLInputElement>(null);
  const { isPending, run } = useAction();
  const [accountId, setAccountId] = useState(accounts[0]?.id ?? "");
  const [fileName, setFileName] = useState("");
  const [locked, setLocked] = useState<File | null>(null);
  const [isReading, setIsReading] = useState(false);
  const [table, setTable] = useState<CsvTable | null>(null);
  const [columns, setColumns] = useState<CsvColumns | null>(null);
  const [isRecord, setIsRecord] = useState(false);
  const [rows, setRows] = useState<ImportReviewProps["rows"] | null>(null);
  const account = accounts.find(({ id }) => id === accountId);
  const isFromPdf = /\.pdf$/i.test(fileName);
  const picked = rows?.filter(({ isPicked }) => isPicked) ?? [];

  function reset() {
    setLocked(null);
    setTable(null);
    setColumns(null);
    setRows(null);
  }

  async function openPdf(file: File, secret?: string) {
    setIsReading(true);

    try {
      const next = readPdfStatement(
        await readPdfLines(await file.arrayBuffer(), secret),
      );
      setLocked(null);

      if (next) {
        showTable(file, next);
      } else {
        toast.error(
          "Couldn't find transactions in that PDF. If it's a scan, download the statement as CSV instead.",
        );
      }
    } catch (error) {
      if (error instanceof PdfPasswordError) {
        setLocked(file);

        if (error.isWrong) {
          toast.error("That password isn't right.");
        }
      } else {
        toast.error("Couldn't open that PDF. Try downloading it again.");
      }
    }

    setIsReading(false);
  }

  function showTable(file: File, next: CsvTable) {
    setFileName(file.name);
    setTable(next);
    setColumns(detectColumns(next.header));
  }

  async function readFile(file: File) {
    reset();

    if (file.size > IMPORT_MAX_BYTES) {
      toast.error("That file is too big. Export a shorter period.");
      return;
    }

    if (isPdf(file)) {
      await openPdf(file);
      return;
    }

    const next = parseCsv(await file.text());

    if (next) {
      showTable(file, next);
    } else {
      toast.error(
        "Couldn't find a table with dates. Download the statement as PDF or CSV and try again.",
      );
    }
  }

  function review() {
    if (!table || !columns) {
      return;
    }

    const statement = readStatement(table, columns);

    if (!statement.rows.length) {
      toast.error("No dates and amounts found. Check the columns.");
      return;
    }

    run(async () => {
      const result = await previewImportAction(
        accountId,
        statement.rows.slice(0, IMPORT_MAX_ROWS),
      );

      if (result.ok) {
        setRows(
          result.rows.map((row) => ({
            ...row,
            isPicked:
              !row.isDuplicate &&
              !(account?.type === "CREDIT_CARD" && row.type === "INCOME"),
          })),
        );

        if (statement.rows.length > IMPORT_MAX_ROWS) {
          toast.warning(
            `Showing the first ${IMPORT_MAX_ROWS} rows. Import the rest in another go.`,
          );
        }
      }

      return result;
    });
  }

  function save() {
    run(async () => {
      const result = await importEntriesAction(
        accountId,
        fileName,
        picked,
        isRecord,
      );

      if (result.ok) {
        toast.success(
          `${result.count} ${result.count === 1 ? "entry" : "entries"} added`,
        );
        reset();
      }

      return result;
    });
  }

  return (
    <div className="grid grid-cols-1 gap-4">
      <p className="text-sm text-secondary">
        Download a statement from your bank or card as PDF or CSV, then pick it
        here. It&apos;s read on this device, and you check every row before
        anything is added.
      </p>
      <Field label="Account">
        <Select
          value={accountId}
          options={accounts.map(({ id, name }) => ({ value: id, label: name }))}
          onChange={(id) => {
            setAccountId(id);
            setRows(null);
          }}
        />
      </Field>
      <input
        ref={input}
        type="file"
        accept=".pdf,.csv,application/pdf,text/csv,text/plain"
        hidden
        aria-label="Statement file"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";

          if (file) {
            void readFile(file);
          }
        }}
      />
      <Button
        variant="secondary"
        isPending={isReading}
        onClick={() => input.current?.click()}
      >
        <Icon name="plus" />
        {table ? "Pick another file" : "Pick a PDF or CSV file"}
      </Button>
      {locked ? (
        <Form
          onSubmit={(event: FormEvent<HTMLFormElement>) => {
            event.preventDefault();
            void openPdf(
              locked,
              String(new FormData(event.currentTarget).get("password") ?? ""),
            );
          }}
          className="grid gap-3"
        >
          <Field
            label={`Password for ${locked.name}`}
            hint="Your bank's email says what it is. It's used here once and never saved."
          >
            <Input
              name="password"
              type="password"
              autoComplete="off"
              required
            />
          </Field>
          <Button type="submit" isPending={isReading}>
            Open
          </Button>
        </Form>
      ) : null}
      {table && columns && !rows ? (
        <>
          <p className="text-sm text-secondary">
            {table.rows.length} rows in {fileName}.
            {isFromPdf ? "" : " Check that each column is right."}
          </p>
          {isFromPdf ? null : (
            <div className="grid gap-4 sm:grid-cols-2">
              {CSV_COLUMNS.map(({ key, label }) => (
                <Field key={key} label={label}>
                  <Select
                    value={columns[key] === null ? "" : String(columns[key])}
                    options={[
                      { value: "", label: "Not in this file" },
                      ...table.header.map((name, index) => ({
                        value: String(index),
                        label: name || `Column ${index + 1}`,
                      })),
                    ]}
                    onChange={(value) =>
                      setColumns({
                        ...columns,
                        [key]: value ? Number(value) : null,
                      })
                    }
                  />
                </Field>
              ))}
            </div>
          )}
          <Button
            isPending={isPending}
            disabled={columns.date === null}
            onClick={review}
          >
            Check the rows
          </Button>
        </>
      ) : null}
      {rows ? (
        <>
          {account?.type === "CREDIT_CARD" ? (
            <p className="text-sm text-secondary">
              Money in is off for cards, because bill payments are usually
              transfers from your bank. Turn on any refunds.
            </p>
          ) : null}
          <label className="flex cursor-pointer items-center justify-between gap-3">
            <span>
              <span className="block text-[15px] font-medium">
                Just a record
              </span>
              <span className="block text-[13px] text-subtle">
                For past transactions. They show in Activity but don&apos;t
                change balances, budgets or analytics.
              </span>
            </span>
            <Switch isOn={isRecord} onChange={setIsRecord} />
          </label>
          <ImportReview
            rows={rows}
            categories={categories}
            onChange={(index, change) =>
              setRows(
                rows.map((row, position) =>
                  position === index ? { ...row, ...change } : row,
                ),
              )
            }
          />
          <Button
            isPending={isPending}
            disabled={!picked.length}
            onClick={save}
            className="sticky bottom-20 md:bottom-4"
          >
            Add {picked.length} {picked.length === 1 ? "entry" : "entries"}
          </Button>
        </>
      ) : null}
    </div>
  );
}
