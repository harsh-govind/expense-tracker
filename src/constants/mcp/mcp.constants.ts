export const MCP_SCOPES = {
  read: "expenses:read",
  write: "expenses:write",
  stayConnected: "offline_access",
} as const;

export const MCP_ME = "me";

export const MCP_LOG_PAGE_SIZE = 50;

export const MCP_LOG_MAX_RESULTS = 1000;

export const MCP_LOG_DAYS = 90;

export const MCP_LOG_FILTERS = [
  { value: "all", label: "All" },
  { value: "changes", label: "Changes" },
  { value: "failed", label: "Failed" },
] as const;

export const MCP_INSTRUCTIONS = `Manage the signed-in person's expense tracker.

- Amounts are in Indian rupees (₹), for example 250.5. Dates are YYYY-MM-DD in India time.
- Call get_overview first. It has today's date and the names of accounts, categories, tags, people and budgets.
- Accounts, categories and people can be given by name or id. Entries, settlements and budgets need an id.
- Paying a credit card bill or moving money between accounts is a TRANSFER, not an expense.
- When an expense is split, my_share is what counts as the person's own spending.
- just_a_record entries are kept in the log only and count nowhere. For past transactions, ask whether they should count.
- Check with the person before deleting anything they didn't ask you to delete.`;
