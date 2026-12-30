import type { ProductArtworkType } from '../data/content';

interface ProductArtworkProps {
  type: ProductArtworkType;
}

export default function ProductArtwork({ type }: ProductArtworkProps) {
  if (type === 'lampe') {
    return (
      <svg
        viewBox="0 0 320 220"
        className="h-full w-full"
        role="img"
        aria-label="Illustration d'une lampe solaire murale"
      >
        <defs>
          <linearGradient id="lampBg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#eff9f8" />
            <stop offset="100%" stopColor="#d7eef4" />
          </linearGradient>
          <radialGradient id="lampGlow" cx="50%" cy="62%" r="48%">
            <stop offset="0%" stopColor="#f9cc3e" stopOpacity="0.52" />
            <stop offset="65%" stopColor="#fe8e24" stopOpacity="0.14" />
            <stop offset="100%" stopColor="#f9cc3e" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="320" height="220" fill="url(#lampBg)" />
        <ellipse cx="160" cy="148" rx="95" ry="62" fill="url(#lampGlow)" />

        {/* Mounting shadow */}
        <rect x="108" y="182" width="104" height="10" rx="5" fill="#08617a" opacity="0.12" />

        {/* Upper solar panel cap */}
        <polygon points="104,58 216,58 228,88 92,88" fill="#08617a" />
        <polygon points="110,63 210,63 220,83 100,83" fill="#23aad1" />
        <line x1="138" y1="63" x2="132" y2="83" stroke="#d5f3fa" strokeWidth="1.5" opacity="0.7" />
        <line x1="160" y1="63" x2="160" y2="83" stroke="#d5f3fa" strokeWidth="1.5" opacity="0.7" />
        <line x1="182" y1="63" x2="188" y2="83" stroke="#d5f3fa" strokeWidth="1.5" opacity="0.7" />
        <line x1="105" y1="73" x2="215" y2="73" stroke="#d5f3fa" strokeWidth="1.5" opacity="0.7" />

        {/* Lamp body */}
        <rect x="96" y="88" width="128" height="22" rx="6" fill="#064c61" />
        <rect
          x="108"
          y="110"
          width="104"
          height="32"
          rx="8"
          fill="#ffffff"
          stroke="#b9dde5"
          strokeWidth="2"
        />

        {/* LED array */}
        <rect x="119" y="120" width="14" height="12" rx="3" fill="#f9cc3e" />
        <rect x="139" y="120" width="14" height="12" rx="3" fill="#f9cc3e" />
        <rect x="159" y="120" width="14" height="12" rx="3" fill="#f9cc3e" />
        <rect x="179" y="120" width="14" height="12" rx="3" fill="#f9cc3e" />

        {/* Sensor circle */}
        <circle cx="160" cy="99" r="5" fill="#ef6122" />
        <circle cx="160" cy="99" r="2.2" fill="#ffe1c7" />

        {/* Subtle warm rays */}
        <path
          d="M126 150 L114 176 M160 152 L160 180 M194 150 L206 176"
          stroke="#fe8e24"
          strokeWidth="2.5"
          strokeLinecap="round"
          opacity="0.6"
        />
      </svg>
    );
  }

  if (type === 'lampadaire') {
    return (
      <svg
        viewBox="0 0 320 220"
        className="h-full w-full"
        role="img"
        aria-label="Illustration d'un lampadaire solaire extérieur"
      >
        <defs>
          <linearGradient id="poleBg" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#043344" />
            <stop offset="68%" stopColor="#08617a" />
            <stop offset="100%" stopColor="#127e7e" />
          </linearGradient>
          <linearGradient id="lightCone" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#f9cc3e" stopOpacity="0.62" />
            <stop offset="100%" stopColor="#f9cc3e" stopOpacity="0" />
          </linearGradient>
        </defs>
        <rect width="320" height="220" fill="url(#poleBg)" />

        {/* Horizon line */}
        <rect x="0" y="188" width="320" height="32" fill="#042632" />

        {/* Light cone from fixture */}
        <polygon points="154,78 214,78 258,192 108,192" fill="url(#lightCone)" />

        {/* Pole base and vertical mast */}
        <rect x="88" y="176" width="28" height="14" rx="3" fill="#cde5ea" />
        <rect x="97" y="42" width="10" height="136" rx="3" fill="#eaf5f7" />

        {/* Angled mounting arm */}
        <path d="M102 68 L174 68" stroke="#eaf5f7" strokeWidth="8" strokeLinecap="round" />

        {/* Solar panel atop mast */}
        <polygon
          points="62,32 134,20 148,40 76,52"
          fill="#23aad1"
          stroke="#c9f1f9"
          strokeWidth="1.5"
        />
        <line x1="90" y1="27" x2="104" y2="47" stroke="#c9f1f9" strokeWidth="1" opacity="0.7" />
        <line x1="114" y1="23" x2="128" y2="43" stroke="#c9f1f9" strokeWidth="1" opacity="0.7" />
        <line x1="69" y1="42" x2="141" y2="30" stroke="#c9f1f9" strokeWidth="1" opacity="0.7" />

        {/* LED luminaire head */}
        <rect x="148" y="60" width="72" height="16" rx="7" fill="#ffffff" />
        <rect x="156" y="72" width="56" height="6" rx="3" fill="#f9cc3e" />
        <circle cx="156" cy="68" r="2.5" fill="#ef6122" />

        {/* Subtle solar halo */}
        <circle cx="246" cy="48" r="14" fill="#f9cc3e" opacity="0.2" />
        <circle cx="246" cy="48" r="6" fill="#f9cc3e" opacity="0.9" />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 320 220"
      className="h-full w-full"
      role="img"
      aria-label="Illustration d'un chauffe-eau instantané"
    >
      <defs>
        <linearGradient id="heaterBg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#f0f9f8" />
          <stop offset="100%" stopColor="#d8edf3" />
        </linearGradient>
        <linearGradient id="heaterBody" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#edf4f7" />
        </linearGradient>
        <radialGradient id="warmGlow" cx="50%" cy="46%" r="42%">
          <stop offset="0%" stopColor="#fe8e24" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#fe8e24" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="320" height="220" fill="url(#heaterBg)" />
      <circle cx="160" cy="106" r="88" fill="url(#warmGlow)" />

      {/* Subtle wall tile lines */}
      <line x1="0" y1="68" x2="320" y2="68" stroke="#bddbe3" strokeWidth="1" opacity="0.55" />
      <line x1="0" y1="138" x2="320" y2="138" stroke="#bddbe3" strokeWidth="1" opacity="0.55" />
      <line x1="88" y1="0" x2="88" y2="220" stroke="#bddbe3" strokeWidth="1" opacity="0.4" />
      <line x1="232" y1="0" x2="232" y2="220" stroke="#bddbe3" strokeWidth="1" opacity="0.4" />

      {/* Cold water inlet pipe (cyan-azure) */}
      <rect x="122" y="160" width="12" height="44" rx="4" fill="#9fc2cd" />
      <rect x="119" y="168" width="18" height="7" rx="2" fill="#23aad1" />

      {/* Hot water outlet pipe (coral-orange) */}
      <rect x="186" y="160" width="12" height="44" rx="4" fill="#9fc2cd" />
      <rect x="183" y="168" width="18" height="7" rx="2" fill="#ef6122" />

      {/* Floor shadow */}
      <rect x="108" y="200" width="104" height="8" rx="4" fill="#08617a" opacity="0.12" />

      {/* Main unit shadow */}
      <rect x="106" y="34" width="114" height="132" rx="18" fill="#08617a" opacity="0.12" />

      {/* Main heater casing */}
      <rect
        x="102"
        y="28"
        width="116"
        height="134"
        rx="16"
        fill="url(#heaterBody)"
        stroke="#b4d2dc"
        strokeWidth="2"
      />

      {/* Top accent strip */}
      <path
        d="M102 44 C102 35.16 109.16 28 118 28 H202 C210.84 28 218 35.16 218 44 V50 H102 V44 Z"
        fill="#08617a"
      />
      <rect x="122" y="38" width="24" height="4" rx="2" fill="#f9cc3e" />
      <rect x="150" y="38" width="16" height="4" rx="2" fill="#55ca90" />
      <rect x="170" y="38" width="12" height="4" rx="2" fill="#ef6122" />

      {/* Digital temperature panel */}
      <rect x="124" y="64" width="72" height="36" rx="8" fill="#064c61" />
      {/* Warm heat waves icon inside display */}
      <path
        d="M144 90 C141 85 147 81 144 74"
        fill="none"
        stroke="#f9cc3e"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
      <path
        d="M160 90 C157 85 163 81 160 72"
        fill="none"
        stroke="#ef6122"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
      <path
        d="M176 90 C173 85 179 81 176 74"
        fill="none"
        stroke="#f9cc3e"
        strokeWidth="2.8"
        strokeLinecap="round"
      />

      {/* Control dial */}
      <circle cx="160" cy="128" r="19" fill="#d9edf2" stroke="#b4d2dc" strokeWidth="1.5" />
      <circle cx="160" cy="128" r="13" fill="#ffffff" />
      <line
        x1="160"
        y1="128"
        x2="167"
        y2="120"
        stroke="#ef6122"
        strokeWidth="3"
        strokeLinecap="round"
      />

      {/* Min / Max color arc dots */}
      <circle cx="136" cy="134" r="3" fill="#23aad1" />
      <circle cx="184" cy="134" r="3" fill="#ef6122" />
    </svg>
  );
}
