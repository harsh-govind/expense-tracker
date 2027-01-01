import type { Metadata } from "next";

import { DataManager } from "@/components/data/data-manager";
import { getAccounts } from "@/services/account/account.service";
import { requireUser } from "@/services/auth/session.service";
import { getCategories } from "@/services/category/category.service";
import { listImports } from "@/services/data/import.service";

export const metadata: Metadata = {
  title: "Import and export",
};

export default async function DataPage() {
  const user = await requireUser();
  const [accounts, categories, batches] = await Promise.all([
    getAccounts(user.id),
    getCategories(user.id),
    listImports(user.id),
  ]);

  return (
    <DataManager
      accounts={accounts.filter(({ isArchived }) => !isArchived)}
      categories={categories}
      batches={batches}
    />
  );
}
