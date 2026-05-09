"use client";

export default function GlimmoraLogo({
  size = 44,
  showText = true,
  textSize = "default",
  nameColor,
  subColor,
}: {
  size?: number;
  showText?: boolean;
  textSize?: "small" | "default" | "large";
  nameColor?: string;
  subColor?: string;
}) {
  const textSizes = {
    small: { name: "text-sm", sub: "text-[8px]" },
    default: { name: "text-base", sub: "text-[9px]" },
    large: { name: "text-xl", sub: "text-[11px]" },
  };
  const ts = textSizes[textSize];

  return (
    <div className="flex items-center gap-2.5">
      {/* G icon */}
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <svg viewBox="0 0 200 200" className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="glimG" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#C4956A" />
              <stop offset="50%" stopColor="#8B6247" />
              <stop offset="100%" stopColor="#5A3A24" />
            </linearGradient>
            <linearGradient id="glimGBar" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#6B4832" />
              <stop offset="100%" stopColor="#A3754E" />
            </linearGradient>
          </defs>

          {/* Outer ring of G */}
          <path
            d="M 175 100
               A 75 75 0 1 1 100 25
               A 75 75 0 0 1 175 70
               L 140 85
               A 40 40 0 1 0 140 135
               L 140 115
               L 105 115
               L 105 90
               L 175 90
               Z"
            fill="url(#glimG)"
          />

          {/* Inner fold ribbon for depth */}
          <path
            d="M 100 25
               A 75 75 0 0 1 175 70
               L 140 85
               A 40 40 0 0 0 100 60
               Z"
            fill="url(#glimGBar)"
            opacity="0.55"
          />

          {/* Sparkle star top-right */}
          <g transform="translate(168, 28)">
            <line x1="0" y1="-11" x2="0" y2="11" stroke="#D4A574" strokeWidth="2.2" strokeLinecap="round" />
            <line x1="-11" y1="0" x2="11" y2="0" stroke="#D4A574" strokeWidth="2.2" strokeLinecap="round" />
            <line x1="-7" y1="-7" x2="7" y2="7" stroke="#D4A574" strokeWidth="1.3" strokeLinecap="round" />
            <line x1="7" y1="-7" x2="-7" y2="7" stroke="#D4A574" strokeWidth="1.3" strokeLinecap="round" />
            <circle cx="0" cy="0" r="2.5" fill="#FFE4C4" />
          </g>
        </svg>
      </div>

      {showText && (
        <div className="flex flex-col leading-none">
          <span
            className={`${ts.name} font-bold tracking-tight`}
            style={{ color: nameColor ?? "#C4956A" }}
          >
            Lifeglimmora
          </span>
          <span
            className={`${ts.sub} font-semibold tracking-wide mt-0.5`}
            style={{ color: subColor ?? "#9B7356" }}
          >
            Life Insurance
          </span>
        </div>
      )}
    </div>
  );
}
