"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Bell, Loader2 } from "lucide-react";

type Item = {
  id: string;
  title: string;
  body: string;
  href: string;
  read: boolean;
  createdAt: string;
};

/**
 * The bell in the navbar.
 *
 * Loaded once when the menu is first opened, not on every page view: the
 * count matters, the contents do not until somebody looks. There is no
 * polling — a student who leaves a tab open for an hour is not worth a request
 * a minute, and anything genuinely urgent goes out by email.
 */
export function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [items, setItems] = useState<Item[]>([]);
  const [unread, setUnread] = useState(0);
  const loaded = useRef(false);
  const boxRef = useRef<HTMLDivElement>(null);

  // The badge is fetched once on mount so an unread count shows without a tap.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/notifications");
        if (!res.ok) return;
        const body = await res.json();
        if (cancelled) return;
        setItems(body.notifications ?? []);
        setUnread(body.unread ?? 0);
        loaded.current = true;
      } catch {
        /* The bell is not important enough to report a failure over. */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Clicking anywhere else closes the menu.
  useEffect(() => {
    if (!open) return;
    function onClick(event: MouseEvent) {
      if (!boxRef.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [open]);

  async function toggle() {
    const next = !open;
    setOpen(next);
    if (!next) return;

    if (!loaded.current) {
      setLoading(true);
      try {
        const res = await fetch("/api/notifications");
        const body = await res.json();
        setItems(body.notifications ?? []);
        loaded.current = true;
      } catch {
        /* ignored */
      } finally {
        setLoading(false);
      }
    }

    // Opening the list is the acknowledgement; the badge clears immediately
    // and the server catches up.
    if (unread > 0) {
      setUnread(0);
      setItems((cur) => cur.map((i) => ({ ...i, read: true })));
      void fetch("/api/notifications", { method: "POST" });
    }
  }

  return (
    <div ref={boxRef} className="relative">
      <button
        type="button"
        onClick={toggle}
        aria-label={unread > 0 ? `Notifications, ${unread} unread` : "Notifications"}
        aria-expanded={open}
        className="relative grid size-9 place-items-center rounded-full text-ink-500 transition-colors hover:bg-ink-100 hover:text-ink-900"
      >
        <Bell className="size-5" />
        {unread > 0 && (
          <span className="absolute -right-0.5 -top-0.5 grid min-w-[18px] place-items-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-11 z-50 w-80 overflow-hidden rounded-2xl border border-ink-200 bg-white shadow-lift">
          <p className="border-b border-ink-200 px-4 py-3 text-sm font-bold text-ink-900">
            Notifications
          </p>

          {loading ? (
            <p className="flex items-center justify-center gap-2 px-4 py-8 text-sm text-ink-400">
              <Loader2 className="size-4 animate-spin" />
              Loading
            </p>
          ) : items.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-ink-400">
              Nothing yet. New tests and payment updates show up here.
            </p>
          ) : (
            <ul className="max-h-96 divide-y divide-ink-200 overflow-y-auto">
              {items.map((item) => {
                const inner = (
                  <>
                    <p className="text-sm font-semibold text-ink-900">{item.title}</p>
                    {item.body && (
                      <p className="mt-0.5 text-xs leading-relaxed text-ink-500">
                        {item.body}
                      </p>
                    )}
                    <p className="mt-1 text-[11px] text-ink-400">
                      {new Date(item.createdAt).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "short",
                      })}
                    </p>
                  </>
                );

                return (
                  <li key={item.id}>
                    {item.href ? (
                      <Link
                        href={item.href}
                        onClick={() => setOpen(false)}
                        className="block px-4 py-3 transition-colors hover:bg-ink-50"
                      >
                        {inner}
                      </Link>
                    ) : (
                      <div className="px-4 py-3">{inner}</div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
