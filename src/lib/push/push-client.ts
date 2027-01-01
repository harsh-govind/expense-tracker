import { ONESIGNAL_SCRIPT_URL } from "@/constants/notification/notification.constants";
import type { OneSignalSdk } from "@/types/push/push.types";

const PUSH_KEY = "push-enabled";

const LOAD_TIMEOUT_MS = 15_000;

let loading: Promise<OneSignalSdk> | null = null;

export function isPushRemembered() {
  try {
    return window.localStorage.getItem(PUSH_KEY) === "1";
  } catch {
    return false;
  }
}

function rememberPush(isOn: boolean) {
  try {
    if (isOn) {
      window.localStorage.setItem(PUSH_KEY, "1");
    } else {
      window.localStorage.removeItem(PUSH_KEY);
    }
  } catch {}
}

export function loadPush(appId: string, userId: string) {
  loading ??= new Promise<OneSignalSdk>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = ONESIGNAL_SCRIPT_URL;
    script.defer = true;
    script.onerror = () => reject(new Error("OneSignal didn't load"));
    window.setTimeout(
      () => reject(new Error("OneSignal took too long")),
      LOAD_TIMEOUT_MS,
    );
    window.OneSignalDeferred = window.OneSignalDeferred ?? [];
    window.OneSignalDeferred.push(async (sdk) => {
      try {
        await sdk.init({
          appId,
          serviceWorkerPath: "push/onesignal/OneSignalSDKWorker.js",
          serviceWorkerParam: { scope: "/push/onesignal/" },
          allowLocalhostAsSecureOrigin:
            window.location.hostname === "localhost",
        });
        await sdk.login(userId);
        resolve(sdk);
      } catch (error) {
        reject(error);
      }
    });
    document.head.append(script);
  }).catch((error) => {
    loading = null;
    throw error;
  });

  return loading;
}

export async function setPush(sdk: OneSignalSdk, isOn: boolean) {
  const { PushSubscription } = sdk.User;
  await (isOn ? PushSubscription.optIn() : PushSubscription.optOut());
  const isEnabled =
    isOn && sdk.Notifications.permission && PushSubscription.optedIn !== false;
  rememberPush(isEnabled);
  return isEnabled;
}

export async function forgetPush() {
  if (!loading) {
    return;
  }

  try {
    await (await loading).logout();
  } catch {}

  rememberPush(false);
}
