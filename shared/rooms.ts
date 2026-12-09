import { ARAB_COUNTRIES } from "../src/data/arabCountries";

export type ChatRoomCategory = "general" | "social" | "country";

export interface ChatRoomDefinition {
  id: string;
  nameAr: string;
  descriptionAr: string;
  category: ChatRoomCategory;
  countryCode?: string;
}

export const CORE_CHAT_ROOMS: ChatRoomDefinition[] = [
  {
    id: "arab-general",
    nameAr: "الغرفة العربية العامة",
    descriptionAr: "ملتقى مفتوح للجميع لتبادل الأحاديث الودية والنقاشات اليومية.",
    category: "general",
  },
  {
    id: "taaruf",
    nameAr: "غرفة التعارف",
    descriptionAr: "مساحة شبابية للتعارف وبناء صداقات جديدة بأجواء محترمة.",
    category: "social",
  },
];

export const COUNTRY_CHAT_ROOMS: ChatRoomDefinition[] = ARAB_COUNTRIES.map((country) => ({
  id: `country-${country.code.toLowerCase()}`,
  nameAr: `غرفة ${country.nameAr}`,
  descriptionAr: `دردشة عامة تجمع المشاركين المهتمين بالتواصل مع أهل ${country.nameAr}.`,
  category: "country",
  countryCode: country.code,
}));

export const ALL_CHAT_ROOMS: ChatRoomDefinition[] = [
  ...CORE_CHAT_ROOMS,
  ...COUNTRY_CHAT_ROOMS,
];

const ROOM_BY_ID = new Map<string, ChatRoomDefinition>(
  ALL_CHAT_ROOMS.map((room) => [room.id, room])
);

export function getChatRoomById(roomId: string): ChatRoomDefinition | null {
  return ROOM_BY_ID.get(roomId) ?? null;
}

export function isValidChatRoomId(roomId: string): boolean {
  return ROOM_BY_ID.has(roomId);
}
