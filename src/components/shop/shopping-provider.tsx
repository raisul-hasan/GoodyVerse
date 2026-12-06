"use client";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  startTransition,
  type ReactNode,
  type RefObject,
} from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  requestShopping,
  ShoppingClientError,
  type ShoppingAction,
} from "@/server/shopping/client";
import type { ShoppingState } from "@/server/shopping/schemas";
type Reply = Awaited<ReturnType<typeof requestShopping>>;
type ShoppingContext = {
  enabled: boolean;
  checkoutEnabled: boolean;
  vatNotice: string | null;
  viewerVersion: number;
  state: ShoppingState | null;
  pending: boolean;
  error: string;
  message: string;
  drawerOpen: boolean;
  setDrawerOpen: (open: boolean) => void;
  openCart: (trigger?: HTMLElement) => void;
  cartReturnFocusRef: RefObject<HTMLElement | null>;
  refresh: () => Promise<void>;
  reset: () => void;
  mutate: (
    action: ShoppingAction,
    data?: Record<string, unknown>,
  ) => Promise<Reply>;
};
const Context = createContext<ShoppingContext | null>(null);
export const useShopping = () => useContext(Context);
export function ShoppingProvider({
  enabled,
  checkoutEnabled = false,
  vatNotice = null,
  children,
}: {
  enabled: boolean;
  checkoutEnabled?: boolean;
  vatNotice?: string | null;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const active =
    enabled &&
    !pathname.startsWith("/admin") &&
    !pathname.startsWith("/sign-in/admin") &&
    !pathname.startsWith("/dev/");
  const [state, setState] = useState<ShoppingState | null>(null);
  const [viewerVersion, setViewerVersion] = useState(0);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const current = useRef<ShoppingState | null>(null);
  const epoch = useRef(0);
  const sequence = useRef(0);
  const channel = useRef<BroadcastChannel | null>(null);
  const cartReturnFocusRef = useRef<HTMLElement | null>(null);
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const retry = useRef<{ key: string; body: Record<string, unknown> } | null>(
    null,
  );
  const resetLocal = useCallback(() => {
    epoch.current++;
    setViewerVersion((version) => version + 1);
    sequence.current++;
    current.current = null;
    retry.current = null;
    setState(null);
    setError("");
    setMessage("");
    setDrawerOpen(false);
  }, []);
  const reset = useCallback(() => {
    resetLocal();
    channel.current?.postMessage("viewer-changed");
  }, [resetLocal]);
  const refresh = useCallback(async () => {
    if (!active) return;
    const order = ++sequence.current;
    const viewer = epoch.current;
    try {
      const reply = await requestShopping("state");
      if (order !== sequence.current || viewer !== epoch.current) return;
      if (!reply.state) throw new Error("Shopping could not be refreshed.");
      current.current = reply.state;
      // Background refresh must not interrupt hydration of streamed page children.
      startTransition(() => {
        setState(reply.state!);
        setError("");
      });
    } catch (failure) {
      if (order !== sequence.current || viewer !== epoch.current) return;
      current.current = null;
      setState(null);
      setError(
        failure instanceof Error
          ? failure.message
          : "Please refresh your lists.",
      );
    }
  }, [active]);
  useEffect(() => {
    if (!active) return;
    const start = window.setTimeout(() => void refresh(), 0);
    const update = () => {
      void refresh();
    };
    window.addEventListener("focus", update);
    window.addEventListener("pageshow", update);
    const events =
      typeof BroadcastChannel === "undefined"
        ? null
        : new BroadcastChannel("goody-verse-shopping");
    channel.current = events;
    if (events)
      events.onmessage = (event: MessageEvent<unknown>) => {
        if (event.data === "viewer-changed") resetLocal();
        if (event.data === "viewer-changed" || event.data === "list-changed")
          void refresh();
      };
    return () => {
      window.removeEventListener("focus", update);
      window.removeEventListener("pageshow", update);
      events?.close();
      if (channel.current === events) channel.current = null;
      window.clearTimeout(start);
    };
  }, [active, pathname, refresh, resetLocal]);
  const mutate = useCallback(
    async (action: ShoppingAction, data: Record<string, unknown> = {}) => {
      const viewer = epoch.current;
      setPending(true);
      setError("");
      setMessage("");
      const execute = async () => {
        if (!active || viewer !== epoch.current)
          throw new ShoppingClientError(
            "Your shopping view changed. Review it and try again.",
            409,
          );
        if (!current.current) {
          const initial = await requestShopping("state");
          if (viewer !== epoch.current)
            throw new ShoppingClientError("Your shopping view changed.", 409);
          current.current = initial.state ?? null;
        }
        if (!current.current)
          throw new ShoppingClientError(
            "Shopping could not be refreshed.",
            503,
          );
        const key = JSON.stringify({ action, data });
        const cartAction = [
          "add",
          "update",
          "remove",
          "add-favorites",
        ].includes(action);
        const version = [
          "favorite-save",
          "favorite-remove",
          "share-create",
          "share-revoke",
        ].includes(action)
          ? current.current.wishlistVersion
          : current.current.cartVersion;
        const body =
          retry.current?.key === key
            ? retry.current.body
            : {
                ...data,
                ...(action === "merge"
                  ? {}
                  : { expectedVersion: data.expectedVersion ?? version }),
                ...(cartAction ? { requestId: crypto.randomUUID() } : {}),
              };
        try {
          const reply = await requestShopping(action, body);
          if (viewer !== epoch.current)
            throw new ShoppingClientError(
              "Your shopping view changed. Review it before continuing.",
              409,
            );
          sequence.current++;
          retry.current = null;
          if (reply.state) {
            current.current = reply.state;
            setState(reply.state);
          }
          setError("");
          setMessage(
            reply.result
              ? `${reply.result.added} added; ${reply.result.skipped} unavailable or at the limit; ${reply.result.needsOption} need an option.`
              : action === "favorite-save"
                ? "Saved to favorites."
                : action === "favorite-remove"
                  ? "Removed from favorites."
                  : "Your list is updated.",
          );
          channel.current?.postMessage("list-changed");
          return reply;
        } catch (failure) {
          if (
            failure instanceof ShoppingClientError &&
            (failure.status === 0 || failure.status >= 500)
          )
            retry.current = { key, body };
          else retry.current = null;
          if (viewer === epoch.current) {
            setError(
              failure instanceof Error ? failure.message : "Please try again.",
            );
            await refresh();
          }
          throw failure;
        }
      };
      // Serialize first writes across tabs before the server issues an httpOnly owner cookie.
      const locked = () =>
        navigator.locks
          ? navigator.locks.request("goody-verse-shopping-write", execute)
          : execute();
      const job = queue.current.then(locked, locked);
      queue.current = job.catch(() => undefined);
      try {
        return await job;
      } finally {
        setPending(false);
      }
    },
    [active, refresh],
  );
  const openCart = useCallback(
    (trigger?: HTMLElement) => {
      cartReturnFocusRef.current =
        trigger ??
        (document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null);
      setDrawerOpen(true);
      void refresh();
    },
    [refresh],
  );
  return (
    <Context.Provider
      value={{
        enabled: active,
        checkoutEnabled,
        vatNotice: active ? vatNotice : null,
        viewerVersion,
        state,
        pending,
        error,
        message,
        drawerOpen,
        setDrawerOpen,
        openCart,
        cartReturnFocusRef,
        refresh,
        reset,
        mutate,
      }}
    >
      {active && state?.pendingMerge && (
        <aside className="announcement">
          <p role="status">
            Your guest items are safe and need review.{" "}
            <Link href="/cart" prefetch={false}>
              Review your cart
            </Link>
          </p>
        </aside>
      )}
      {children}
      {active && message && (
        <p className="sr-only" role="status" aria-live="polite">
          {message}
        </p>
      )}
    </Context.Provider>
  );
}
