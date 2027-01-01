import { todayKey } from "@/lib/date/date";
import { getCurrentSession } from "@/services/auth/session.service";
import {
  exportEntriesCsv,
  exportEverything,
} from "@/services/data/export.service";
import type { ExportRouteContext } from "@/types/data/data.types";

const FORMATS = {
  csv: { type: "text/csv; charset=utf-8", load: exportEntriesCsv },
  json: { type: "application/json; charset=utf-8", load: exportEverything },
};

export async function GET(_request: Request, { params }: ExportRouteContext) {
  const [{ format }, session] = await Promise.all([
    params,
    getCurrentSession(),
  ]);

  if (!session || (format !== "csv" && format !== "json")) {
    return new Response("Not found", { status: 404 });
  }

  const { type, load } = FORMATS[format];

  return new Response(await load(session.user.id), {
    headers: {
      "Content-Type": type,
      "Content-Disposition": `attachment; filename="expenses-${todayKey()}.${format}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
