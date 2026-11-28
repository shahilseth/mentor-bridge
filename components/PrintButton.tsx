"use client";

/** CR5: the poster page's "Print" button. Screen-only (print:hidden from the parent). */
export default function PrintButton() {
  return (
    <>
      <button
        type="button"
        onClick={() => window.print()}
        className="flex h-[54px] flex-1 items-center justify-center rounded-md bg-gradient-to-b from-blue-600 to-blue-700 text-[16px] font-bold text-white shadow-btn"
      >
        Print
      </button>
      <noscript>
        <p className="mt-2 text-[14px] text-ink-2">
          Use your browser&apos;s Print option (usually Ctrl+P or Cmd+P) to print this poster.
        </p>
      </noscript>
    </>
  );
}
