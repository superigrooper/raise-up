"use client";

export type AppIconName =
  | "brand"
  | "home"
  | "sun"
  | "moon"
  | "tournament"
  | "timer"
  | "tools"
  | "info"
  | "backup"
  | "contacts"
  | "book"
  | "rules"
  | "app"
  | "calculator"
  | "coins"
  | "repository"
  | "message";

interface AppIconProps {
  name: AppIconName;
  size?: number;
  className?: string;
}

export default function AppIcon({
  name,
  size = 20,
  className = "",
}: AppIconProps) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 32 32"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <title>Декоративная иконка</title>
      {name === "brand" && (
        <>
          <circle cx="16" cy="16" r="13" strokeWidth="1.7" />
          <circle
            cx="16"
            cy="16"
            r="9.7"
            stroke="var(--ru-color-accent)"
            strokeWidth="1.5"
          />
          <g stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">
            <path d="M16 2.8v2.1m0 22.2v2.1M2.8 16h2.1m22.2 0h2.1" />
            <path d="m6.8 6.8 1.5 1.5m15.4 15.4 1.5 1.5m0-18.4-1.5 1.5M8.3 23.7l-1.5 1.5" />
          </g>
          <path
            d="M10.8 12.1h5.7c0 1.9-.9 3.2-2.7 4.7l-3.1 2.6h6.1m.7-7.3h4.2l-3.6 7.3"
            stroke="var(--ru-color-accent)"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      )}
      {name === "home" && <path d="m4 14 12-10 12 10v14H5V14m8 14V18h6v10" />}
      {name === "sun" && (
        <>
          <circle cx="16" cy="16" r="5" />
          <path d="M16 3v3m0 20v3M3 16h3m20 0h3M6.8 6.8l2.1 2.1m14.2 14.2 2.1 2.1m0-18.4-2.1 2.1M8.9 23.1l-2.1 2.1" />
        </>
      )}
      {name === "moon" && (
        <path d="M26 20A11 11 0 0 1 12 6a11 11 0 1 0 14 14Z" />
      )}
      {name === "tournament" && (
        <path d="M10 5h12v7a6 6 0 0 1-12 0V5ZM10 8H5v3a5 5 0 0 0 5 5m12-8h5v3a5 5 0 0 1-5 5m-6 2v5m-5 4h10m-8-4h6" />
      )}
      {name === "timer" && (
        <>
          <circle cx="16" cy="18" r="11" />
          <path d="M16 11v7l5 3M12 3h8m-4 0v4" />
        </>
      )}
      {name === "tools" && (
        <>
          <path d="M5 7h22M5 16h22M5 25h22" />
          <circle cx="12" cy="7" r="2.5" fill="currentColor" stroke="none" />
          <circle cx="21" cy="16" r="2.5" fill="currentColor" stroke="none" />
          <circle cx="10" cy="25" r="2.5" fill="currentColor" stroke="none" />
        </>
      )}
      {name === "info" && (
        <>
          <circle cx="16" cy="16" r="12" />
          <path d="M16 14v8m0-13h.01" strokeWidth="2.4" />
        </>
      )}
      {name === "backup" && (
        <>
          <path d="M8 23h16a5 5 0 0 0 .4-10A8.5 8.5 0 0 0 8 11a6 6 0 0 0 0 12Z" />
          <path d="M16 25V15m-4 4 4-4 4 4" />
        </>
      )}
      {name === "contacts" && (
        <>
          <rect x="4" y="7" width="24" height="18" rx="2.5" />
          <path d="m5 9 11 9 11-9" />
        </>
      )}
      {name === "book" && (
        <path d="M16 8c-3-3-7-3-12-2v19c5-1 9-1 12 2m0-19c3-3 7-3 12-2v19c-5-1-9-1-12 2m0-19v19" />
      )}
      {name === "rules" && (
        <>
          <path d="M9 5h14v23H9a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3Zm-3 20a3 3 0 0 1 3-3h14" />
          <path d="m12 13 2.5 2.5L20 10" />
        </>
      )}
      {name === "app" && (
        <>
          <rect x="5" y="5" width="9" height="9" rx="1.5" />
          <rect x="18" y="5" width="9" height="9" rx="1.5" />
          <rect x="5" y="18" width="9" height="9" rx="1.5" />
          <rect x="18" y="18" width="9" height="9" rx="1.5" />
        </>
      )}
      {name === "calculator" && (
        <>
          <rect x="7" y="4" width="18" height="24" rx="2.5" />
          <path
            d="M11 9h10m-10 6h.01m5 0h.01m5 0h.01m-10 5h.01m5 0h.01m5 0h.01"
            strokeWidth="2.4"
          />
        </>
      )}
      {name === "coins" && (
        <>
          <ellipse cx="16" cy="9" rx="10" ry="4" />
          <path d="M6 9v6c0 2.2 4.5 4 10 4s10-1.8 10-4V9M6 15v6c0 2.2 4.5 4 10 4s10-1.8 10-4v-6" />
        </>
      )}
      {name === "repository" && (
        <>
          <circle cx="8" cy="8" r="3" />
          <circle cx="24" cy="24" r="3" />
          <circle cx="24" cy="8" r="3" />
          <path d="M11 8h7a6 6 0 0 1 6 6v7M8 11v13" />
        </>
      )}
      {name === "message" && (
        <>
          <path d="M27 15a11 11 0 0 1-11 11 12 12 0 0 1-5-.9L5 27l1.9-5A11 11 0 1 1 27 15Z" />
          <path d="M11 15h.01m5-.01h.01m5 0h.01" strokeWidth="2.5" />
        </>
      )}
    </svg>
  );
}
