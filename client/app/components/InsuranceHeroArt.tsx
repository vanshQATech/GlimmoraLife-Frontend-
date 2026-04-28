"use client";

/**
 * InsuranceHeroArt — a compact animated SVG illustration for dashboard
 * hero cards. Pure SVG + CSS, no client state, safe in any layout.
 *
 * Visual: a glowing shield with a checkmark, a beating heart inside,
 * an ECG pulse line trailing to the right, and floating coverage icons
 * (umbrella, plus, growth arrow). Echoes the marketing-image vocabulary
 * the user shared (heart, shield, umbrella, growth chart).
 */
export default function InsuranceHeroArt({ className = "" }: { className?: string }) {
  return (
    <div className={`relative ${className}`} aria-hidden="true">
      <svg
        viewBox="0 0 320 220"
        className="w-full h-full"
        preserveAspectRatio="xMidYMid meet"
      >
        <defs>
          <linearGradient id="hero-shield" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#60a5fa" />
            <stop offset="100%" stopColor="#1d4ed8" />
          </linearGradient>
          <linearGradient id="hero-ecg" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#3b82f6" stopOpacity="0" />
            <stop offset="50%" stopColor="#3b82f6" stopOpacity="1" />
            <stop offset="100%" stopColor="#10b981" stopOpacity="0" />
          </linearGradient>
          <radialGradient id="hero-glow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.25" />
            <stop offset="100%" stopColor="#3b82f6" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Soft glow behind the shield */}
        <ellipse cx="110" cy="110" rx="100" ry="80" fill="url(#hero-glow)" />

        {/* Shield */}
        <g transform="translate(60 30)">
          <path
            d="M50 0 L96 14 L96 60 Q96 100 50 124 Q4 100 4 60 L4 14 Z"
            fill="url(#hero-shield)"
            stroke="#93c5fd"
            strokeWidth="1.5"
          />
          {/* Heart inside the shield */}
          <path
            d="M50 84 Q40 96 30 84 Q20 70 32 60 Q42 56 50 64 Q58 56 68 60 Q80 70 70 84 Q60 96 50 84 Z"
            fill="#ffffff"
            opacity="0.92"
          >
            <animate
              attributeName="opacity"
              values="0.92;0.7;0.92"
              dur="1.4s"
              repeatCount="indefinite"
            />
          </path>
          {/* Big checkmark drawn on top */}
          <path
            d="M30 56 L46 72 L70 42"
            fill="none"
            stroke="#ffffff"
            strokeWidth="5"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray="80"
          >
            <animate
              attributeName="stroke-dashoffset"
              from="80"
              to="0"
              dur="1.6s"
              fill="freeze"
            />
          </path>
        </g>

        {/* ECG line trailing right */}
        <path
          d="M170 110 L185 110 L192 80 L199 140 L206 90 L213 110 L235 110 L242 90 L249 130 L256 110 L290 110"
          fill="none"
          stroke="url(#hero-ecg)"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray="240"
        >
          <animate
            attributeName="stroke-dashoffset"
            from="240"
            to="-240"
            dur="3s"
            repeatCount="indefinite"
          />
        </path>

        {/* Floating coverage icons */}
        <g>
          {/* Umbrella */}
          <g transform="translate(232 35)">
            <path
              d="M0 14 Q14 -6 28 14 Z"
              fill="#3b82f6"
              opacity="0.85"
            />
            <line x1="14" y1="14" x2="14" y2="30" stroke="#1d4ed8" strokeWidth="2" />
            <path d="M11 30 Q14 34 17 30" fill="none" stroke="#1d4ed8" strokeWidth="2" />
            <animateTransform
              attributeName="transform"
              type="translate"
              values="232 35; 232 30; 232 35"
              dur="3.4s"
              repeatCount="indefinite"
            />
          </g>

          {/* Plus / medical icon */}
          <g transform="translate(280 75)">
            <rect x="0" y="0" width="22" height="22" rx="5" fill="#10b981" opacity="0.9" />
            <path d="M11 5 L11 17 M5 11 L17 11" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" />
            <animateTransform
              attributeName="transform"
              type="translate"
              values="280 75; 280 70; 280 75"
              dur="2.8s"
              repeatCount="indefinite"
            />
          </g>

          {/* Growth arrow */}
          <g transform="translate(238 158)">
            <rect x="0" y="0" width="60" height="40" rx="8" fill="#1e293b" opacity="0.8" />
            <polyline
              points="6,32 18,22 30,26 42,12 54,8"
              fill="none"
              stroke="#10b981"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle cx="54" cy="8" r="2.5" fill="#10b981">
              <animate
                attributeName="r"
                values="2.5;4;2.5"
                dur="1.6s"
                repeatCount="indefinite"
              />
            </circle>
          </g>
        </g>

        {/* Tiny floating hearts */}
        {[
          { x: 30, y: 40, dur: 4 },
          { x: 180, y: 30, dur: 3.4 },
          { x: 200, y: 175, dur: 4.2 },
        ].map((h, i) => (
          <g key={i} transform={`translate(${h.x} ${h.y})`} opacity="0.55">
            <path
              d="M0 4 Q-3 0 -6 4 Q-9 9 -3 12 Q0 14 0 12 Q0 14 3 12 Q9 9 6 4 Q3 0 0 4 Z"
              fill="#ef4444"
            >
              <animateTransform
                attributeName="transform"
                type="translate"
                values="0 0; 0 -8; 0 0"
                dur={`${h.dur}s`}
                repeatCount="indefinite"
              />
              <animate attributeName="opacity" values="0.55;0.85;0.55" dur={`${h.dur}s`} repeatCount="indefinite" />
            </path>
          </g>
        ))}
      </svg>
    </div>
  );
}
