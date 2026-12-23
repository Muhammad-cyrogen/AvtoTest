import { useScript } from '../context/ScriptContext';
import type { ThemeMode } from '../hooks/useTheme';

interface CrossroadsIllustrationProps {
  theme: ThemeMode;
}

export function CrossroadsIllustration({ theme }: CrossroadsIllustrationProps) {
  const { t } = useScript();
  const isDark = theme === 'dark';
  const canvasBg = isDark ? '#141B26' : '#F6F5F0';
  const grassBg = isDark ? '#1A2D24' : '#E5F0E3';
  const roadBg = isDark ? '#2A3444' : '#3C4656';
  const roadDash = isDark ? '#94A3B8' : '#E2E8F0';
  const badgeBg = isDark ? '#1B2330' : '#FFFFFF';
  const badgeBorder = isDark ? '#334155' : '#E4E2DA';
  const badgeText = isDark ? '#F3F4F6' : '#182230';

  return (
    <div
      className="w-full rounded-xl border p-3 sm:p-4"
      style={{
        backgroundColor: canvasBg,
        borderColor: 'var(--chegara)',
      }}
    >
      <svg
        viewBox="0 0 640 280"
        className="mx-auto block h-auto w-full max-w-[520px]"
        role="img"
        aria-label="Teng ahamiyatli chorrahada oq va ko'k avtomobil joylashuvi"
      >
        <rect x="0" y="0" width="640" height="280" rx="12" fill={canvasBg} />

        {/* Yashil hududlar */}
        <rect x="24" y="18" width="212" height="74" rx="10" fill={grassBg} />
        <rect x="404" y="18" width="212" height="74" rx="10" fill={grassBg} />
        <rect x="24" y="188" width="212" height="74" rx="10" fill={grassBg} />
        <rect x="404" y="188" width="212" height="74" rx="10" fill={grassBg} />

        {/* Chorraha yo'llari */}
        <rect x="256" y="0" width="128" height="280" fill={roadBg} />
        <rect x="0" y="104" width="640" height="72" fill={roadBg} />

        {/* Yo'l o'q chiziqlari */}
        <line
          x1="320"
          y1="8"
          x2="320"
          y2="92"
          stroke={roadDash}
          strokeWidth="3"
          strokeDasharray="10 8"
        />
        <line
          x1="320"
          y1="188"
          x2="320"
          y2="272"
          stroke={roadDash}
          strokeWidth="3"
          strokeDasharray="10 8"
        />
        <line
          x1="12"
          y1="140"
          x2="244"
          y2="140"
          stroke={roadDash}
          strokeWidth="3"
          strokeDasharray="10 8"
        />
        <line
          x1="396"
          y1="140"
          x2="628"
          y2="140"
          stroke={roadDash}
          strokeWidth="3"
          strokeDasharray="10 8"
        />

        {/* Oq avtomobil (pastdan tepaga) */}
        <g transform="translate(334, 198)">
          <rect
            x="0"
            y="0"
            width="34"
            height="58"
            rx="8"
            fill="#FFFFFF"
            stroke="#182230"
            strokeWidth="2"
          />
          <rect x="5" y="11" width="24" height="14" rx="3" fill="#CBD5E1" />
          <rect x="6" y="38" width="22" height="10" rx="2" fill="#E2E8F0" />
          <circle cx="8" cy="4" r="2.2" fill="#FBBF24" />
          <circle cx="26" cy="4" r="2.2" fill="#FBBF24" />
        </g>
        {/* Oq avtomobil harakat yo'nalishi */}
        <path
          d="M351 190 L351 158 M343 166 L351 158 L359 166"
          stroke="#FFFFFF"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />

        {/* Ko'k avtomobil (o'ngdan chapga — oq avtomobilning o'ng tomonida) */}
        <g transform="translate(414, 110)">
          <rect
            x="0"
            y="0"
            width="58"
            height="34"
            rx="8"
            fill="#2563EB"
            stroke="#93C5FD"
            strokeWidth="2"
          />
          <rect x="11" y="5" width="14" height="24" rx="3" fill="#BFDBFE" />
          <rect x="38" y="6" width="10" height="22" rx="2" fill="#60A5FA" />
          <circle cx="4" cy="8" r="2.2" fill="#FDE047" />
          <circle cx="4" cy="26" r="2.2" fill="#FDE047" />
        </g>
        {/* Ko'k avtomobil harakat yo'nalishi */}
        <path
          d="M406 127 L374 127 M382 119 L374 127 L382 135"
          stroke="#60A5FA"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />

        {/* Yozuv yorliqlari */}
        <g transform="translate(414, 62)">
          <rect
            x="0"
            y="0"
            width="116"
            height="28"
            rx="8"
            fill={badgeBg}
            stroke={badgeBorder}
            strokeWidth="1.5"
          />
          <text
            x="58"
            y="18"
            textAnchor="middle"
            fill={badgeText}
            fontSize="12"
            fontWeight="600"
            fontFamily="Inter, sans-serif"
          >
            {t("Ko'k avtomobil")}
          </text>
        </g>

        <g transform="translate(384, 214)">
          <rect
            x="0"
            y="0"
            width="108"
            height="28"
            rx="8"
            fill={badgeBg}
            stroke={badgeBorder}
            strokeWidth="1.5"
          />
          <text
            x="54"
            y="18"
            textAnchor="middle"
            fill={badgeText}
            fontSize="12"
            fontWeight="600"
            fontFamily="Inter, sans-serif"
          >
            {t('Oq avtomobil')}
          </text>
        </g>
      </svg>
    </div>
  );
}
