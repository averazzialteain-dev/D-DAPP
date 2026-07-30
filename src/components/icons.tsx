import type { SVGProps } from "react";

type P = SVGProps<SVGSVGElement> & { size?: number };

function base({ size = 20, ...props }: P, children: React.ReactNode) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      {children}
    </svg>
  );
}

export const IconD20 = (p: P) =>
  base(
    p,
    <>
      <path d="M12 2 20.5 7v10L12 22 3.5 17V7L12 2Z" />
      <path d="M12 2 7.2 12.6 12 22l4.8-9.4L12 2Z" />
      <path d="M3.5 7l3.7 5.6M20.5 7l-3.7 5.6M7.2 12.6h9.6" />
    </>,
  );

export const IconSword = (p: P) =>
  base(
    p,
    <>
      <path d="M14.5 17.5 3 6V3h3l11.5 11.5" />
      <path d="M13 19l6-6" />
      <path d="M16 16l4 4" />
      <path d="M19 21l2-2" />
    </>,
  );

export const IconShield = (p: P) =>
  base(p, <path d="M12 22s8-3.5 8-10V5l-8-3-8 3v7c0 6.5 8 10 8 10Z" />);

export const IconScroll = (p: P) =>
  base(
    p,
    <>
      <path d="M8 21h9a3 3 0 0 0 3-3V6a3 3 0 0 0-3-3H6" />
      <path d="M8 21a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3h1v15a3 3 0 0 1-1 3Z" />
      <path d="M12 8h5M12 12h5" />
    </>,
  );

export const IconPack = (p: P) =>
  base(
    p,
    <>
      <path d="M5 8a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v11a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V8Z" />
      <path d="M9 5V4a3 3 0 0 1 6 0v1" />
      <path d="M5 12h14" />
      <path d="M12 12v3" />
    </>,
  );

export const IconMap = (p: P) =>
  base(
    p,
    <>
      <path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2Z" />
      <path d="M9 4v14M15 6v14" />
    </>,
  );

export const IconCompass = (p: P) =>
  base(
    p,
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="m15.5 8.5-2 5-5 2 2-5 5-2Z" />
    </>,
  );

export const IconFlame = (p: P) =>
  base(
    p,
    <path d="M12 22c4 0 7-2.8 7-7 0-3-2-5.5-3.5-7C14 6.5 13 4.5 13 2c-3 2-5 5-5 8-1-.8-1.7-2-2-3.5C4.7 8.2 4 10.5 4 13c0 5 4 9 8 9Z" />,
  );

export const IconSparkle = (p: P) =>
  base(
    p,
    <>
      <path d="M12 3v4M12 17v4M3 12h4M17 12h4" />
      <path d="M12 8.5 13.2 11l2.5 1-2.5 1L12 15.5 10.8 13l-2.5-1 2.5-1L12 8.5Z" />
    </>,
  );

export const IconHeart = (p: P) =>
  base(
    p,
    <path d="M12 20.5S4 15.5 4 9.8C4 6.9 6.2 5 8.5 5c1.6 0 2.9.8 3.5 2 .6-1.2 1.9-2 3.5-2C17.8 5 20 6.9 20 9.8c0 5.7-8 10.7-8 10.7Z" />,
  );

export const IconSkull = (p: P) =>
  base(
    p,
    <>
      <path d="M12 2a8 8 0 0 0-8 8c0 2.9 1.5 5 3 6v4h10v-4c1.5-1 3-3.1 3-6a8 8 0 0 0-8-8Z" />
      <circle cx="9" cy="10" r="1.4" />
      <circle cx="15" cy="10" r="1.4" />
      <path d="M12 14.5v2" />
    </>,
  );

export const IconCoin = (p: P) =>
  base(
    p,
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5v9M9.5 9.5c0-1 1.1-1.8 2.5-1.8s2.5.7 2.5 1.7c0 2.6-5 1.6-5 4.4 0 1 1.1 1.7 2.5 1.7s2.5-.8 2.5-1.8" />
    </>,
  );

export const IconPlus = (p: P) => base(p, <path d="M12 5v14M5 12h14" />);
export const IconMinus = (p: P) => base(p, <path d="M5 12h14" />);
export const IconX = (p: P) => base(p, <path d="m6 6 12 12M18 6 6 18" />);
export const IconCheck = (p: P) => base(p, <path d="m4.5 12.5 5 5L19.5 7" />);

export const IconTrash = (p: P) =>
  base(
    p,
    <>
      <path d="M4 7h16M9 7V4h6v3M6.5 7l1 13h9l1-13" />
      <path d="M10 11v5M14 11v5" />
    </>,
  );

export const IconPencil = (p: P) =>
  base(
    p,
    <>
      <path d="m14.5 5 4.5 4.5L8.5 20H4v-4.5L14.5 5Z" />
      <path d="m12.5 7 4.5 4.5" />
    </>,
  );

export const IconSearch = (p: P) =>
  base(
    p,
    <>
      <circle cx="11" cy="11" r="6.5" />
      <path d="m16 16 5 5" />
    </>,
  );

export const IconMenu = (p: P) => base(p, <path d="M4 7h16M4 12h16M4 17h16" />);

export const IconChevronDown = (p: P) => base(p, <path d="m6 9 6 6 6-6" />);

export const IconLogout = (p: P) =>
  base(
    p,
    <>
      <path d="M14 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h8" />
      <path d="m17 8 4 4-4 4M21 12H10" />
    </>,
  );

export const IconUser = (p: P) =>
  base(
    p,
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4.5 20.5c1.2-3.4 4-5 7.5-5s6.3 1.6 7.5 5" />
    </>,
  );

export const IconUsers = (p: P) =>
  base(
    p,
    <>
      <circle cx="9" cy="8" r="3.2" />
      <path d="M3.5 20c1-2.8 3.2-4.2 5.5-4.2s4.5 1.4 5.5 4.2" />
      <path d="M16 5.2a3.2 3.2 0 0 1 0 5.9" />
      <path d="M17.5 15.8c1.9.4 3.4 1.7 4.2 4" />
    </>,
  );

export const IconStar = (p: P) =>
  base(
    p,
    <path d="m12 3 2.7 5.8 6.3.7-4.7 4.3 1.3 6.2L12 16.8 6.4 20l1.3-6.2L3 9.5l6.3-.7L12 3Z" />,
  );

export const IconBook = (p: P) =>
  base(
    p,
    <>
      <path d="M12 6c-1.8-1.5-4.5-2-8-2v14c3.5 0 6.2.5 8 2 1.8-1.5 4.5-2 8-2V4c-3.5 0-6.2.5-8 2Z" />
      <path d="M12 6v14" />
    </>,
  );

export const IconZap = (p: P) =>
  base(p, <path d="M13 2 4.5 13.5H11L9.5 22 19 10h-6.5L13 2Z" />);

export const IconEye = (p: P) =>
  base(
    p,
    <>
      <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" />
      <circle cx="12" cy="12" r="3" />
    </>,
  );

export const IconArrowRight = (p: P) => base(p, <path d="M4 12h16m-6-6 6 6-6 6" />);

export const IconAlert = (p: P) =>
  base(
    p,
    <>
      <path d="M12 3 2.5 20h19L12 3Z" />
      <path d="M12 10v4M12 17.2v.3" />
    </>,
  );

export const IconDiceFive = (p: P) =>
  base(
    p,
    <>
      <rect x="3.5" y="3.5" width="17" height="17" rx="3" />
      <path d="M8.5 8.5v.2M15.5 8.5v.2M12 12v.2M8.5 15.5v.2M15.5 15.5v.2" strokeWidth={2.4} />
    </>,
  );

export const IconWand = (p: P) =>
  base(
    p,
    <>
      <path d="m5 19 9.5-9.5M14.5 9.5 17 7" />
      <path d="M18 3v3M16.5 4.5h3M21 8v2M20 9h2M8 3v2M7 4h2" />
    </>,
  );

export const IconQuill = (p: P) =>
  base(
    p,
    <>
      <path d="M20 4c-6 0-12 4-14 12l-2 4 4-2c8-2 12-8 12-14Z" />
      <path d="M6.5 15.5 16 6" />
    </>,
  );

export const IconMoon = (p: P) =>
  base(p, <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5Z" />);
