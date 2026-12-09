import React from "react";
import { codeToFlagEmoji } from "../data/arabCountries";

interface ArabFlagProps {
  code: string;
  label?: string;
  className?: string;
}

/**
 * Crisp inline SVG flags for all 22 Arab League countries so flags render
 * identically on Android, iOS, macOS, Windows, and Linux without missing-glyph issues.
 */
export const ArabFlag: React.FC<ArabFlagProps> = ({ code, label, className = "w-8 h-6" }) => {
  const upper = code.toUpperCase();

  const renderFlagGraphic = () => {
    switch (upper) {
      case "SA":
        return (
          <>
            <rect width="36" height="24" fill="#006C35" />
            <path
              d="M9 9.5h18M11 7.5c1.5 1.2 3.2 1.2 4.8 0M18 7.5c1.6 1.2 3.3 1.2 5 0M13 11.5h10"
              stroke="#FFFFFF"
              strokeWidth="1.35"
              strokeLinecap="round"
              fill="none"
            />
            <path d="M10 16h16l-1.5 1.2H11.5L10 16z" fill="#FFFFFF" />
          </>
        );
      case "AE":
        return (
          <>
            <rect width="36" height="8" y="0" fill="#00732F" />
            <rect width="36" height="8" y="8" fill="#FFFFFF" />
            <rect width="36" height="8" y="16" fill="#000000" />
            <rect width="9" height="24" x="0" y="0" fill="#FF0000" />
          </>
        );
      case "KW":
        return (
          <>
            <rect width="36" height="8" y="0" fill="#007A3D" />
            <rect width="36" height="8" y="8" fill="#FFFFFF" />
            <rect width="36" height="8" y="16" fill="#CE1126" />
            <polygon points="0,0 10,8 10,16 0,24" fill="#000000" />
          </>
        );
      case "QA":
        return (
          <>
            <rect width="36" height="24" fill="#8D1B3D" />
            <polygon
              points="0,0 11,0 13.5,1.5 11,3 13.5,4.5 11,6 13.5,7.5 11,9 13.5,10.5 11,12 13.5,13.5 11,15 13.5,16.5 11,18 13.5,19.5 11,21 13.5,22.5 11,24 0,24"
              fill="#FFFFFF"
            />
          </>
        );
      case "BH":
        return (
          <>
            <rect width="36" height="24" fill="#CE1126" />
            <polygon
              points="0,0 10,0 13,2.4 10,4.8 13,7.2 10,9.6 13,12 10,14.4 13,16.8 10,19.2 13,21.6 10,24 0,24"
              fill="#FFFFFF"
            />
          </>
        );
      case "OM":
        return (
          <>
            <rect width="36" height="8" y="0" fill="#FFFFFF" />
            <rect width="36" height="8" y="8" fill="#DB161B" />
            <rect width="36" height="8" y="16" fill="#008000" />
            <rect width="10" height="24" x="0" y="0" fill="#DB161B" />
            <path d="M3 4l4 4M7 4L3 8M5 3v6" stroke="#FFFFFF" strokeWidth="1" strokeLinecap="round" />
          </>
        );
      case "YE":
        return (
          <>
            <rect width="36" height="8" y="0" fill="#CE1126" />
            <rect width="36" height="8" y="8" fill="#FFFFFF" />
            <rect width="36" height="8" y="16" fill="#000000" />
          </>
        );
      case "IQ":
        return (
          <>
            <rect width="36" height="8" y="0" fill="#CE1126" />
            <rect width="36" height="8" y="8" fill="#FFFFFF" />
            <rect width="36" height="8" y="16" fill="#000000" />
            <path
              d="M11.5 12h2.2M15.8 12h4.4M22.3 12h2.2"
              stroke="#007A3D"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          </>
        );
      case "JO":
        return (
          <>
            <rect width="36" height="8" y="0" fill="#000000" />
            <rect width="36" height="8" y="8" fill="#FFFFFF" />
            <rect width="36" height="8" y="16" fill="#007A3D" />
            <polygon points="0,0 16,12 0,24" fill="#CE1126" />
            <circle cx="5.2" cy="12" r="1.5" fill="#FFFFFF" />
          </>
        );
      case "PS":
        return (
          <>
            <rect width="36" height="8" y="0" fill="#000000" />
            <rect width="36" height="8" y="8" fill="#FFFFFF" />
            <rect width="36" height="8" y="16" fill="#007A3D" />
            <polygon points="0,0 15,12 0,24" fill="#CE1126" />
          </>
        );
      case "LB":
        return (
          <>
            <rect width="36" height="6" y="0" fill="#ED1C24" />
            <rect width="36" height="12" y="6" fill="#FFFFFF" />
            <rect width="36" height="6" y="18" fill="#ED1C24" />
            <polygon points="18,7.2 13.5,14.5 16.8,14.5 16.8,16.8 19.2,16.8 19.2,14.5 22.5,14.5" fill="#00A651" />
          </>
        );
      case "SY":
        return (
          <>
            <rect width="36" height="8" y="0" fill="#CE1126" />
            <rect width="36" height="8" y="8" fill="#FFFFFF" />
            <rect width="36" height="8" y="16" fill="#000000" />
            <circle cx="13.5" cy="12" r="1.6" fill="#007A3D" />
            <circle cx="22.5" cy="12" r="1.6" fill="#007A3D" />
          </>
        );
      case "EG":
        return (
          <>
            <rect width="36" height="8" y="0" fill="#CE1126" />
            <rect width="36" height="8" y="8" fill="#FFFFFF" />
            <rect width="36" height="8" y="16" fill="#000000" />
            <path d="M18 9.2l1.6 2.8-1.6 2.8-1.6-2.8z" fill="#C09300" />
          </>
        );
      case "SD":
        return (
          <>
            <rect width="36" height="8" y="0" fill="#D21034" />
            <rect width="36" height="8" y="8" fill="#FFFFFF" />
            <rect width="36" height="8" y="16" fill="#000000" />
            <polygon points="0,0 15,12 0,24" fill="#007229" />
          </>
        );
      case "LY":
        return (
          <>
            <rect width="36" height="6" y="0" fill="#E70013" />
            <rect width="36" height="12" y="6" fill="#000000" />
            <rect width="36" height="6" y="18" fill="#239E46" />
            <circle cx="17.2" cy="12" r="3" fill="#FFFFFF" />
            <circle cx="18.2" cy="12" r="2.4" fill="#000000" />
            <circle cx="20.2" cy="12" r="1" fill="#FFFFFF" />
          </>
        );
      case "TN":
        return (
          <>
            <rect width="36" height="24" fill="#E70013" />
            <circle cx="18" cy="12" r="6" fill="#FFFFFF" />
            <circle cx="18" cy="12" r="4" fill="#E70013" />
            <circle cx="19.1" cy="12" r="3.2" fill="#FFFFFF" />
            <circle cx="19.8" cy="12" r="1.2" fill="#E70013" />
          </>
        );
      case "DZ":
        return (
          <>
            <rect width="18" height="24" x="0" fill="#006233" />
            <rect width="18" height="24" x="18" fill="#FFFFFF" />
            <circle cx="18" cy="12" r="4.8" fill="#D21034" />
            <circle cx="19.5" cy="12" r="3.8" fill="#FFFFFF" />
            <path d="M18.2 10.6a2.3 2.3 0 0 0 0 2.8 3.8 3.8 0 0 1 0-2.8z" fill="#006233" />
            <circle cx="20.4" cy="12" r="1.2" fill="#D21034" />
          </>
        );
      case "MA":
        return (
          <>
            <rect width="36" height="24" fill="#C1272D" />
            <polygon
              points="18,7 19.6,11.6 24.4,11.6 20.5,14.4 22,19 18,16.2 14,19 15.5,14.4 11.6,11.6 16.4,11.6"
              fill="none"
              stroke="#006233"
              strokeWidth="1.35"
              strokeLinejoin="round"
            />
          </>
        );
      case "MR":
        return (
          <>
            <rect width="36" height="4" y="0" fill="#D01C1F" />
            <rect width="36" height="16" y="4" fill="#00A95C" />
            <rect width="36" height="4" y="20" fill="#D01C1F" />
            <path d="M13 12.2a5 5 0 0 0 10 0 4.5 4.5 0 0 1-10 0z" fill="#FFD700" />
            <circle cx="18" cy="10.2" r="1.2" fill="#FFD700" />
          </>
        );
      case "SO":
        return (
          <>
            <rect width="36" height="24" fill="#4189DD" />
            <polygon
              points="18,6.5 19.4,10.8 23.8,10.8 20.2,13.4 21.6,17.6 18,15 14.4,17.6 15.8,13.4 12.2,10.8 16.6,10.8"
              fill="#FFFFFF"
            />
          </>
        );
      case "DJ":
        return (
          <>
            <rect width="36" height="12" y="0" fill="#6AB2E7" />
            <rect width="36" height="12" y="12" fill="#12AD2B" />
            <polygon points="0,0 16,12 0,24" fill="#FFFFFF" />
            <circle cx="6.2" cy="12" r="2" fill="#D7141A" />
          </>
        );
      case "KM":
        return (
          <>
            <rect width="36" height="6" y="0" fill="#FFC61E" />
            <rect width="36" height="6" y="6" fill="#FFFFFF" />
            <rect width="36" height="6" y="12" fill="#CE1126" />
            <rect width="36" height="6" y="18" fill="#3A75C4" />
            <polygon points="0,0 15,12 0,24" fill="#3D8E33" />
            <circle cx="5.2" cy="12" r="2.6" fill="#FFFFFF" />
            <circle cx="6.2" cy="12" r="2.2" fill="#3D8E33" />
          </>
        );
      default:
        return null;
    }
  };

  const graphic = renderFlagGraphic();
  if (!graphic) {
    return (
      <span
        className={`inline-flex items-center justify-center text-xl leading-none select-none ${className}`}
        role="img"
        aria-label={label || upper}
      >
        {codeToFlagEmoji(upper)}
      </span>
    );
  }

  return (
    <svg
      viewBox="0 0 36 24"
      className={`shrink-0 rounded-[4px] shadow-sm ring-1 ring-white/15 overflow-hidden ${className}`}
      role="img"
      aria-label={label || upper}
    >
      {graphic}
    </svg>
  );
};
