"use client";

import { useSession } from "next-auth/react";
import { NotificationBell } from "./NotificationBell";

/**
 * The bell, but only for someone signed in.
 *
 * Kept apart from NotificationBell so that component never has to think about
 * sessions, and so a signed-out visitor never fires a request to an endpoint
 * that can only answer 401.
 */
export function SessionBell() {
  const { status } = useSession();
  if (status !== "authenticated") return null;
  return <NotificationBell />;
}
