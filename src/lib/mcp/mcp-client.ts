const NAME_LENGTH = 60;

export function getClientName({
  clientId,
  name,
}: {
  clientId: string;
  name: string | null;
}) {
  const text = name?.replace(/\p{C}/gu, "").trim().slice(0, NAME_LENGTH);

  if (text) {
    return text;
  }

  return URL.canParse(clientId) ? new URL(clientId).hostname : "Unnamed app";
}

export function getDestination(redirectUri: string) {
  if (!URL.canParse(redirectUri)) {
    return "an unknown address";
  }

  const { protocol, hostname } = new URL(redirectUri);

  if (["localhost", "127.0.0.1", "[::1]"].includes(hostname)) {
    return "an app on this computer";
  }

  return protocol === "https:" ? hostname : `an app (${protocol}//)`;
}
