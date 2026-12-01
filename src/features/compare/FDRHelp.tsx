import { useId, useRef } from "react";

export function FDRHelp() {
  const id = useId();
  const panel = useRef<HTMLDivElement>(null);

  function position(button: HTMLButtonElement) {
    const popover = panel.current;
    if (!popover) return;
    const rect = button.getBoundingClientRect();
    const width = Math.min(288, window.innerWidth - 24);
    popover.style.left = `${Math.max(12, Math.min(rect.left, window.innerWidth - width - 12))}px`;
    const roomBelow = window.innerHeight - rect.bottom - 12;
    const roomAbove = rect.top - 12;
    const above = roomBelow < 210 && roomAbove > roomBelow;
    popover.style.maxHeight = `${Math.max(0, above ? roomAbove : roomBelow)}px`;
    popover.style.top = above ? "auto" : `${rect.bottom + 5}px`;
    popover.style.bottom = above
      ? `${window.innerHeight - rect.top + 5}px`
      : "auto";
  }

  return (
    <>
      {" "}
      <button
        type="button"
        aria-label="About Final Drive Ratio"
        aria-describedby={id}
        popoverTarget={id}
        className="inline-flex min-h-8 min-w-8 items-center justify-center rounded-full text-sm font-bold focus-visible:outline-2"
        onPointerEnter={(event) => {
          if (event.pointerType !== "mouse") return;
          position(event.currentTarget);
          panel.current?.showPopover?.();
        }}
        onFocus={(event) => {
          if (!event.currentTarget.matches(":focus-visible")) return;
          position(event.currentTarget);
          panel.current?.showPopover?.();
        }}
        onClick={(event) => position(event.currentTarget)}
      >
        <span
          aria-hidden="true"
          className="flex size-5 items-center justify-center rounded-full border"
        >
          i
        </span>
      </button>
      <div
        id={id}
        ref={panel}
        popover="auto"
        className="fixed m-0 w-72 max-w-[calc(100vw-1.5rem)] overflow-y-auto rounded border bg-[var(--surface)] p-3 text-sm font-normal text-slate-900 shadow-lg"
      >
        <strong>Final Drive Ratio (FDR)</strong>
        <p>
          The number of motor revolutions required for one wheel revolution. A
          higher FDR means lower wheel speed and greater torque multiplication
          at the same motor RPM. A lower FDR means higher wheel speed.
        </p>
      </div>
    </>
  );
}
