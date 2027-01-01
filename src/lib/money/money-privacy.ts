import { AMOUNTS_KEY } from "@/constants/money/money.constants";

const listeners = new Set<() => void>();

function apply(isHidden: boolean) {
  if (isHidden) {
    document.documentElement.dataset.amounts = "hidden";
  } else {
    delete document.documentElement.dataset.amounts;
  }

  listeners.forEach((listener) => listener());
}

function handleStorage({ key, newValue }: StorageEvent) {
  if (key === AMOUNTS_KEY) {
    apply(newValue === "1");
  }
}

export function areAmountsHidden() {
  return document.documentElement.dataset.amounts === "hidden";
}

export function setAmountsHidden(isHidden: boolean) {
  try {
    if (isHidden) {
      window.localStorage.setItem(AMOUNTS_KEY, "1");
    } else {
      window.localStorage.removeItem(AMOUNTS_KEY);
    }
  } catch {}

  apply(isHidden);
}

export function watchAmounts(onChange: () => void) {
  if (!listeners.size) {
    window.addEventListener("storage", handleStorage);
  }

  listeners.add(onChange);

  return () => {
    listeners.delete(onChange);

    if (!listeners.size) {
      window.removeEventListener("storage", handleStorage);
    }
  };
}
