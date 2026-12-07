const { normalizeLanguage, localizeProduct } = require("./localization");

const EMAIL_COPY = {
  ar: {
    useCode: "استخدم الرمز",
    atCheckout: "عند إتمام الطلب.",
    selectedForYou: "اخترنا لك",
    shop: "تسوق من SBOY",
    subscribedBecause: "توصلت بهذه الرسالة لأنك اشتركت في تحديثات SBOY.",
    unsubscribe: "إلغاء الاشتراك",
  },
  en: {
    useCode: "Use code",
    atCheckout: "at checkout.",
    selectedForYou: "Selected for you",
    shop: "Shop SBOY",
    subscribedBecause: "You received this email because you subscribed to SBOY updates.",
    unsubscribe: "Unsubscribe",
  },
  fr: {
    useCode: "Utilisez le code",
    atCheckout: "lors de votre commande.",
    selectedForYou: "Sélectionné pour vous",
    shop: "Acheter chez SBOY",
    subscribedBecause: "Vous recevez cet e-mail car vous êtes abonné aux actualités SBOY.",
    unsubscribe: "Se désabonner",
  },
};

function getCampaignContent(campaign, requestedLanguage) {
  const language = normalizeLanguage(requestedLanguage);
  const translated = campaign?.translations?.[language] || {};
  const fallback = campaign || {};
  return {
    language,
    title: translated.title || fallback.title || "SBOY",
    subject: translated.subject || fallback.subject || "SBOY",
    preheader: translated.preheader ?? fallback.preheader ?? "",
    message: translated.message || fallback.message || "",
    offerLabel: translated.offerLabel ?? fallback.offerLabel ?? "",
    discountCode: fallback.discountCode || "",
  };
}

function getEmailCopy(language) {
  return EMAIL_COPY[normalizeLanguage(language)];
}

function localizeCampaignProducts(products, language) {
  return (products || []).map((product) => ({
    ...product,
    localized: localizeProduct(product, language),
  }));
}

module.exports = { getCampaignContent, getEmailCopy, localizeCampaignProducts };
