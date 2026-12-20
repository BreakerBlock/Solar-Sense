/* Shared nav + footer, injected on every page.
   BASE is "" for root pages, "../" for pages one level deep.
   LANG is set on the translated pages (/hi/, /mr/, …; built by i18n/build.py). */
(function(){
  const BASE = window.SS_BASE || "";
  const LANG = window.SS_LANG || "en";
  // Pages that exist in every language; on a translated page these link within its folder.
  const TRANSLATED = ["index.html", "calculator.html", "subsidy.html"];
  const LANGS = [["en","English"],["hi","हिन्दी"],["mr","मराठी"],["gu","ગુજરાતી"],["ta","தமிழ்"],["te","తెలుగు"],["kn","ಕನ್ನಡ"]];
  const T = {
    hi:{calc:"कैलकुलेटर",guides:"गाइड",subsidy:"सब्सिडी",tariffs:"राज्यवार टैरिफ",cta:"बचत का अनुमान →",tools:"टूल",learn:"गाइड (अंग्रेज़ी में)",solarCalc:"सोलर कैलकुलेटर",pmsg:"पीएम सूर्य घर सब्सिडी",privacy:"गोपनीयता नीति",note:"भारतीय घरों और व्यवसायों के लिए रूफटॉप सोलर समझने के मुफ़्त टूल — लागत, सब्सिडी, बचत और खाली जगह से कमाई। आंकड़े अनुमानित हैं; हमेशा प्रमाणित इंस्टॉलरों से कोटेशन लें।",legal:"यह साइट केवल सामान्य जानकारी देती है, यह वित्तीय या इंजीनियरिंग सलाह नहीं है।"},
    mr:{calc:"कॅल्क्युलेटर",guides:"मार्गदर्शक",subsidy:"अनुदान",tariffs:"राज्यनिहाय दर",cta:"बचतीचा अंदाज →",tools:"साधने",learn:"मार्गदर्शक (इंग्रजीत)",solarCalc:"सोलर कॅल्क्युलेटर",pmsg:"पीएम सूर्य घर अनुदान",privacy:"गोपनीयता धोरण",note:"भारतीय घरे आणि व्यवसायांसाठी रूफटॉप सोलर समजून घेण्याची मोफत साधने — खर्च, अनुदान, बचत आणि रिकाम्या जागेतून कमाई. आकडे अंदाजे आहेत; नेहमी प्रमाणित इन्स्टॉलरकडून कोटेशन घ्या.",legal:"ही साइट फक्त सामान्य माहिती देते; हा आर्थिक किंवा अभियांत्रिकी सल्ला नाही."},
    gu:{calc:"કેલ્ક્યુલેટર",guides:"માર્ગદર્શિકા",subsidy:"સબસિડી",tariffs:"રાજ્યવાર ટેરિફ",cta:"બચતનો અંદાજ →",tools:"સાધનો",learn:"માર્ગદર્શિકા (અંગ્રેજીમાં)",solarCalc:"સોલર કેલ્ક્યુલેટર",pmsg:"પીએમ સૂર્ય ઘર સબસિડી",privacy:"ગોપનીયતા નીતિ",note:"ભારતીય ઘરો અને વ્યવસાયો માટે રૂફટોપ સોલર સમજવાનાં મફત સાધનો — ખર્ચ, સબસિડી, બચત અને ખાલી જગ્યામાંથી કમાણી. આંકડા અંદાજિત છે; હંમેશાં પ્રમાણિત ઇન્સ્ટોલર પાસેથી ક્વોટ લો.",legal:"આ સાઇટ ફક્ત સામાન્ય માહિતી આપે છે; તે નાણાકીય કે ઇજનેરી સલાહ નથી."},
    ta:{calc:"கணிப்பான்",guides:"வழிகாட்டிகள்",subsidy:"மானியம்",tariffs:"மாநில கட்டணங்கள்",cta:"சேமிப்பைக் கணக்கிடுக →",tools:"கருவிகள்",learn:"வழிகாட்டிகள் (ஆங்கிலத்தில்)",solarCalc:"சோலார் கணிப்பான்",pmsg:"பிஎம் சூர்ய கர் மானியம்",privacy:"தனியுரிமைக் கொள்கை",note:"இந்திய வீடுகள் மற்றும் வணிகங்களுக்கு கூரை சோலாரைப் புரிந்துகொள்ள இலவசக் கருவிகள் — செலவு, மானியம், சேமிப்பு மற்றும் காலி இடத்திலிருந்து வருமானம். எண்கள் தோராயமானவை; எப்போதும் சான்றளிக்கப்பட்ட நிறுவுநர்களிடம் விலைப்புள்ளி பெறுங்கள்.",legal:"இந்தத் தளம் பொதுவான தகவலை மட்டுமே வழங்குகிறது; இது நிதி அல்லது பொறியியல் ஆலோசனை அல்ல."},
    te:{calc:"కాలిక్యులేటర్",guides:"గైడ్‌లు",subsidy:"సబ్సిడీ",tariffs:"రాష్ట్రాల వారీ టారిఫ్‌లు",cta:"పొదుపు అంచనా →",tools:"టూల్స్",learn:"గైడ్‌లు (ఆంగ్లంలో)",solarCalc:"సోలార్ కాలిక్యులేటర్",pmsg:"పీఎం సూర్య ఘర్ సబ్సిడీ",privacy:"గోప్యతా విధానం",note:"భారతీయ ఇళ్లు మరియు వ్యాపారాలు రూఫ్‌టాప్ సోలార్‌ను అర్థం చేసుకోవడానికి ఉచిత టూల్స్ — ఖర్చు, సబ్సిడీ, పొదుపు మరియు ఖాళీ స్థలం నుండి ఆదాయం. అంకెలు సుమారుగా ఉంటాయి; ఎల్లప్పుడూ ధృవీకరించిన ఇన్‌స్టాలర్ల నుండి కొటేషన్లు తీసుకోండి.",legal:"ఈ సైట్ సాధారణ సమాచారం మాత్రమే అందిస్తుంది; ఇది ఆర్థిక లేదా ఇంజనీరింగ్ సలహా కాదు."},
    kn:{calc:"ಕ್ಯಾಲ್ಕುಲೇಟರ್",guides:"ಮಾರ್ಗದರ್ಶಿಗಳು",subsidy:"ಸಬ್ಸಿಡಿ",tariffs:"ರಾಜ್ಯವಾರು ದರಗಳು",cta:"ಉಳಿತಾಯದ ಅಂದಾಜು →",tools:"ಉಪಕರಣಗಳು",learn:"ಮಾರ್ಗದರ್ಶಿಗಳು (ಇಂಗ್ಲಿಷ್‌ನಲ್ಲಿ)",solarCalc:"ಸೋಲಾರ್ ಕ್ಯಾಲ್ಕುಲೇಟರ್",pmsg:"ಪಿಎಂ ಸೂರ್ಯ ಘರ್ ಸಬ್ಸಿಡಿ",privacy:"ಗೌಪ್ಯತಾ ನೀತಿ",note:"ಭಾರತೀಯ ಮನೆಗಳು ಮತ್ತು ವ್ಯವಹಾರಗಳಿಗೆ ರೂಫ್‌ಟಾಪ್ ಸೋಲಾರ್ ಅರ್ಥಮಾಡಿಕೊಳ್ಳಲು ಉಚಿತ ಉಪಕರಣಗಳು — ವೆಚ್ಚ, ಸಬ್ಸಿಡಿ, ಉಳಿತಾಯ ಮತ್ತು ಖಾಲಿ ಜಾಗದಿಂದ ಆದಾಯ. ಅಂಕಿಅಂಶಗಳು ಅಂದಾಜು; ಯಾವಾಗಲೂ ಪ್ರಮಾಣೀಕೃತ ಇನ್‌ಸ್ಟಾಲರ್‌ಗಳಿಂದ ದರಪಟ್ಟಿ ಪಡೆಯಿರಿ.",legal:"ಈ ಸೈಟ್ ಸಾಮಾನ್ಯ ಮಾಹಿತಿಯನ್ನು ಮಾತ್ರ ನೀಡುತ್ತದೆ; ಇದು ಹಣಕಾಸು ಅಥವಾ ಎಂಜಿನಿಯರಿಂಗ್ ಸಲಹೆಯಲ್ಲ."}
  };
  const L = T[LANG] || {};
  const t = (k, en) => L[k] || en;
  // Link to a page: translated pages stay in this language's folder.
  const P = (page) => (LANG !== "en" && TRANSLATED.indexOf(page) >= 0) ? page : BASE + page;

  // This page's path without the language folder, for the switcher targets.
  const parts = location.pathname.replace(/^\/(hi|mr|gu|ta|te|kn)(\/|$)/, "/");
  const page = parts.replace(/^\//, "") || "index.html";
  const hasAll = TRANSLATED.indexOf(page) >= 0;
  const target = (code) => {
    const p = hasAll ? (page === "index.html" ? "" : page) : (code === "en" ? page.replace(/^index\.html$/, "") : "");
    return code === "en" ? "/" + p : "/" + code + "/" + p;
  };
  const curName = (LANGS.find(l => l[0] === LANG) || LANGS[0])[1];
  const langSw = `<details class="lang-sw"><summary aria-label="Language">🌐 ${curName}</summary><div class="lang-menu">` +
    LANGS.map(([c, n]) => `<a href="${target(c)}" hreflang="${c}" lang="${c}"${c === LANG ? ' aria-current="page"' : ""}>${n}</a>`).join("") +
    `</div></details>`;
  const nav = `
  <nav class="topnav">
    <div class="topnav-in">
      <a class="brand" href="${P("index.html")}" style="text-decoration:none;display:flex;align-items:center;gap:8px">
        <svg width="140" height="34" viewBox="0 0 140 34" xmlns="http://www.w3.org/2000/svg" style="display:block;flex-shrink:0">
          <defs><linearGradient id="slg" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" style="stop-color:#F5A623"/><stop offset="100%" style="stop-color:#F07C00"/></linearGradient></defs>
          <circle cx="14" cy="10" r="6" fill="url(#slg)"/>
          <g stroke="#F5A623" stroke-width="1.4" stroke-linecap="round"><line x1="14" y1="1" x2="14" y2="0"/><line x1="14" y1="19" x2="14" y2="20"/><line x1="5" y1="10" x2="4" y2="10"/><line x1="23" y1="10" x2="24" y2="10"/><line x1="8" y1="4" x2="7" y2="3"/><line x1="20" y1="16" x2="21" y2="17"/><line x1="20" y1="4" x2="21" y2="3"/><line x1="8" y1="16" x2="7" y2="17"/></g>
          <rect x="2" y="22" width="24" height="8" rx="1.5" fill="#1D9E75"/>
          <g stroke="rgba(255,255,255,0.3)" stroke-width="0.5"><line x1="10" y1="22" x2="10" y2="30"/><line x1="18" y1="22" x2="18" y2="30"/><line x1="2" y1="26" x2="26" y2="26"/></g>
          <text x="34" y="19" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif" font-size="15" font-weight="800" letter-spacing="-0.3" fill="#191B17">Solar</text><text x="79" y="19" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif" font-size="15" font-weight="800" letter-spacing="-0.3" fill="#1D9E75">Sense</text>
          <text x="34" y="30" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif" font-size="8" fill="#8B8F86" letter-spacing="0.3">INDIA</text>
        </svg>
      </a>
      <div class="navlinks" id="nl">
        <a href="${P("calculator.html")}">${t("calc","Calculator")}</a>
        <a href="${BASE}guides/index.html">${t("guides","Guides")}</a>
        <a href="${P("subsidy.html")}">${t("subsidy","Subsidy")}</a>
        <a href="${BASE}tariffs/index.html">${t("tariffs","State Tariffs")}</a>
        <a class="cta" href="${P("calculator.html")}">${t("cta","Estimate savings →")}</a>
      </div>
      ${langSw}
      <button class="menu-btn" aria-label="Menu" onclick="document.getElementById('nl').classList.toggle('open')">☰</button>
    </div>
  </nav>`;

  const footer = `
  <footer>
    <div class="foot-in">
      <div>
        <div class="foot-brand" style="margin-bottom:6px"><a href="${P("index.html")}" style="text-decoration:none">
          <svg width="120" height="28" viewBox="0 0 140 34" xmlns="http://www.w3.org/2000/svg" style="display:block">
            <defs><linearGradient id="flg" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" style="stop-color:#F5A623"/><stop offset="100%" style="stop-color:#F07C00"/></linearGradient></defs>
            <circle cx="14" cy="10" r="6" fill="url(#flg)"/>
            <g stroke="#F5A623" stroke-width="1.4" stroke-linecap="round"><line x1="14" y1="1" x2="14" y2="0"/><line x1="14" y1="19" x2="14" y2="20"/><line x1="5" y1="10" x2="4" y2="10"/><line x1="23" y1="10" x2="24" y2="10"/><line x1="8" y1="4" x2="7" y2="3"/><line x1="20" y1="16" x2="21" y2="17"/><line x1="20" y1="4" x2="21" y2="3"/><line x1="8" y1="16" x2="7" y2="17"/></g>
            <rect x="2" y="22" width="24" height="8" rx="1.5" fill="#1D9E75"/>
            <text x="34" y="19" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif" font-size="15" font-weight="800" letter-spacing="-0.3" fill="#191B17">Solar</text><text x="79" y="19" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif" font-size="15" font-weight="800" letter-spacing="-0.3" fill="#1D9E75">Sense</text>
            <text x="34" y="30" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif" font-size="8" fill="#8B8F86" letter-spacing="0.3">INDIA</text>
          </svg>
        </a></div>
        <div class="foot-note">${t("note","Free tools to help Indian homeowners and businesses understand rooftop solar — costs, subsidy, savings, and how to earn from surplus space. Figures are indicative; always get quotes from certified installers.")}</div>
      </div>
      <div class="foot-col">
        <h4>${t("tools","Tools")}</h4>
        <a href="${P("calculator.html")}">${t("solarCalc","Solar Calculator")}</a>
        <a href="${P("subsidy.html")}">${t("pmsg","PM Surya Ghar Subsidy")}</a>
        <a href="${BASE}tariffs/index.html">${t("tariffs","State Tariffs")}</a>
      </div>
      <div class="foot-col">
        <h4>${t("learn","Learn")}</h4>
        <a href="${BASE}guides/on-grid.html">On-Grid Solar</a>
        <a href="${BASE}guides/off-grid.html">Off-Grid Solar</a>
        <a href="${BASE}guides/hybrid.html">Hybrid Solar &amp; Battery Size</a>
        <a href="${BASE}guides/surplus-space.html">Earn from Surplus Space</a>
        <a href="${BASE}guides/solar-panel-cost.html">Solar Panel Cost</a>
        <a href="${BASE}guides/solar-payback-roi.html">Solar Payback &amp; ROI</a>
        <a href="${BASE}guides/solar-panel-maintenance.html">Panel Cleaning &amp; Maintenance</a>
        <a href="${BASE}guides/solar-panel-lifespan-warranty.html">Panel Lifespan &amp; Warranty</a>
        <a href="${BASE}guides/pm-surya-ghar-apply.html">How to Apply for PM Surya Ghar</a>
        <a href="${BASE}guides/solar-for-flats-rented-homes.html">Solar for Flats &amp; Rented Homes</a>
        <a href="${BASE}guides/how-many-solar-panels.html">How Many Panels Do I Need?</a>
        <a href="${BASE}guides/solar-panel-direction-tilt.html">Panel Direction &amp; Tilt</a>
        <a href="${BASE}guides/solar-for-ac.html">Solar for AC</a>
        <a href="${BASE}guides/solar-for-units-per-month.html">Solar by Monthly Units</a>
        <a href="${BASE}guides/electricity-bill-for-solar.html">Reading Your Bill for Solar</a>
        <a href="${BASE}guides/solar-for-2bhk-3bhk-home.html">Solar for 2 BHK / 3 BHK</a>
        <a href="${BASE}guides/solar-for-ev-charging.html">Solar for EV Charging</a>
        <a href="${BASE}guides/1kw-2kw-solar-system.html">1 kW &amp; 2 kW Solar</a>
        <a href="${BASE}guides/3kw-vs-5kw-solar.html">3 kW vs 5 kW Solar</a>
        <a href="${BASE}guides/5kw-solar-system.html">5 kW Solar System</a>
        <a href="${BASE}guides/4kw-6kw-8kw-solar-system.html">4 kW, 6 kW, 7 kW &amp; 8 kW Solar</a>
        <a href="${BASE}guides/10kw-solar-system.html">10 kW Solar System</a>
        <a href="${BASE}guides/housing-society-solar.html">Housing Society Solar</a>
        <a href="${BASE}guides/solar-inverter-size.html">Solar Inverter Size</a>
        <a href="${BASE}guides/solar-water-pump.html">Solar Water Pump (PM-KUSUM)</a>
        <a href="${BASE}privacy.html">${t("privacy","Privacy Policy")}</a>
      </div>
    </div>
    <div class="foot-bottom">© ${new Date().getFullYear()} SolarSense India · <a href="${BASE}privacy.html">${t("privacy","Privacy Policy")}</a> · ${t("legal","This site provides general information only and is not financial or engineering advice.")}</div>
  </footer>`;

  document.addEventListener('DOMContentLoaded', function(){
    const n = document.getElementById('site-nav');    if(n) n.outerHTML = nav;
    const f = document.getElementById('site-footer'); if(f) f.outerHTML = footer;
  });
})();
