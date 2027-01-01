import type { CategoryInput } from "@/types/category/category.types";

export const CATEGORY_NAME_LENGTH = 30;

export const CATEGORY_ORDER_LIMIT = 500;

export const TAG_NAME_LENGTH = 30;

export const DEFAULT_CATEGORIES: CategoryInput[] = [
  { type: "EXPENSE", name: "Food", icon: "food", tone: "orange" },
  { type: "EXPENSE", name: "Groceries", icon: "groceries", tone: "green" },
  { type: "EXPENSE", name: "Transport", icon: "car", tone: "blue" },
  { type: "EXPENSE", name: "Shopping", icon: "shopping", tone: "pink" },
  { type: "EXPENSE", name: "Bills", icon: "bills", tone: "yellow" },
  { type: "EXPENSE", name: "Home", icon: "home", tone: "violet" },
  { type: "EXPENSE", name: "Health", icon: "health", tone: "red" },
  { type: "EXPENSE", name: "Fun", icon: "entertainment", tone: "violet" },
  { type: "EXPENSE", name: "Travel", icon: "travel", tone: "blue" },
  { type: "EXPENSE", name: "Other", icon: "other", tone: "gray" },
  { type: "INCOME", name: "Salary", icon: "salary", tone: "green" },
  { type: "INCOME", name: "Investments", icon: "investment", tone: "blue" },
  { type: "INCOME", name: "Refunds", icon: "refund", tone: "orange" },
  { type: "INCOME", name: "Other", icon: "other", tone: "gray" },
];
