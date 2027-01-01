import { getCurrentSession } from "@/services/auth/session.service";
import { getReceiptFile } from "@/services/receipt/receipt-storage";
import { findReceipt } from "@/services/receipt/receipt.service";
import type { ReceiptRouteContext } from "@/types/receipt/receipt.types";

export async function GET(_request: Request, { params }: ReceiptRouteContext) {
  const [{ receiptId }, session] = await Promise.all([
    params,
    getCurrentSession(),
  ]);
  const receipt = session
    ? await findReceipt(session.user.id, receiptId)
    : null;

  if (!receipt) {
    return new Response("Not found", { status: 404 });
  }

  const file = await getReceiptFile(receipt.userId, receipt.id).catch(
    () => null,
  );

  if (!file) {
    return new Response("Couldn't open this receipt. Please try again.", {
      status: 502,
    });
  }

  return new Response(file.body, {
    headers: {
      "Content-Type": receipt.type,
      "Content-Length": String(receipt.size),
      "Content-Disposition": `inline; filename*=UTF-8''${encodeURIComponent(receipt.name)}`,
      "Content-Security-Policy":
        "default-src 'none'; style-src 'unsafe-inline'",
      "Cache-Control": "private, max-age=3600",
    },
  });
}
