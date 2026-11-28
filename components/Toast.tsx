"use client";

import { useEffect, useState } from "react";

const MESSAGES: Record<string, string> = {
  approved: "Sign-up approved and published.",
  rejected: "Sign-up rejected.",
  verified: "Marked as verified today.",
  published: "Listing published.",
  unpublished: "Listing unpublished.",
};

/**
 * design.md §6 "Toast": inline success after an admin action, not an alert() (CR6). Captures
 * `?msg=` into local state on mount so it survives for its own 3s regardless of what the URL
 * does afterward — an earlier version also stripped `?msg=` via router.replace, but that
 * triggers a server re-render that races the hide timer and made the toast disappear almost
 * immediately. Leaving `msg` in the URL after a refresh/back is a minor, acceptable trade-off.
 */
export default function Toast({ code }: { code: string | undefined }) {
  const [message] = useState(() => (code && MESSAGES[code] ? MESSAGES[code] : null));
  const [visible, setVisible] = useState(Boolean(message));

  useEffect(() => {
    if (!message) return;
    const hide = setTimeout(() => setVisible(false), 3000);
    return () => clearTimeout(hide);
  }, [message]);

  if (!message || !visible) return null;

  return (
    <div
      role="status"
      className="fixed inset-x-0 bottom-[84px] z-20 mx-auto w-fit max-w-[90vw] rounded-xl bg-navy px-4 py-3 text-[14.5px] text-white shadow-card md:bottom-6"
    >
      {message}
    </div>
  );
}
