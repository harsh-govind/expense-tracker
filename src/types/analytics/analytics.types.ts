import type { IconName } from "@/types/icon/icon.types";
import type { ToneName } from "@/types/icon/tone.types";

export type AnalyticsRange = "month" | "year";

export interface AnalyticsPeriod {
  range: AnalyticsRange;
  value: string;
  label: string;
  start: string;
  end: string;
  previousStart: string;
  previousEnd: string;
  previousLabel: string;
  previousHref: string;
  nextHref: string | null;
}

export interface BarPoint {
  key: string;
  label: string;
  axisLabel: string;
  value: number;
}

export interface FlowPoint {
  key: string;
  label: string;
  axisLabel: string;
  income: number;
  spent: number;
}

export interface BreakdownItem {
  id: string;
  name: string;
  value: number;
  href: string | null;
  icon?: IconName;
  tone?: ToneName;
}

export interface AnalyticsView {
  spent: number;
  income: number;
  previousSpent: number;
  trend: BarPoint[];
  flow: FlowPoint[];
  categories: BreakdownItem[];
  accounts: BreakdownItem[];
  tags: BreakdownItem[];
}

export interface BarChartProps {
  title: string;
  points: BarPoint[];
}

export interface FlowChartProps {
  points: FlowPoint[];
}

export interface BreakdownProps {
  items: BreakdownItem[];
}

export interface ChartTableProps {
  columns: string[];
  rows: { key: string; cells: string[] }[];
}

export interface AnalyticsPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}
