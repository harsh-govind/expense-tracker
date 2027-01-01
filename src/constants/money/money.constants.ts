export const AMOUNTS_KEY = "amounts-hidden";

export const AMOUNT_MASK = "*****";

export const AMOUNTS_SCRIPT = `try{if(localStorage.getItem("${AMOUNTS_KEY}")==="1")document.documentElement.dataset.amounts="hidden"}catch{}`;
