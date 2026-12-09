import React, { useEffect, useRef, useState } from "react";
import { AlertCircle, ArrowRight, RefreshCw, ShieldCheck } from "lucide-react";
import {
  loadTurnstileWidget,
  TURNSTILE_ACTION,
  TURNSTILE_SITEKEY,
  verifyTurnstileToken,
} from "../services/twostrangersProtocol";
import type { ArabCountry, VerifyStatus } from "../types/chat";
import { ArabFlag } from "./ArabFlag";
import { SodfaLogo } from "./SodfaLogo";

interface VerifySearchModalProps {
  selectedCountry: ArabCountry | null;
  onVerified: (ticket: string) => void;
  onBack: () => void;
}

export const VerifySearchModal: React.FC<VerifySearchModalProps> = ({
  selectedCountry,
  onVerified,
  onBack,
}) => {
  const [verifyStatus, setVerifyStatus] = useState<VerifyStatus>("loading");
  const [errorMessage, setErrorMessage] = useState<string>("");
  const [attempt, setAttempt] = useState(0);
  const widgetContainerRef = useRef<HTMLDivElement | null>(null);
  const widgetIdRef = useRef<string | null>(null);
  const verifyStatusRef = useRef<VerifyStatus>("loading");

  useEffect(() => {
    verifyStatusRef.current = verifyStatus;
  }, [verifyStatus]);

  useEffect(() => {
    const container = widgetContainerRef.current;
    if (!container) return;

    let cancelled = false;
    setVerifyStatus("loading");
    setErrorMessage("");

    const submitToken = async (token: string) => {
      if (verifyStatusRef.current === "verifying") return;
      setVerifyStatus("verifying");
      setErrorMessage("");
      try {
        const ticket = await verifyTurnstileToken(token);
        if (!cancelled) {
          onVerified(ticket);
        }
      } catch (err) {
        if (!cancelled) {
          setVerifyStatus("error");
          setErrorMessage(
            err instanceof Error
              ? err.message
              : "تعذّر إتمام التحقق الأمني. يُرجى المحاولة مجدداً."
          );
          if (widgetIdRef.current && window.turnstile) {
            try {
              window.turnstile.reset(widgetIdRef.current);
            } catch {
              // Ignore widget reset error
            }
          }
        }
      }
    };

    loadTurnstileWidget()
      .then((turnstile) => {
        if (cancelled || !widgetContainerRef.current) return;
        setVerifyStatus("ready");
        widgetIdRef.current = turnstile.render(widgetContainerRef.current, {
          sitekey: TURNSTILE_SITEKEY,
          action: TURNSTILE_ACTION,
          theme: "dark",
          language: "ar",
          callback: (token: string) => {
            void submitToken(token);
          },
          "error-callback": () => {
            if (cancelled) return;
            setVerifyStatus("error");
            setErrorMessage(
              "تعذّر إتمام التحقق الأمني عبر Cloudflare Turnstile. قد يكون النطاق الحالي غير مضاف في إعدادات الحماية الأصلية."
            );
          },
          "expired-callback": () => {
            if (cancelled) return;
            setVerifyStatus("error");
            setErrorMessage("انتهت صلاحية التحقق. يُرجى المحاولة مرة أخرى.");
            if (widgetIdRef.current && window.turnstile) {
              try {
                window.turnstile.reset(widgetIdRef.current);
              } catch {
                // Ignore
              }
            }
          },
          "timeout-callback": () => {
            if (cancelled) return;
            setVerifyStatus("error");
            setErrorMessage("انتهت مهلة التحقق الأمني. يُرجى المحاولة مرة أخرى.");
            if (widgetIdRef.current && window.turnstile) {
              try {
                window.turnstile.reset(widgetIdRef.current);
              } catch {
                // Ignore
              }
            }
          },
        });
      })
      .catch((err) => {
        if (cancelled) return;
        setVerifyStatus("error");
        setErrorMessage(
          err instanceof Error
            ? err.message
            : "تعذّر تحميل أداة التحقق الأمني. يُرجى المحاولة مجدداً."
        );
      });

    return () => {
      cancelled = true;
      if (widgetIdRef.current && window.turnstile) {
        try {
          window.turnstile.remove(widgetIdRef.current);
        } catch {
          // Ignore remove error
        }
        widgetIdRef.current = null;
      }
    };
  }, [attempt, onVerified]);

  return (
    <div className="min-h-[100dvh] sodfa-backdrop flex flex-col">
      <header className="border-b border-white/8 bg-[#090b10]/85 backdrop-blur-md">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <SodfaLogo size="sm" />
          <button
            type="button"
            onClick={onBack}
            className="min-h-[40px] px-4 py-2 rounded-xl border border-white/10 text-sm font-medium text-[#b4b8c5] hover:text-[#f5f2eb] hover:border-white/25 inline-flex items-center gap-2 transition-colors cursor-pointer"
          >
            <ArrowRight className="w-4 h-4" />
            <span>العودة</span>
          </button>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-md sodfa-glass rounded-3xl border border-white/10 p-6 sm:p-8 text-center shadow-[0_24px_60px_rgba(0,0,0,0.55)]">
          <div className="w-14 h-14 mx-auto mb-5 rounded-2xl bg-[#d4af37]/12 border border-[#d4af37]/30 flex items-center justify-center">
            <ShieldCheck className="w-7 h-7 text-[#e8c96b]" />
          </div>

          <h1 className="font-display text-2xl font-bold text-[#f5f2eb] mb-2">
            جاري التحقق الأمني قبل الاتصال
          </h1>

          <p className="text-sm text-[#b4b8c5] leading-relaxed mb-5">
            نستخدم أداة الحماية الأصلية للتأكد من أنك شخص حقيقي قبل فتح قناة المحادثة المباشرة.
          </p>

          {selectedCountry && (
            <div className="inline-flex items-center gap-2.5 px-4 py-2 rounded-xl bg-white/[0.04] border border-white/10 mb-6">
              <ArabFlag code={selectedCountry.code} label={selectedCountry.nameAr} className="w-6 h-4" />
              <span className="text-xs sm:text-sm text-[#e6e1d5]">
                الدولة المختارة: <strong>{selectedCountry.nameAr}</strong>
              </span>
            </div>
          )}

          {/* Turnstile Mount Container */}
          <div className="min-h-[76px] flex flex-col items-center justify-center gap-3 py-2">
            <div ref={widgetContainerRef} className="min-h-[65px] flex items-center justify-center" />

            {verifyStatus === "loading" && (
              <p className="text-xs sm:text-sm text-[#b4b8c5] m-0">
                جاري تحميل أداة التحقق الأمني...
              </p>
            )}

            {verifyStatus === "verifying" && (
              <p className="text-xs sm:text-sm text-[#e8c96b] font-medium m-0">
                جاري الاتصال بالخادم وتوثيق الجلسة...
              </p>
            )}
          </div>

          {verifyStatus === "error" && errorMessage && (
            <div
              role="alert"
              className="mt-4 rounded-2xl border border-[#fb7185]/35 bg-[#fb7185]/10 p-4 text-right space-y-3"
            >
              <div className="flex items-start gap-2.5">
                <AlertCircle className="w-5 h-5 text-[#fb7185] shrink-0 mt-0.5" />
                <p className="text-xs sm:text-sm text-[#ffd5dc] leading-relaxed m-0">
                  {errorMessage}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAttempt((prev) => prev + 1)}
                className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-gradient-to-l from-[#e8c96b] to-[#d4af37] text-[#090b10] font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer hover:brightness-105 transition-all"
              >
                <RefreshCw className="w-4 h-4" />
                <span>إعادة المحاولة</span>
              </button>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};
