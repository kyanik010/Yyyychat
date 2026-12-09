export const CANONICAL_ORIGIN = "https://sodfa.cc.cd";
export const PRIMARY_HOST = "sodfa.cc.cd";
export const WORKER_DEV_HOST = "sodfa-chat.kyaniky01.workers.dev";
export const SITE_LASTMOD = "2026-12-09";
export const OG_IMAGE_URL = `${CANONICAL_ORIGIN}/assets/sodfa-logo.png`;

export type PublicRouteId = "home" | "random-chat" | "rooms" | "saudi-chat" | "privacy";

export interface SeoPageConfig {
  id: PublicRouteId;
  path: string;
  title: string;
  description: string;
  h1: string;
  breadcrumbLabel: string;
  changefreq: "daily" | "weekly" | "monthly";
  priority: string;
  jsonLd: Record<string, unknown>;
  ssrHtml: string;
}

const ORG_NODE = {
  "@type": "Organization",
  "@id": `${CANONICAL_ORIGIN}/#organization`,
  name: "صُدفة",
  url: `${CANONICAL_ORIGIN}/`,
  logo: {
    "@type": "ImageObject",
    url: OG_IMAGE_URL,
    width: 1254,
    height: 1254,
  },
};

const WEBSITE_NODE = {
  "@type": "WebSite",
  "@id": `${CANONICAL_ORIGIN}/#website`,
  url: `${CANONICAL_ORIGIN}/`,
  name: "صُدفة — منصة الدردشة العربية",
  description:
    "منصة عربية للدردشة النصية العشوائية الفورية وغرف الدردشة العامة في السعودية والخليج والوطن العربي دون تسجيل.",
  inLanguage: "ar",
  publisher: { "@id": `${CANONICAL_ORIGIN}/#organization` },
};

function buildBreadcrumbNode(pagePath: string, label: string) {
  return {
    "@type": "BreadcrumbList",
    "@id": `${CANONICAL_ORIGIN}${pagePath}#breadcrumb`,
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "الرئيسية",
        item: `${CANONICAL_ORIGIN}/`,
      },
      {
        "@type": "ListItem",
        position: 2,
        name: label,
        item: `${CANONICAL_ORIGIN}${pagePath}`,
      },
    ],
  };
}

function buildSsrNav(): string {
  return `<header dir="rtl"><nav aria-label="التنقل الرئيسي"><a href="/">صُدفة — الرئيسية</a> · <a href="/random-chat">الدردشة العشوائية</a> · <a href="/rooms">غرف الدردشة</a> · <a href="/saudi-chat">دردشة سعودية والخليج</a> · <a href="/privacy">الخصوصية والأمان</a></nav></header>`;
}

function buildSsrBreadcrumb(label: string): string {
  return `<nav aria-label="مسار التنقل"><a href="/">الرئيسية</a> / <span>${label}</span></nav>`;
}

export const PUBLIC_SEO_ROUTES: SeoPageConfig[] = [
  {
    id: "home",
    path: "/",
    title: "صُدفة — دردشة عربية عشوائية وغرف شات مباشر بدون تسجيل",
    description:
      "منصة صُدفة للدردشة العربية المباشرة: تعارف عشوائي حسب الدولة وغرف دردشة عربية في السعودية والخليج و٢٢ دولة دون تسجيل أو حفظ للسجل.",
    h1: "لقاء جديد.. وحكاية قد تبدأ صدفة",
    breadcrumbLabel: "الرئيسية",
    changefreq: "daily",
    priority: "1.0",
    jsonLd: {
      "@context": "https://schema.org",
      "@graph": [
        ORG_NODE,
        WEBSITE_NODE,
        {
          "@type": "WebPage",
          "@id": `${CANONICAL_ORIGIN}/#webpage`,
          url: `${CANONICAL_ORIGIN}/`,
          name: "صُدفة — دردشة عربية عشوائية وغرف شات مباشر بدون تسجيل",
          description:
            "منصة صُدفة للدردشة العربية المباشرة: تعارف عشوائي حسب الدولة وغرف دردشة عربية في السعودية والخليج و٢٢ دولة دون تسجيل أو حفظ للسجل.",
          inLanguage: "ar",
          isPartOf: { "@id": `${CANONICAL_ORIGIN}/#website` },
          about: { "@id": `${CANONICAL_ORIGIN}/#organization` },
        },
      ],
    },
    ssrHtml: `${buildSsrNav()}<main dir="rtl"><h1>لقاء جديد.. وحكاية قد تبدأ صدفة</h1><p>صُدفة منصة عربية تجمع بين الدردشة العشوائية الفردية وغرف الدردشة العربية المباشرة دون تسجيل حساب أو طلب بريد إلكتروني أو رقم هاتف.</p><section><h2>الدردشة العشوائية الفردية في ٢٢ دولة عربية</h2><p>اختر دولتك وابدأ <a href="/random-chat">دردشة عشوائية عربية بدون تسجيل</a> مع أشخاص جدد لحظياً عبر اتصال مباشر لا يحفظ سجل المحادثات.</p></section><section><h2>غرف الدردشة العربية العامة</h2><p>تصفح <a href="/rooms">غرف الدردشة المباشرة</a> مثل الغرفة العربية العامة وغرفة التعارف وغرف الدول العربية، أو انتقل مباشرة إلى <a href="/saudi-chat">دردشة سعودية وشات السعودية والخليج</a>.</p></section><section><h2>الخصوصية والأمان</h2><p>تعرف على <a href="/privacy">سياسة الخصوصية وقواعد الاستخدام في صُدفة</a> لحوار آمن ومحترم.</p></section></main>`,
  },
  {
    id: "random-chat",
    path: "/random-chat",
    title: "دردشة عشوائية عربية بدون تسجيل — تعارف فوري | صُدفة",
    description:
      "ابدأ دردشة عشوائية عربية فورية ١-على-١ حسب الدولة دون تسجيل حساب أو رقم هاتف، مع محادثات مؤقتة تُمحى فور الإغلاق وحرية الانتقال بضغطة واحدة.",
    h1: "دردشة عشوائية عربية فورية بدون تسجيل",
    breadcrumbLabel: "الدردشة العشوائية",
    changefreq: "weekly",
    priority: "0.9",
    jsonLd: {
      "@context": "https://schema.org",
      "@graph": [
        ORG_NODE,
        WEBSITE_NODE,
        buildBreadcrumbNode("/random-chat", "الدردشة العشوائية"),
        {
          "@type": "WebPage",
          "@id": `${CANONICAL_ORIGIN}/random-chat#webpage`,
          url: `${CANONICAL_ORIGIN}/random-chat`,
          name: "دردشة عشوائية عربية بدون تسجيل — تعارف فوري | صُدفة",
          description:
            "ابدأ دردشة عشوائية عربية فورية ١-على-١ حسب الدولة دون تسجيل حساب أو رقم هاتف، مع محادثات مؤقتة تُمحى فور الإغلاق وحرية الانتقال بضغطة واحدة.",
          inLanguage: "ar",
          isPartOf: { "@id": `${CANONICAL_ORIGIN}/#website` },
          breadcrumb: { "@id": `${CANONICAL_ORIGIN}/random-chat#breadcrumb` },
        },
      ],
    },
    ssrHtml: `${buildSsrNav()}<main dir="rtl">${buildSsrBreadcrumb("الدردشة العشوائية")}<h1>دردشة عشوائية عربية فورية بدون تسجيل</h1><p>تتيح لك خدمة التعارف العشوائي في صُدفة بدء محادثة نصية فردية مباشرة مع متصل من الدولة العربية التي تختارها من بين ٢٢ دولة عربية دون الحاجة لإنشاء حساب.</p><section><h2>كيف تعمل الدردشة العشوائية في صُدفة؟</h2><p>اختر الدولة المناسبة مثل السعودية أو الإمارات أو مصر أو المغرب، ليصلك الخادم فوراً بمتصل آخر في نفس الغرفة الفردية مع إمكانية الانتقال إلى شخص جديد أو إنهاء المحادثة في أي لحظة.</p></section><section><h2>خصوصية كاملة في المحادثات الفردية</h2><p>لا يتم تخزين رسائل الدردشة العشوائية في قاعدة بيانات؛ بمجرد إغلاق الجلسة تنتهي الرسائل من ذاكرة الاتصال. للمزيد راجع <a href="/privacy">الخصوصية والأمان</a> أو جرّب <a href="/rooms">غرف الدردشة الجماعية</a> و<a href="/saudi-chat">دردشة السعودية والخليج</a>.</p></section></main>`,
  },
  {
    id: "rooms",
    path: "/rooms",
    title: "غرف الدردشة العربية المباشرة — شات عربي جماعي | صُدفة",
    description:
      "انضم إلى ٢٤ غرفة دردشة عربية عامة ومباشرة تشمل الغرفة العربية العامة وغرفة التعارف وغرف الدول العربية مع عداد متصلين لحظي دون تسجيل.",
    h1: "غرف الدردشة العربية العامة والمباشرة",
    breadcrumbLabel: "غرف الدردشة",
    changefreq: "daily",
    priority: "0.9",
    jsonLd: {
      "@context": "https://schema.org",
      "@graph": [
        ORG_NODE,
        WEBSITE_NODE,
        buildBreadcrumbNode("/rooms", "غرف الدردشة"),
        {
          "@type": "WebPage",
          "@id": `${CANONICAL_ORIGIN}/rooms#webpage`,
          url: `${CANONICAL_ORIGIN}/rooms`,
          name: "غرف الدردشة العربية المباشرة — شات عربي جماعي | صُدفة",
          description:
            "انضم إلى ٢٤ غرفة دردشة عربية عامة ومباشرة تشمل الغرفة العربية العامة وغرفة التعارف وغرف الدول العربية مع عداد متصلين لحظي دون تسجيل.",
          inLanguage: "ar",
          isPartOf: { "@id": `${CANONICAL_ORIGIN}/#website` },
          breadcrumb: { "@id": `${CANONICAL_ORIGIN}/rooms#breadcrumb` },
        },
      ],
    },
    ssrHtml: `${buildSsrNav()}<main dir="rtl">${buildSsrBreadcrumb("غرف الدردشة")}<h1>غرف الدردشة العربية العامة والمباشرة</h1><p>استكشف غرف الدردشة الجماعية في صُدفة: الغرفة العربية العامة، وغرفة التعارف، و٢٢ غرفة مخصصة للدول العربية مع عرض لحظي لعدد المتواجدين داخل كل غرفة.</p><section><h2>اختر الغرفة المناسبة وادخل بلقب اختياري</h2><p>تعمل الغرف العامة في الوقت الفعلي عبر اتصال مباشر مستقل عن نظام التعارف الفردي، مع حماية تلقائية ضد الإغراق وتحديث فوري لرسائل المشاركين.</p></section><section><h2>روابط سريعة</h2><p>هل تفضل محادثة ثنائية خاصة؟ انتقل إلى <a href="/random-chat">الدردشة العشوائية الفردية</a> أو تصفح <a href="/saudi-chat">دردشة سعودية وشات السعودية والخليج</a>.</p></section></main>`,
  },
  {
    id: "saudi-chat",
    path: "/saudi-chat",
    title: "دردشة سعودية وشات السعودية والخليج مباشر بدون تسجيل | صُدفة",
    description:
      "تواصل الآن عبر شات السعودية ودردشة خليجية مباشرة: تعارف عشوائي فوري مع متصلين من السعودية والخليج أو انضم لغرفة السعودية دون تسجيل أو حساب.",
    h1: "دردشة سعودية وشات السعودية والخليج المباشر",
    breadcrumbLabel: "دردشة سعودية والخليج",
    changefreq: "daily",
    priority: "0.9",
    jsonLd: {
      "@context": "https://schema.org",
      "@graph": [
        ORG_NODE,
        WEBSITE_NODE,
        buildBreadcrumbNode("/saudi-chat", "دردشة سعودية والخليج"),
        {
          "@type": "WebPage",
          "@id": `${CANONICAL_ORIGIN}/saudi-chat#webpage`,
          url: `${CANONICAL_ORIGIN}/saudi-chat`,
          name: "دردشة سعودية وشات السعودية والخليج مباشر بدون تسجيل | صُدفة",
          description:
            "تواصل الآن عبر شات السعودية ودردشة خليجية مباشرة: تعارف عشوائي فوري مع متصلين من السعودية والخليج أو انضم لغرفة السعودية دون تسجيل أو حساب.",
          inLanguage: "ar",
          isPartOf: { "@id": `${CANONICAL_ORIGIN}/#website` },
          breadcrumb: { "@id": `${CANONICAL_ORIGIN}/saudi-chat#breadcrumb` },
        },
        {
          "@type": "FAQPage",
          mainEntity: [
            {
              "@type": "Question",
              name: "هل يتطلب شات السعودية في صُدفة تسجيل حساب أو رقم جوال؟",
              acceptedAnswer: {
                "@type": "Answer",
                text: "لا، يمكنك بدء الدردشة السعودية العشوائية أو دخول غرفة السعودية مباشرة دون بريد إلكتروني أو رقم جوال أو تسجيل حساب.",
              },
            },
            {
              "@type": "Question",
              name: "ما الفرق بين الدردشة السعودية الفردية وغرفة السعودية العامة؟",
              acceptedAnswer: {
                "@type": "Answer",
                text: "الدردشة السعودية الفردية تصلك بشخص واحد في محادثة ثنائية لا تُحفظ، بينما غرفة السعودية مساحة جماعية للحوار المفتوح مع الحاضرين.",
              },
            },
          ],
        },
      ],
    },
    ssrHtml: `${buildSsrNav()}<main dir="rtl">${buildSsrBreadcrumb("دردشة سعودية والخليج")}<h1>دردشة سعودية وشات السعودية والخليج المباشر</h1><p>ابدأ محادثة فورية مع مشاركين من المملكة العربية السعودية ودول الخليج العربي (الإمارات، الكويت، قطر، البحرين، عُمان) عبر التعارف العشوائي الفردي أو غرف الدردشة الخليجية العامة دون تسجيل.</p><section><h2>خيارات التواصل في السعودية والخليج</h2><h3>١. تعارف عشوائي فردي في السعودية والخليج</h3><p>اتصال مباشر ١-على-١ مع شخص من السعودية أو إحدى دول الخليج مع إمكانية التبديل إلى محاور جديد في أي وقت.</p><h3>٢. غرفة السعودية وغرف دول الخليج العامة</h3><p>دردشة جماعية مفتوحة بلقب اختياري وعداد متصلين حي، ومتوافقة بسلاسة مع الهواتف والأجهزة اللوحية.</p></section><section><h2>أسئلة شائعة حول شات السعودية</h2><h3>هل يتطلب شات السعودية تسجيل حساب أو رقم جوال؟</h3><p>لا، الدخول فوري ومجاني دون طلب بيانات شخصية.</p><h3>ما الفرق بين الدردشة الفردية وغرفة السعودية؟</h3><p>المحادثة الفردية تجمعك بشخص واحد ولا تُحفظ رسائلها، بينما الغرفة العامة حوار جماعي مفتوح.</p><p>انتقل أيضاً إلى <a href="/random-chat">الدردشة العشوائية لكل الدول العربية</a> أو <a href="/rooms">جميع غرف الدردشة</a> أو <a href="/privacy">سياسة الخصوصية</a>.</p></section></main>`,
  },
  {
    id: "privacy",
    path: "/privacy",
    title: "الخصوصية والأمان وقواعد الاستخدام — منصة صُدفة",
    description:
      "تعرف على سياسة الخصوصية في صُدفة: لا تسجيل ولا حسابات، رسائل التعارف العشوائي لا تُحفظ، حماية ضد الإغراق في الغرف، وآلية التواصل مع الإدارة.",
    h1: "الخصوصية والأمان وقواعد الاستخدام في صُدفة",
    breadcrumbLabel: "الخصوصية والأمان",
    changefreq: "monthly",
    priority: "0.7",
    jsonLd: {
      "@context": "https://schema.org",
      "@graph": [
        ORG_NODE,
        WEBSITE_NODE,
        buildBreadcrumbNode("/privacy", "الخصوصية والأمان"),
        {
          "@type": "WebPage",
          "@id": `${CANONICAL_ORIGIN}/privacy#webpage`,
          url: `${CANONICAL_ORIGIN}/privacy`,
          name: "الخصوصية والأمان وقواعد الاستخدام — منصة صُدفة",
          description:
            "تعرف على سياسة الخصوصية في صُدفة: لا تسجيل ولا حسابات، رسائل التعارف العشوائي لا تُحفظ، حماية ضد الإغراق في الغرف، وآلية التواصل مع الإدارة.",
          inLanguage: "ar",
          isPartOf: { "@id": `${CANONICAL_ORIGIN}/#website` },
          breadcrumb: { "@id": `${CANONICAL_ORIGIN}/privacy#breadcrumb` },
        },
        {
          "@type": "FAQPage",
          mainEntity: [
            {
              "@type": "Question",
              name: "هل تحفظ صُدفة رسائل التعارف العشوائي الفردي؟",
              acceptedAnswer: {
                "@type": "Answer",
                text: "لا، رسائل التعارف العشوائي ١-على-١ تنتقل لحظياً عبر قناة الاتصال المباشر ولا يتم تخزينها في قاعدة بيانات.",
              },
            },
            {
              "@type": "Question",
              name: "كيف أتواصل مع إدارة صُدفة لإرسال ملاحظة أو شكوى؟",
              acceptedAnswer: {
                "@type": "Answer",
                text: "يمكنك استخدام زر «اقتراحاتكم – تواصل مع إدارة صُدفة» داخل المنصة لإرسال رسالتك ومتابعة الرد بشكل آمن ومجهول.",
              },
            },
          ],
        },
      ],
    },
    ssrHtml: `${buildSsrNav()}<main dir="rtl">${buildSsrBreadcrumb("الخصوصية والأمان")}<h1>الخصوصية والأمان وقواعد الاستخدام في صُدفة</h1><p>تضع منصة صُدفة خصوصية المستخدم وأمانه في المقدمة، مع توفير بيئة حوار عربية محترمة لا تتطلب إنشاء حساب أو مشاركة بيانات شخصية.</p><section><h2>ماذا يُحفظ وماذا لا يُحفظ؟</h2><p>محادثات التعارف العشوائي الفردية فورية ومؤقتة ولا تُخزن في قواعد بيانات، أما غرف الدردشة العامة فتحتفظ مؤقتاً بآخر ٦٠ رسالة لتظهر للداخلين الجدد. وفي حال إرسال رسالة عبر نافذة «اقتراحاتكم»، تُربط الجلسة بملف تعريف آمن ومجهول لمتابعة الرد من الإدارة.</p></section><section><h2>قواعد الاستخدام المحترم</h2><p>يُمنع الإغراق أو إرسال الروابط المؤذية أو انتحال الشخصيات أو الإساءة للمشاركين. يمكنك العودة إلى <a href="/">الرئيسية</a> أو <a href="/random-chat">بدء الدردشة العشوائية</a>.</p></section></main>`,
  },
];

const ROUTE_BY_PATH = new Map<string, SeoPageConfig>(
  PUBLIC_SEO_ROUTES.map((route) => [route.path, route])
);

export function normalizePathname(pathname: string): string {
  if (!pathname || pathname === "/") return "/";
  const stripped = pathname.replace(/\/+$/, "");
  return stripped || "/";
}

export function getPublicRouteByPath(pathname: string): SeoPageConfig | null {
  return ROUTE_BY_PATH.get(normalizePathname(pathname)) ?? null;
}

export function isAdminPath(pathname: string): boolean {
  return normalizePathname(pathname) === "/admin";
}

export function isKnownAppRoute(pathname: string): boolean {
  const normalized = normalizePathname(pathname);
  return ROUTE_BY_PATH.has(normalized) || normalized === "/admin";
}

export function escapeHtml(input: string): string {
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function buildRobotsTxt(): string {
  return [
    "User-agent: *",
    "Allow: /",
    "Disallow: /admin",
    "Disallow: /api/",
    "Disallow: /ws/",
    "",
    `Sitemap: ${CANONICAL_ORIGIN}/sitemap.xml`,
    "",
  ].join("\n");
}

export function buildSitemapXml(): string {
  const seen = new Set<string>();
  const urlEntries: string[] = [];

  for (const route of PUBLIC_SEO_ROUTES) {
    const loc = `${CANONICAL_ORIGIN}${route.path}`;
    if (seen.has(loc)) continue;
    seen.add(loc);
    urlEntries.push(
      [
        "  <url>",
        `    <loc>${loc}</loc>`,
        `    <lastmod>${SITE_LASTMOD}</lastmod>`,
        `    <changefreq>${route.changefreq}</changefreq>`,
        `    <priority>${route.priority}</priority>`,
        "  </url>",
      ].join("\n")
    );
  }

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urlEntries,
    "</urlset>",
    "",
  ].join("\n");
}

export function buildAdminSsrHtml(): string {
  return `<main dir="rtl"><h1>بوابة إدارة صُدفة</h1><p>يتطلب الوصول إلى هذه الصفحة تسجيل دخول المدير المصرح له.</p></main>`;
}

export function buildNotFoundHtml(requestedPath: string): string {
  const safePath = escapeHtml(requestedPath || "/");
  return `<!doctype html>
<html lang="ar" dir="rtl" class="dark">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>الصفحة غير موجودة (404) — صُدفة</title>
    <meta name="description" content="عذراً، الصفحة المطلوبة غير موجودة على منصة صُدفة." />
    <meta name="robots" content="noindex, nofollow" />
    <link rel="icon" type="image/png" href="/assets/sodfa-logo.png" />
    <style>
      body{margin:0;min-height:100vh;background:#0b0714;color:#fff5ee;font-family:system-ui,-apple-system,sans-serif;display:flex;align-items:center;justify-content:center;padding:24px}
      .card{max-width:560px;width:100%;background:#140e24;border:1px solid rgba(255,241,228,.12);border-radius:24px;padding:32px;text-align:center}
      .code{font-size:56px;font-weight:800;color:#ec1d6e;margin:0 0 8px}
      h1{font-size:24px;margin:0 0 12px}
      p{color:#cbbfe0;line-height:1.8;margin:0 0 20px}
      code{display:inline-block;background:#0b0714;border:1px solid rgba(255,241,228,.12);padding:4px 10px;border-radius:8px;color:#f7c588;direction:ltr}
      .links{display:flex;flex-wrap:wrap;gap:10px;justify-content:center;margin-top:20px}
      a{color:#fff5ee;text-decoration:none;padding:10px 18px;border-radius:12px;border:1px solid rgba(255,241,228,.16);background:rgba(255,255,255,.04);font-weight:600;font-size:14px}
      a.primary{background:linear-gradient(135deg,#ec1d6e,#8b2be2);border-color:transparent}
    </style>
  </head>
  <body>
    <main class="card">
      <p class="code">404</p>
      <h1>الصفحة المطلوبة غير موجودة</h1>
      <p>لم نتمكن من العثور على المسار <code dir="ltr">${safePath}</code> في منصة صُدفة.</p>
      <nav class="links" aria-label="روابط العودة">
        <a class="primary" href="/">العودة إلى الرئيسية</a>
        <a href="/random-chat">الدردشة العشوائية</a>
        <a href="/rooms">غرف الدردشة</a>
        <a href="/saudi-chat">دردشة سعودية</a>
        <a href="/privacy">الخصوصية والأمان</a>
      </nav>
    </main>
  </body>
</html>`;
}
