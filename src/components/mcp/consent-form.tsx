"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { MCP_SCOPES } from "@/constants/mcp/mcp.constants";
import { useAction } from "@/hooks/ui/use-action";
import { authClient } from "@/lib/auth/auth-client";
import type { ConsentFormProps } from "@/types/mcp/mcp.types";

export function ConsentForm({
  name,
  destination,
  email,
  scopes,
}: ConsentFormProps) {
  const { isPending, run } = useAction();
  const [canWrite, setCanWrite] = useState(scopes.includes(MCP_SCOPES.write));

  function answer(accept: boolean) {
    run(async () => {
      const { data, error } = await authClient.oauth2.consent({
        accept,
        scope: accept
          ? scopes
              .filter((scope) => canWrite || scope !== MCP_SCOPES.write)
              .join(" ")
          : undefined,
      });

      if (error || !data?.url) {
        return {
          ok: false,
          error: "This request has expired. Go back to the app and try again.",
        };
      }

      window.location.href = data.url;
      return { ok: true };
    });
  }

  return (
    <div className="mt-7 grid gap-5">
      <ul className="grid divide-y rounded-2xl border bg-surface px-4">
        <li className="py-3.5">
          <p className="text-[15px] font-medium">View everything</p>
          <p className="text-[13px] text-subtle">
            Entries, balances, people, budgets and analytics
          </p>
        </li>
        {scopes.includes(MCP_SCOPES.write) ? (
          <li>
            <label className="flex cursor-pointer items-center justify-between gap-3 py-3.5">
              <span>
                <span className="block text-[15px] font-medium">
                  Make changes
                </span>
                <span className="block text-[13px] text-subtle">
                  Add, edit and delete anything above
                </span>
              </span>
              <Switch isOn={canWrite} onChange={setCanWrite} />
            </label>
          </li>
        ) : null}
      </ul>
      <p className="text-[13px] text-subtle">
        Signed in as {email}. After you allow it, you go back to {destination}.
        Only continue if you started this from {name}. You can disconnect it any
        time in Settings.
      </p>
      <div className="grid grid-cols-2 gap-2">
        <Button
          variant="secondary"
          disabled={isPending}
          onClick={() => answer(false)}
        >
          Cancel
        </Button>
        <Button isPending={isPending} onClick={() => answer(true)}>
          Allow
        </Button>
      </div>
    </div>
  );
}
