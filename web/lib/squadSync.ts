import type { MemberPreferences, OrderPaymentStatus } from "./swiggyMcpMock";

export const SQUAD_SYNC_CHANNEL = "hostel-squad-sync" as const;
const SQUAD_EVENT_STORAGE_KEY = "hostel-squad-sync:event";
const SQUAD_META_STORAGE_PREFIX = "hostel-squad-sync:meta:";

export type SquadSyncEvent =
  | {
      type: "MEMBER_JOINED";
      squadCode: string;
      member: MemberPreferences;
      timestamp: string;
    }
  | {
      type: "CART_UPDATED";
      squadCode: string;
      restaurantId: string;
      restaurantName: string;
      itemCount: number;
      itemTotal: number;
      timestamp: string;
    }
  | {
      type: "PAYMENT_UPDATED";
      squadCode: string;
      memberId: string;
      status: OrderPaymentStatus;
      timestamp: string;
    };

export interface SquadSessionMeta {
  squadCode: string;
  wing: string;
  restaurantId: string;
  restaurantName: string;
  closesAtSeconds: number;
}

export function publishSquadEvent(event: SquadSyncEvent): void {
  if (typeof window === "undefined") return;

  try {
    if ("BroadcastChannel" in window) {
      const channel = new BroadcastChannel(SQUAD_SYNC_CHANNEL);
      channel.postMessage(event);
      channel.close();
    }
  } catch {
    // Ignore BroadcastChannel errors in restricted contexts
  }

  try {
    window.localStorage.setItem(SQUAD_EVENT_STORAGE_KEY, JSON.stringify(event));
  } catch {
    // Ignore localStorage quota/privacy errors
  }
}

export function subscribeSquadEvents(onEvent: (event: SquadSyncEvent) => void): () => void {
  if (typeof window === "undefined") {
    return () => {};
  }

  let channel: BroadcastChannel | null = null;
  try {
    if ("BroadcastChannel" in window) {
      channel = new BroadcastChannel(SQUAD_SYNC_CHANNEL);
      channel.onmessage = (msg: MessageEvent<SquadSyncEvent>) => {
        if (msg.data && typeof msg.data === "object" && "type" in msg.data) {
          onEvent(msg.data);
        }
      };
    }
  } catch {
    channel = null;
  }

  const handleStorage = (e: StorageEvent) => {
    if (e.key !== SQUAD_EVENT_STORAGE_KEY || !e.newValue) return;
    try {
      const parsed = JSON.parse(e.newValue) as SquadSyncEvent;
      if (parsed && typeof parsed === "object" && "type" in parsed) {
        onEvent(parsed);
      }
    } catch {
      // Ignore malformed JSON
    }
  };

  window.addEventListener("storage", handleStorage);

  return () => {
    window.removeEventListener("storage", handleStorage);
    if (channel) {
      channel.close();
    }
  };
}

export function saveSquadSessionMeta(meta: SquadSessionMeta): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(`${SQUAD_META_STORAGE_PREFIX}${meta.squadCode}`, JSON.stringify(meta));
  } catch {
    // Ignore localStorage errors
  }
}

export function loadSquadSessionMeta(squadCode: string): SquadSessionMeta | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(`${SQUAD_META_STORAGE_PREFIX}${squadCode}`);
    if (!raw) return null;
    return JSON.parse(raw) as SquadSessionMeta;
  } catch {
    return null;
  }
}
