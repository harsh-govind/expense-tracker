"use client";

import { ImportForm } from "@/components/data/import-form";
import { RestoreBackup } from "@/components/data/restore-backup";
import { PageHeader } from "@/components/layout/page-header";
import { Button, buttonClassName } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { APP_ROUTES } from "@/constants/app/app.constants";
import { useAction } from "@/hooks/ui/use-action";
import { undoImportAction } from "@/lib/data/data-actions";
import { formatMoment } from "@/lib/date/date";
import type { DataManagerProps } from "@/types/data/data.types";

export function DataManager({
  accounts,
  categories,
  batches,
}: DataManagerProps) {
  const { isPending, run, confirmation } = useAction();

  return (
    <>
      <PageHeader title="Import and export" backHref={APP_ROUTES.settings} />
      <Card title="Import a statement">
        <ImportForm accounts={accounts} categories={categories} />
      </Card>
      {batches.length ? (
        <Card title="Past imports">
          <ul className="-my-1 divide-y">
            {batches.map(({ id, name, count, createdAt }) => (
              <li key={id} className="flex items-center gap-3 py-3">
                <span className="grid min-w-0 flex-1">
                  <span className="truncate text-[15px] font-medium">
                    {name}
                  </span>
                  <span className="text-[13px] text-subtle">
                    {count} {count === 1 ? "entry" : "entries"} ·{" "}
                    {formatMoment(createdAt)}
                  </span>
                </span>
                <Button
                  variant="secondary"
                  disabled={isPending}
                  onClick={() =>
                    run(
                      () => undoImportAction(id),
                      undefined,
                      `Remove all ${count} entries added from ${name}? This can't be undone.`,
                      "Remove",
                    )
                  }
                >
                  Remove
                </Button>
              </li>
            ))}
          </ul>
        </Card>
      ) : null}
      <Card title="Export">
        <p className="text-sm text-secondary">
          Keep your own copy. The spreadsheet has your entries. The full backup
          has everything, including history, but not attachment files.
        </p>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <a
            href="/api/export/csv"
            download
            className={buttonClassName("secondary")}
          >
            Spreadsheet
          </a>
          <a
            href="/api/export/json"
            download
            className={buttonClassName("secondary")}
          >
            Full backup
          </a>
        </div>
      </Card>
      <Card title="Restore a backup">
        <RestoreBackup />
      </Card>
      <ConfirmDialog {...confirmation} />
    </>
  );
}
