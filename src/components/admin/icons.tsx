/** Inline icon set for the admin nav — stroked, rounded, Pinterest-plain. */
const base = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.7,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
};

export type IconName =
  | "grid"
  | "chart"
  | "play"
  | "layers"
  | "spool"
  | "book"
  | "chat"
  | "more"
  | "refresh"
  | "external"
  | "logout";

export function Icon({ name, className = "h-5 w-5" }: { name: IconName; className?: string }) {
  return (
    <svg {...base} className={className}>
      {name === "grid" && (
        <>
          <rect x="3" y="3" width="7.5" height="7.5" rx="2" />
          <rect x="13.5" y="3" width="7.5" height="7.5" rx="2" />
          <rect x="3" y="13.5" width="7.5" height="7.5" rx="2" />
          <rect x="13.5" y="13.5" width="7.5" height="7.5" rx="2" />
        </>
      )}
      {name === "chart" && (
        <>
          <path d="M4 20h16" />
          <path d="M7 16.5V11" />
          <path d="M12 16.5V6.5" />
          <path d="M17 16.5v-4" />
        </>
      )}
      {name === "play" && (
        <>
          <rect x="2.5" y="4.5" width="19" height="15" rx="3" />
          <path d="M10 9.2v5.6l4.6-2.8L10 9.2Z" />
        </>
      )}
      {name === "layers" && (
        <>
          <path d="M12 3 3 7.6l9 4.6 9-4.6L12 3Z" />
          <path d="m3 12.4 9 4.6 9-4.6" />
          <path d="m3 16.9 9 4.6 9-4.6" />
        </>
      )}
      {name === "spool" && (
        <>
          <rect x="7" y="3" width="10" height="18" rx="1.5" />
          <path d="M7 7h10M7 17h10" />
          <path d="M9.5 10.5c1.7.9 3.3.9 5 0M9.5 13.5c1.7.9 3.3.9 5 0" />
        </>
      )}
      {name === "book" && (
        <>
          <path d="M12 6.5C10.5 5.2 8.5 4.7 6 4.9c-.6 0-1 .5-1 1.1v10.4c0 .6.5 1.1 1.1 1 2.3-.2 4.2.3 5.9 1.6 1.7-1.3 3.6-1.8 5.9-1.6.6 0 1.1-.4 1.1-1V6c0-.6-.4-1.1-1-1.1-2.5-.2-4.5.3-6 1.6Z" />
          <path d="M12 6.5V19" />
        </>
      )}
      {name === "chat" && (
        <path d="M20.5 11.4c0 3.9-3.8 7-8.5 7-1 0-2-.1-2.9-.4l-5 1.6 1.7-4.2a6.6 6.6 0 0 1-2.3-4.9c0-3.9 3.8-7 8.5-7s8.5 3.1 8.5 7Z" />
      )}
      {name === "more" && (
        <>
          <circle cx="5.5" cy="12" r="1.3" />
          <circle cx="12" cy="12" r="1.3" />
          <circle cx="18.5" cy="12" r="1.3" />
        </>
      )}
      {name === "refresh" && (
        <>
          <path d="M20 12a8 8 0 1 1-2.34-5.66" />
          <path d="M20 4.5v4.2h-4.2" />
        </>
      )}
      {name === "external" && (
        <>
          <path d="M14 4h6v6" />
          <path d="M20 4 11 13" />
          <path d="M18 14v4.5A1.5 1.5 0 0 1 16.5 20h-11A1.5 1.5 0 0 1 4 18.5v-11A1.5 1.5 0 0 1 5.5 6H10" />
        </>
      )}
      {name === "logout" && (
        <>
          <path d="M14 4h4.5A1.5 1.5 0 0 1 20 5.5v13a1.5 1.5 0 0 1-1.5 1.5H14" />
          <path d="M10 16l-4-4 4-4" />
          <path d="M6 12h10" />
        </>
      )}
    </svg>
  );
}
