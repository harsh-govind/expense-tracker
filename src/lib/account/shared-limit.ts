import type { AccountView } from "@/types/account/account.types";

type LimitAccount = Omit<AccountView, "limitLeft" | "isLimitShared">;

export function addLimits(accounts: LimitAccount[]): AccountView[] {
  const cards = accounts.filter(
    ({ type, isArchived }) => type === "CREDIT_CARD" && !isArchived,
  );

  return accounts.map((account) => {
    if (account.type !== "CREDIT_CARD") {
      return { ...account, limitLeft: null, isLimitShared: false };
    }

    const ownerId = account.limitAccountId ?? account.id;
    const limit = accounts.find(({ id }) => id === ownerId)?.creditLimit;
    const group = cards.filter(
      ({ id, limitAccountId }) => (limitAccountId ?? id) === ownerId,
    );
    const due = group.reduce(
      (total, { balance }) => total + Math.max(0, -balance),
      0,
    );

    return {
      ...account,
      limitLeft: limit ? limit - due : null,
      isLimitShared:
        account.limitAccountId !== null ||
        group.some(({ id }) => id !== account.id),
    };
  });
}

export function getLimitOwners(accounts: AccountView[], id: string | null) {
  return accounts.some(({ limitAccountId }) => id && limitAccountId === id)
    ? []
    : accounts.filter(
        (account) =>
          account.type === "CREDIT_CARD" &&
          !account.isArchived &&
          !account.limitAccountId &&
          account.id !== id,
      );
}
