import type { IconShape } from "@/types/icon/icon.types";

export const PICKER_ICONS = {
  food: {
    tint: "M3 12h18a9 9 0 0 1-6 8.5H9A9 9 0 0 1 3 12z",
    line: "M9 8c0-1.5 1.5-1.5 1.5-3M14 8c0-1.5 1.5-1.5 1.5-3",
  },
  groceries: {
    tint: "M4 10h16l-1.6 9.2a1 1 0 0 1-1 .8H6.6a1 1 0 0 1-1-.8z",
    line: "M8 10l3-6M16 10l-3-6M10 14v2.5M14 14v2.5",
  },
  coffee: {
    tint: "M5 9h11v6a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4z",
    line: "M16 10.5h1.5a2.5 2.5 0 0 1 0 5H16M8.5 6V4M12.5 6V4",
  },
  home: {
    tint: "M4 11l8-7 8 7v8a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z",
    line: "M10 20v-5h4v5",
  },
  bills: { tint: "M13 3L5 14h6l-1 7 8-11h-6z" },
  car: {
    tint: "M4 12l1.8-5a1.5 1.5 0 0 1 1.4-1h9.6a1.5 1.5 0 0 1 1.4 1L20 12v5H4z",
    line: "M4 12h16M6 17v2M18 17v2M7.5 14.5h.01M16.5 14.5h.01",
  },
  fuel: {
    tint: "M5 20V5.5A1.5 1.5 0 0 1 6.5 4h6A1.5 1.5 0 0 1 14 5.5V20z",
    line: "M4 20h11M7.5 7.5h4v3h-4zM14 11h1.5a1.5 1.5 0 0 1 1.5 1.5V16a1.5 1.5 0 0 0 3 0V9l-3-3",
  },
  travel: {
    tint: "M10.5 13.5L3 11l1.5-1.5 7 .5L16 5.5a1.8 1.8 0 0 1 2.5 2.5L14 12.5l.5 7L13 21z",
  },
  shopping: {
    tint: "M5 8h14l-.8 11a1 1 0 0 1-1 1H6.8a1 1 0 0 1-1-1z",
    line: "M9 10.5V7a3 3 0 0 1 6 0v3.5",
  },
  clothes: { tint: "M8 4L3 7l2 4 2-1v10h10V10l2 1 2-4-5-3a4 4 0 0 1-8 0z" },
  health: {
    tint: "M12 20S4 15 4 9.5A4.5 4.5 0 0 1 12 7a4.5 4.5 0 0 1 8 2.5C20 15 12 20 12 20z",
    line: "M8 12h2l1-2 2 4 1-2h2",
  },
  fitness: {
    tint: "M6 7h3v10H6zM15 7h3v10h-3z",
    line: "M9 12h6M3.5 10v4M20.5 10v4",
  },
  entertainment: {
    tint: "M4 7h16v3a2 2 0 0 0 0 4v3H4v-3a2 2 0 0 0 0-4z",
    line: "M14 7v1.5M14 11.2v1.6M14 15.5V17",
  },
  games: {
    tint: "M8 8h8a5 5 0 0 1 5 5v1.5a2.5 2.5 0 0 1-4.6 1.4L15.5 15h-7l-.9.9A2.5 2.5 0 0 1 3 14.5V13a5 5 0 0 1 5-5z",
    line: "M8 10.5v3M6.5 12h3M15.5 11h.01M17 13h.01",
  },
  education: {
    tint: "M12 7a4 4 0 0 0-4-2H4v13h5a3 3 0 0 1 3 2 3 3 0 0 1 3-2h5V5h-4a4 4 0 0 0-4 2z",
    line: "M12 7v13",
  },
  gift: {
    tint: "M4 8h16v4H4zM5.5 12h13v8h-13z",
    line: "M12 8v12M12 8S7 8 7 5.5 11 4 12 8zM12 8s5 0 5-2.5S13 4 12 8z",
  },
  party: {
    tint: "M4 20l4.5-11 6.5 6.5z",
    line: "M13 8c0-2 2-2 2-4M16 11c2 0 2-2 4-2M18.5 4v.01M20 14v.01M10.5 4.5v.01",
  },
  smile: {
    tint: "M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 1 0 0-17z",
    line: "M8.5 14a4 4 0 0 0 7 0M9 9.5v.5M15 9.5v.5",
  },
  beauty: {
    tint: "M11 4l1.9 5.1L18 11l-5.1 1.9L11 18l-1.9-5.1L4 11l5.1-1.9z",
    line: "M18.5 16v4M16.5 18h4",
  },
  pets: {
    tint: "M12 12c-3 0-5.5 3-5.5 5.3 0 1.7 1.3 2.7 2.8 2.7 1 0 1.7-.5 2.7-.5s1.7.5 2.7.5c1.5 0 2.8-1 2.8-2.7C17.5 15 15 12 12 12z",
    line: "M5 10a1.3 1.3 0 1 0 0 2.6A1.3 1.3 0 1 0 5 10zM9 5.5a1.3 1.3 0 1 0 0 2.6 1.3 1.3 0 1 0 0-2.6zM15 5.5a1.3 1.3 0 1 0 0 2.6 1.3 1.3 0 1 0 0-2.6zM19 10a1.3 1.3 0 1 0 0 2.6 1.3 1.3 0 1 0 0-2.6z",
  },
  phone: {
    tint: "M8 3h8a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z",
    line: "M11 18h2",
  },
  subscription: {
    line: "M4 12a8 8 0 0 1 14-5.3L20 9M20 4v5h-5M20 12a8 8 0 0 1-14 5.3L4 15M4 20v-5h5",
  },
  salary: {
    tint: "M5 8h14a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z",
    line: "M9 8V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V8M4 13h16M12 12v2",
  },
  investment: { line: "M4 18l5-6 4 3 7-9M15 6h5v5" },
  refund: { line: "M9 5L4 10l5 5M4 10h10a5 5 0 0 1 0 10h-3" },
  other: { tint: "M4 4h7.5l8.5 8.5-7.5 7.5L4 11.5z", line: "M8 8v.01" },
} satisfies Record<string, IconShape>;

export const INTERFACE_ICONS = {
  bank: {
    tint: "M4 10l8-6 8 6z",
    line: "M6 10v7M10 10v7M14 10v7M18 10v7M4 17h16M3 20h18",
  },
  card: {
    tint: "M5 5h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z",
    line: "M3 10h18M7 15h3",
  },
  cash: {
    tint: "M3 7h18v10H3z",
    line: "M12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 1 0 0-5zM6 12h.01M18 12h.01",
  },
  wallet: {
    tint: "M4 7h14a2 2 0 0 1 2 2v9a1 1 0 0 1-1 1H6a2 2 0 0 1-2-2z",
    line: "M4 7a2 2 0 0 1 2-2h10v2M16 13.5h.01",
  },
  eye: {
    line: "M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12zM12 9a3 3 0 1 0 0 6 3 3 0 1 0 0-6z",
  },
  eyeOff: {
    line: "M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12zM12 9a3 3 0 1 0 0 6 3 3 0 1 0 0-6zM4 4l16 16",
  },
  activity: { line: "M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01" },
  analytics: { line: "M5 20v-7M12 20V4M19 20v-11" },
  budget: {
    tint: "M15 3.5A8.5 8.5 0 0 1 20.5 9H15z",
    line: "M11 5a8 8 0 1 0 8 8h-8zM15 3.5A8.5 8.5 0 0 1 20.5 9H15z",
  },
  people: {
    tint: "M9 5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 1 0 0-7zM2.5 20a6.5 6.5 0 0 1 13 0z",
    line: "M16 5.5a3.5 3.5 0 0 1 0 6M18 14.5a6.5 6.5 0 0 1 3.5 5.5",
  },
  settings: {
    line: "M4 7h9M17 7h3M4 17h3M11 17h9M15 5a2 2 0 1 0 0 4 2 2 0 1 0 0-4zM9 15a2 2 0 1 0 0 4 2 2 0 1 0 0-4z",
  },
  transfer: { line: "M4 8h15M15 4l4 4-4 4M20 16H5M9 12l-4 4 4 4" },
  plus: { line: "M12 5v14M5 12h14" },
  close: { line: "M6 6l12 12M18 6L6 18" },
  back: { line: "M15 5l-7 7 7 7" },
  up: { line: "M5 15l7-7 7 7" },
  down: { line: "M5 9l7 7 7-7" },
  next: { line: "M9 5l7 7-7 7" },
  search: { line: "M11 4a7 7 0 1 0 0 14 7 7 0 1 0 0-14zM16 16l4 4" },
  goal: {
    tint: "M12 8a4 4 0 1 0 0 8 4 4 0 1 0 0-8z",
    line: "M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 1 0 0-17zM12 8a4 4 0 1 0 0 8 4 4 0 1 0 0-8zM12 12h.01",
  },
  camera: {
    tint: "M4 8h3.5L9 5.5h6L16.5 8H20v11H4z",
    line: "M4 8h3.5L9 5.5h6L16.5 8H20v11H4zM12 10a3 3 0 1 0 0 6 3 3 0 1 0 0-6z",
  },
  data: { line: "M7 4v13M4 14l3 3 3-3M17 20V7M14 10l3-3 3 3" },
  bell: {
    tint: "M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z",
    line: "M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15zM10 21h4",
  },
  repeat: {
    line: "M4 11V9a3 3 0 0 1 3-3h12M16 3l3 3-3 3M20 13v2a3 3 0 0 1-3 3H5M8 21l-3-3 3-3",
  },
  menu: { line: "M4 7h16M4 12h16M4 17h16" },
  history: {
    line: "M4 12a8 8 0 1 0 2.5-5.8M4 4v4h4M12 8v4.5l3 2",
  },
  copy: {
    tint: "M9 9h11v11H9z",
    line: "M9 9h11v11H9zM15 9V4H4v11h5",
  },
  plug: {
    tint: "M7 9h10v3a5 5 0 0 1-10 0z",
    line: "M7 9h10v3a5 5 0 0 1-10 0zM9.5 9V4M14.5 9V4M12 17v4",
  },
  lock: {
    tint: "M5 11h14v9H5z",
    line: "M5 11h14v9H5zM8 11V8a4 4 0 0 1 8 0v3M12 15v1.5",
  },
  calendar: {
    tint: "M4 6h16v4H4z",
    line: "M4 6h16v14H4zM4 10h16M8 3.5V6M16 3.5V6",
  },
  check: { line: "M5 12.5l4.5 4.5L19 7.5" },
  trash: {
    line: "M4 7h16M9 7V4.5h6V7M6.5 7l.8 12.5h9.4L17.5 7M10 11v5M14 11v5",
  },
  edit: { tint: "M4 20l1-4L16 5l3 3L8 19z", line: "M13.5 7.5l3 3" },
} satisfies Record<string, IconShape>;
