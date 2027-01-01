export type ActionResult = { ok: true } | { ok: false; error: string };

export type SaveResult =
  | { ok: true; id: string }
  | { ok: false; error: string };

export type ParseResult<Value> =
  | { ok: true; value: Value }
  | { ok: false; error: string };
