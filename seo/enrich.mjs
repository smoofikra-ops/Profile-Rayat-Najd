// Adds site-wide entity data, the profile-root route and crawl files to seo/routes.json.
// Run after extracting content:
//   node seo/extract-profile.mjs                       (profile pages → seo/profile-static.html)
//   node scripts/extract-routes.mjs --base http://localhost:4312 --site https://profile.rayatnajd.com \
//        --paths "/catalog/" --out seo/routes.json --max-bytes 200000   (catalog → routes.json)
//   node seo/enrich.mjs
// Every fact below is taken from the company profile (profile-v2/profile.html, pages 1, 2, 3, 6, 12, 22, 28),
// the viewer config (profile-site/index.html, links.js) or the main site's own JSON-LD (www.rayatnajd.com,
// same Organization @id so both sites describe one entity). Nothing is invented; no ratings, hours or street address.
import fs from "node:fs";
const f = "seo/routes.json";
const cfg = JSON.parse(fs.readFileSync(f, "utf8"));
const site = "https://profile.rayatnajd.com";
const MAIN = "https://www.rayatnajd.com";
const ORG = `${MAIN}/#organization`;        // same @id as www.rayatnajd.com
const WEBSITE = `${site}/#website`;
const PDF = `${site}/files/Rayat-Najd-Company-Profile.pdf`;

cfg.site = site;
cfg.trailingSlash = true;
cfg.lang = "ar"; cfg.dir = "rtl"; cfg.locale = "ar_SA";
cfg.siteName = "رايات نجد | Rayat Najd";
cfg.robots = "default";
cfg.disallow = [];
cfg.fallbackStyle = "max-width:1100px;margin:0 auto;padding:24px;line-height:1.9";

const services = [
  ["التشجير وتنمية الغطاء النباتي", "زراعة الأنواع المحلية، إعادة تأهيل المراعي، الرعاية والسقيا للمشاريع البيئية."],
  ["توريد الأشجار والنخيل", "من مشاتل المؤسسة في منطقة الرياض: نخيل واشنطونيا ونخيل التمر والأشجار المحلية."],
  ["تنسيق المواقع والحدائق", "تنسيق المواقع العامة والسكنية والحدائق والممرات والمسطحات الخضراء."],
  ["شبكات الري", "توريد وتركيب وتشغيل شبكات الري والخزانات وخطوط التغذية."],
  ["نقل الأشجار الكبيرة وإزالتها", "قلع ونقل وإعادة زراعة الأشجار والنخيل المعمّرة ومعالجتها قبل النقل."],
  ["التشغيل والصيانة والأعمال المساندة", "عقود الرعاية والصيانة، وأعمال التسوير والسياج والأعمال المدنية المرتبطة بالمواقع."],
];

cfg.jsonLdGlobal = [
  {
    "@context": "https://schema.org", "@type": "Organization", "@id": ORG,
    name: "رايات نجد للتشجير والاستدامة البيئية",
    legalName: "مؤسسة رايات نجد للمقاولات",
    alternateName: ["Rayat Najd", "رايات نجد", "Rayat Najd Contracting Est."],
    url: `${MAIN}/`,
    logo: "https://cdn.rayatnajd.com/01-brand/logo/rayatnajd-logo.png",
    image: `${site}/pages/p01.webp`,
    description: "مؤسسة سعودية مقرها الرياض، تعمل منذ عام 2018 في المقاولات وتنفيذ أعمال التشجير وتنمية الغطاء النباتي وتنسيق المواقع وتوريد الأشجار والنخيل وشبكات الري، لصالح جهات حكومية وشركات تطوير ومقاولين رئيسيين.",
    slogan: "نبني حاضرًا .. لمستقبل أفضل",
    foundingDate: "2018",
    telephone: "+966557555716",
    email: "info@rayatnajd.com",
    address: { "@type": "PostalAddress", addressLocality: "الرياض", addressRegion: "منطقة الرياض", addressCountry: "SA" },
    areaServed: { "@type": "Country", name: "المملكة العربية السعودية" },
    vatID: "310207303600003",
    identifier: [
      { "@type": "PropertyValue", propertyID: "السجل التجاري (CR)", value: "1010450312" },
      { "@type": "PropertyValue", propertyID: "الرقم الوطني الموحد", value: "7004164385" },
    ],
    contactPoint: { "@type": "ContactPoint", telephone: "+966557555716", email: "info@rayatnajd.com", contactType: "sales", areaServed: "SA", availableLanguage: ["ar", "en"] },
    knowsAbout: ["التشجير", "تنمية الغطاء النباتي", "إعادة تأهيل المراعي", "توريد الأشجار والنخيل", "المشاتل", "تنسيق المواقع والحدائق", "شبكات الري", "نقل الأشجار والنخيل", "التشغيل والصيانة"],
    hasOfferCatalog: {
      "@type": "OfferCatalog", name: "قطاعات الأعمال",
      itemListElement: services.map(([name, description]) => ({ "@type": "Offer", itemOffered: { "@type": "Service", name, description, provider: { "@id": ORG }, areaServed: { "@type": "Country", name: "المملكة العربية السعودية" } } })),
    },
    sameAs: ["https://www.instagram.com/rayatnajd1/", "https://twitter.com/rayatnajd", "https://www.linkedin.com/company/rayatnajd"],
  },
  { "@context": "https://schema.org", "@type": "WebSite", "@id": WEBSITE, url: `${site}/`, name: "الملف التعريفي لرايات نجد", alternateName: "Rayat Najd Company Profile", inLanguage: "ar", publisher: { "@id": ORG } },
];

// ---- routes ----
const profileHtml = fs.readFileSync("seo/profile-static.html", "utf8").trim();
const catalog = cfg.routes.find((r) => r.path.replace(/\/$/, "") === "/catalog");
if (!catalog) throw new Error("run extract-routes for /catalog/ first");
const crumbs = (items) => ({ "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: items.map(([name, item], i) => ({ "@type": "ListItem", position: i + 1, name, item })) });

const home = {
  path: "/",
  title: "رايات نجد للتشجير والاستدامة البيئية — الملف التعريفي 2026",
  description: "الملف التعريفي لمؤسسة رايات نجد للمقاولات في الرياض منذ 2018: التشجير وتنمية الغطاء النباتي، توريد الأشجار والنخيل من مشاتلها، تنسيق المواقع، شبكات الري ونقل الأشجار.",
  ogImage: `${site}/pages/p01.webp`,
  priority: 1.0, changefreq: "monthly",
  html: profileHtml,
  jsonLd: [{
    "@context": "https://schema.org", "@type": "WebPage", "@id": `${site}/#webpage`, url: `${site}/`,
    name: "الملف التعريفي لمؤسسة رايات نجد للمقاولات 2026", inLanguage: "ar",
    isPartOf: { "@id": WEBSITE }, about: { "@id": ORG }, publisher: { "@id": ORG },
    primaryImageOfPage: { "@type": "ImageObject", url: `${site}/pages/p01.webp` },
    hasPart: { "@type": "DigitalDocument", name: "الملف التعريفي لرايات نجد (PDF)", url: PDF, encodingFormat: "application/pdf", inLanguage: "ar", numberOfPages: 28, publisher: { "@id": ORG } },
  }],
};
Object.assign(catalog, {
  path: "/catalog/", template: "catalog/index.html", out: "catalog/index.html",
  title: "الكتالوج النباتي وكتالوج المنتجات — رايات نجد",
  ogImage: `${site}/rayat-najd-profile-og-image.png`,
  priority: 0.8, changefreq: "monthly",
  jsonLd: [
    { "@context": "https://schema.org", "@type": "WebPage", "@id": `${site}/catalog/#webpage`, url: `${site}/catalog/`, name: "الكتالوج النباتي وكتالوج المنتجات — رايات نجد", inLanguage: "ar", isPartOf: { "@id": WEBSITE }, about: { "@id": ORG }, publisher: { "@id": ORG } },
    crumbs([["الملف التعريفي", `${site}/`], ["كتالوج المنتجات", `${site}/catalog/`]]),
  ],
});
cfg.routes = [home, catalog];

cfg.llms = `# رايات نجد للتشجير والاستدامة البيئية (مؤسسة رايات نجد للمقاولات)

> مؤسسة سعودية مقرها الرياض، تعمل منذ عام 2018 في المقاولات وتنفيذ أعمال التشجير وتنمية الغطاء النباتي وتنسيق المواقع وتوريد الأشجار والنخيل وشبكات الري، لصالح جهات حكومية وشركات تطوير ومقاولين رئيسيين. لديها مشتلان في منطقة الرياض (الحائر والمنصورية).

هذا الموقع هو الملف التعريفي الرسمي للمؤسسة (28 صفحة) والكتالوج النباتي. الموقع الرئيسي: ${MAIN}/

- الهاتف والواتساب: +966557555716 (055 755 5716)
- البريد: info@rayatnajd.com
- المقر: الرياض — المملكة العربية السعودية
- السجل التجاري: 1010450312 · الرقم الضريبي: 310207303600003
- شهادات ISO 9001:2015 و ISO 14001:2015 و ISO 45001:2018 (سارية حتى 02/03/2028 حسب الملف التعريفي)

## قطاعات الأعمال
${services.map(([n, d]) => `- ${n}: ${d}`).join("\n")}

## الصفحات
- [${home.title}](${site}/): ${home.description}
- [الملف التعريفي PDF](${PDF}): النسخة الرقمية الكاملة (28 صفحة).
- [${catalog.title}](${site}/catalog/): ${catalog.description}
- [الموقع الرئيسي لرايات نجد](${MAIN}/)
`;
fs.writeFileSync(f, JSON.stringify(cfg, null, 2) + "\n");
console.log(`[enrich] ${cfg.routes.length} routes; profile copy ${Buffer.byteLength(profileHtml)} bytes`);
