const LANGUAGES = ["ar", "en", "fr"];
const normalizeLanguage = (value) => {
  const language = String(value || "").toLowerCase().split(/[-,;]/)[0];
  return LANGUAGES.includes(language) ? language : "ar";
};
const localizedValue = (translations, field, language, legacyValue = "") => {
  const translated = translations?.[field]?.[language];
  if (Array.isArray(translated)) return translated.length ? translated : legacyValue;
  return translated !== undefined && translated !== null && translated !== "" ? translated : legacyValue;
};
function localizeProduct(product, language = "ar") {
  const lang = normalizeLanguage(language);
  const translations = product?.translations || {};
  return {
    language: lang,
    name: localizedValue(translations, "name", lang, product?.name),
    description: localizedValue(translations, "description", lang, product?.description),
    shortDescription: localizedValue(translations, "shortDescription", lang, product?.shortDescription),
    brand: localizedValue(translations, "brand", lang, product?.brand),
    categoryName: localizedValue(
      translations,
      "categoryName",
      lang,
      localizedValue(product?.category?.translations, "name", lang, product?.category?.name)
    ),
    subcategoryName: localizedValue(
      translations,
      "subcategoryName",
      lang,
      localizedValue(product?.subcategory?.translations, "name", lang, product?.subcategory?.name)
    ),
    tags: localizedValue(translations, "tags", lang, product?.tags || []),
    features: localizedValue(translations, "features", lang, product?.features || []),
    material: localizedValue(translations, "material", lang, product?.details?.material || ""),
    careInstructions: localizedValue(translations, "careInstructions", lang, product?.careInstructions || []),
    seo: {
      title: localizedValue(translations?.seo, "title", lang, product?.seo?.title || ""),
      description: localizedValue(translations?.seo, "description", lang, product?.seo?.description || ""),
      keywords: localizedValue(translations?.seo, "keywords", lang, product?.seo?.keywords || []),
    },
  };
}
module.exports = { LANGUAGES, normalizeLanguage, localizeProduct };
