import type { ArabCountry, ServerCountry } from "../types/chat";

export const ARAB_COUNTRIES: ArabCountry[] = [
  { code: "SA", nameAr: "السعودية", flag: "🇸🇦", regionAr: "الخليج العربي" },
  { code: "AE", nameAr: "الإمارات", flag: "🇦🇪", regionAr: "الخليج العربي" },
  { code: "KW", nameAr: "الكويت", flag: "🇰🇼", regionAr: "الخليج العربي" },
  { code: "QA", nameAr: "قطر", flag: "🇶🇦", regionAr: "الخليج العربي" },
  { code: "BH", nameAr: "البحرين", flag: "🇧🇭", regionAr: "الخليج العربي" },
  { code: "OM", nameAr: "عُمان", flag: "🇴🇲", regionAr: "الخليج العربي" },
  { code: "YE", nameAr: "اليمن", flag: "🇾🇪", regionAr: "شبه الجزيرة" },
  { code: "IQ", nameAr: "العراق", flag: "🇮🇶", regionAr: "المشرق العربي" },
  { code: "JO", nameAr: "الأردن", flag: "🇯🇴", regionAr: "المشرق العربي" },
  { code: "PS", nameAr: "فلسطين", flag: "🇵🇸", regionAr: "المشرق العربي" },
  { code: "LB", nameAr: "لبنان", flag: "🇱🇧", regionAr: "المشرق العربي" },
  { code: "SY", nameAr: "سوريا", flag: "🇸🇾", regionAr: "المشرق العربي" },
  { code: "EG", nameAr: "مصر", flag: "🇪🇬", regionAr: "وادي النيل" },
  { code: "SD", nameAr: "السودان", flag: "🇸🇩", regionAr: "وادي النيل" },
  { code: "LY", nameAr: "ليبيا", flag: "🇱🇾", regionAr: "المغرب العربي" },
  { code: "TN", nameAr: "تونس", flag: "🇹🇳", regionAr: "المغرب العربي" },
  { code: "DZ", nameAr: "الجزائر", flag: "🇩🇿", regionAr: "المغرب العربي" },
  { code: "MA", nameAr: "المغرب", flag: "🇲🇦", regionAr: "المغرب العربي" },
  { code: "MR", nameAr: "موريتانيا", flag: "🇲🇷", regionAr: "المغرب العربي" },
  { code: "SO", nameAr: "الصومال", flag: "🇸🇴", regionAr: "القرن الإفريقي" },
  { code: "DJ", nameAr: "جيبوتي", flag: "🇩🇯", regionAr: "القرن الإفريقي" },
  { code: "KM", nameAr: "جزر القمر", flag: "🇰🇲", regionAr: "المحيط الهندي" },
];

const ARAB_COUNTRY_BY_CODE = new Map<string, ArabCountry>(
  ARAB_COUNTRIES.map((country) => [country.code, country])
);

const arabicRegionNames =
  typeof Intl !== "undefined" && typeof Intl.DisplayNames === "function"
    ? new Intl.DisplayNames(["ar"], { type: "region" })
    : null;

export function getArabCountryByCode(code?: string | null): ArabCountry | null {
  if (!code) return null;
  return ARAB_COUNTRY_BY_CODE.get(code.toUpperCase()) ?? null;
}

export function codeToFlagEmoji(code?: string | null): string {
  if (!code || !/^[A-Za-z]{2}$/.test(code)) return "🏳️";
  const upper = code.toUpperCase();
  return String.fromCodePoint(
    127462 + upper.charCodeAt(0) - 65,
    127462 + upper.charCodeAt(1) - 65
  );
}

export function formatServerCountryArabic(peerCountry: ServerCountry | null): {
  code: string;
  nameAr: string;
  flag: string;
  isKnown: boolean;
} {
  if (!peerCountry || !peerCountry.code) {
    return {
      code: "",
      nameAr: "دولة غير محددة",
      flag: "🌍",
      isKnown: false,
    };
  }

  const upperCode = peerCountry.code.toUpperCase();
  const arab = getArabCountryByCode(upperCode);
  if (arab) {
    return {
      code: arab.code,
      nameAr: arab.nameAr,
      flag: arab.flag,
      isKnown: true,
    };
  }

  let translated = peerCountry.name;
  try {
    const intlName = arabicRegionNames?.of(upperCode);
    if (intlName && intlName !== upperCode) {
      translated = intlName;
    }
  } catch {
    // Keep server-provided name if Intl fails
  }

  return {
    code: upperCode,
    nameAr: translated || "دولة غير محددة",
    flag: codeToFlagEmoji(upperCode),
    isKnown: true,
  };
}
