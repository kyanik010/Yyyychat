import React from "react";
import { SodfaLogo } from "./SodfaLogo";

export const Footer: React.FC = () => {
  return (
    <footer className="border-t border-white/8 bg-[#07090d]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-right">
        <SodfaLogo size="sm" />
        <p className="text-xs sm:text-sm text-[#7c8294] m-0">
          صُدفة · قد تبدأ أجمل الحكايات بلقاء عابر · كن لطيفاً مع من تحاوره على الجانب الآخر
        </p>
      </div>
    </footer>
  );
};
