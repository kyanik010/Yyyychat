import React, { useMemo, useState } from "react";
import { ArrowLeft, MessagesSquare, Search, Users } from "lucide-react";
import { ALL_CHAT_ROOMS, type ChatRoomCategory, type ChatRoomDefinition } from "../../shared/rooms";
import { ArabFlag } from "./ArabFlag";

interface RoomsSectionProps {
  roomCounts: Record<string, number>;
  nickname: string;
  onNicknameChange: (value: string) => void;
  onEnterRoom: (room: ChatRoomDefinition) => void;
}

type FilterMode = "all" | "featured" | "country";

export const RoomsSection: React.FC<RoomsSectionProps> = ({
  roomCounts,
  nickname,
  onNicknameChange,
  onEnterRoom,
}) => {
  const [filter, setFilter] = useState<FilterMode>("all");
  const [query, setQuery] = useState("");

  const filteredRooms = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ALL_CHAT_ROOMS.filter((room) => {
      if (filter === "featured" && room.category === "country") return false;
      if (filter === "country" && room.category !== "country") return false;
      if (!q) return true;
      return (
        room.nameAr.toLowerCase().includes(q) ||
        room.descriptionAr.toLowerCase().includes(q)
      );
    });
  }, [filter, query]);

  const getCategoryLabel = (cat: ChatRoomCategory) => {
    if (cat === "general") return "غرفة عامة";
    if (cat === "social") return "تعارف جماعي";
    return "غرفة دولة";
  };

  return (
    <section id="rooms" className="px-4 sm:px-6 pb-16">
      <div className="max-w-6xl mx-auto sodfa-surface rounded-3xl border border-white/10 p-5 sm:p-8 lg:p-10">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 mb-7">
          <div>
            <p className="text-xs font-semibold text-[#f7c588] mb-2">
              دردشة جماعية مستقلة ومباشرة
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#fff5ee] leading-snug">
              غرف الدردشة
            </h2>
            <p className="mt-2 text-sm sm:text-base text-[#cbbfe0] max-w-2xl leading-relaxed">
              انضم إلى إحدى الغرف العامة وتحدث مع جميع الموجودين لحظياً دون التأثير على جلسة التعارف العشوائي.
            </p>
          </div>

          <div className="w-full lg:w-72 shrink-0">
            <label
              htmlFor="sodfa-room-nick"
              className="block text-xs font-medium text-[#cbbfe0] mb-1.5"
            >
              لقبك داخل الغرف (اختياري)
            </label>
            <input
              id="sodfa-room-nick"
              type="text"
              maxLength={24}
              value={nickname}
              onChange={(e) => onNicknameChange(e.target.value)}
              placeholder="عضو صُدفة"
              className="w-full h-11 px-3.5 rounded-xl bg-[#0e091b] border border-white/14 text-sm text-[#fff5ee] placeholder-[#8f82a8] focus:outline-none focus:border-[#ec1d6e] transition-colors"
            />
          </div>
        </div>

        {/* Filter Controls & Search */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#0e091b] border border-white/10 self-start">
            <button
              type="button"
              onClick={() => setFilter("all")}
              className={`min-h-[38px] px-4 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                filter === "all"
                  ? "bg-[#ec1d6e] text-white"
                  : "text-[#cbbfe0] hover:text-[#fff5ee]"
              }`}
            >
              جميع الغرف ({ALL_CHAT_ROOMS.length})
            </button>
            <button
              type="button"
              onClick={() => setFilter("featured")}
              className={`min-h-[38px] px-4 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                filter === "featured"
                  ? "bg-[#ec1d6e] text-white"
                  : "text-[#cbbfe0] hover:text-[#fff5ee]"
              }`}
            >
              الغرف الرئيسية
            </button>
            <button
              type="button"
              onClick={() => setFilter("country")}
              className={`min-h-[38px] px-4 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                filter === "country"
                  ? "bg-[#ec1d6e] text-white"
                  : "text-[#cbbfe0] hover:text-[#fff5ee]"
              }`}
            >
              غرف الدول
            </button>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-[#8f82a8] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="ابحث عن غرفة..."
              className="w-full h-11 pr-10 pl-3.5 rounded-xl bg-[#0e091b] border border-white/12 text-sm text-[#fff5ee] placeholder-[#8f82a8] focus:outline-none focus:border-[#ec1d6e] transition-colors"
            />
          </div>
        </div>

        {/* Rooms Grid */}
        {filteredRooms.length === 0 ? (
          <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-8 text-center text-sm text-[#cbbfe0]">
            لا توجد غرفة مطابقة لبحثك حالياً.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredRooms.map((room) => {
              const count = roomCounts[room.id] ?? 0;
              const isFeatured = room.category !== "country";
              return (
                <article
                  key={room.id}
                  className={`rounded-2xl border p-5 flex flex-col justify-between gap-4 transition-colors ${
                    isFeatured
                      ? "bg-[#1a1130]/90 border-[#ec1d6e]/35 hover:border-[#ec1d6e]/65"
                      : "bg-white/[0.025] border-white/10 hover:border-white/25 hover:bg-white/[0.04]"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs text-[#8f82a8] mb-2.5">
                      <span className="inline-flex items-center gap-2 font-medium text-[#f7c588]">
                        {room.countryCode ? (
                          <ArabFlag code={room.countryCode} label={room.nameAr} className="w-5 h-3.5" />
                        ) : (
                          <MessagesSquare className="w-4 h-4 text-[#ec1d6e]" />
                        )}
                        <span>{getCategoryLabel(room.category)}</span>
                      </span>

                      <span className="inline-flex items-center gap-1.5 text-[#cbbfe0] tabular-nums">
                        <Users className="w-3.5 h-3.5 text-[#f7c588]" />
                        <span>{count.toLocaleString("ar")} موجود</span>
                      </span>
                    </div>

                    <h3 className="font-display text-lg font-bold text-[#fff5ee] mb-1.5">
                      {room.nameAr}
                    </h3>
                    <p className="text-sm text-[#cbbfe0] leading-relaxed m-0">
                      {room.descriptionAr}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onEnterRoom(room)}
                    className={`w-full min-h-[44px] px-4 py-2.5 rounded-xl text-sm font-bold inline-flex items-center justify-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
                      isFeatured
                        ? "sodfa-cta-gradient text-white hover:brightness-110"
                        : "bg-white/[0.06] border border-white/14 text-[#fff5ee] hover:bg-[#ec1d6e] hover:border-[#ec1d6e]"
                    }`}
                  >
                    <span>دخول الغرفة</span>
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};
