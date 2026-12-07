const test = require('node:test');
const assert = require('node:assert/strict');
const { normalizeLanguage, localizeProduct } = require('../utils/localization');

test('normalizes supported languages and safely defaults unsupported values to Arabic', () => {
  assert.equal(normalizeLanguage('fr-FR'), 'fr');
  assert.equal(normalizeLanguage('EN-us'), 'en');
  assert.equal(normalizeLanguage('de'), 'ar');
});

test('localizes product fields without changing business values', () => {
  const product = {
    _id: 'product-001', sku: 'SKU-001', name: 'الاسم الأصلي', description: 'الوصف الأصلي',
    pricing: { regularPrice: 250, currency: 'MAD' }, inventory: { quantity: 7 },
    category: { name: 'حقائب', translations: { name: { en: 'Bags', fr: 'Sacs' } } },
    translations: {
      name: { ar: 'حقيبة', en: 'Bag', fr: 'Sac' },
      description: { ar: 'وصف عربي', en: 'English description', fr: 'Description française' },
      categoryName: { en: 'Bags' },
    },
  };
  const localized = localizeProduct(product, 'fr');
  assert.equal(localized.name, 'Sac');
  assert.equal(localized.description, 'Description française');
  assert.equal(localized.categoryName, 'Sacs');
  assert.equal(product._id, 'product-001');
  assert.equal(product.sku, 'SKU-001');
  assert.equal(product.pricing.regularPrice, 250);
  assert.equal(product.inventory.quantity, 7);
});

test('falls back to existing legacy values when a translation is absent', () => {
  const localized = localizeProduct({ name: 'Legacy name', description: 'Legacy description' }, 'en');
  assert.equal(localized.name, 'Legacy name');
  assert.equal(localized.description, 'Legacy description');
});

const { translateApiMessage } = require('../utils/apiMessages');

test('translates known API messages while preserving stable error codes', () => {
  const translated = translateApiMessage('Authentication required', 'fr');
  assert.equal(translated.message, 'Authentification requise.');
  assert.equal(translated.code, 'AUTHENTICATION_REQUIRED');
  assert.equal(translateApiMessage('A dynamic validation detail', 'ar').message, 'A dynamic validation detail');
});


const { getCampaignContent, getEmailCopy, localizeCampaignProducts } = require('../utils/newsletterLocalization');

test('selects campaign subject and body using each subscriber language with legacy fallback', () => {
  const campaign = {
    title: 'Base headline', subject: 'Base subject', message: 'Base message', discountCode: 'SBOY10',
    translations: { fr: { title: 'Titre français', subject: 'Sujet français', message: 'Message français' } },
  };
  const french = getCampaignContent(campaign, 'fr');
  assert.equal(french.title, 'Titre français');
  assert.equal(french.subject, 'Sujet français');
  assert.equal(french.message, 'Message français');
  assert.equal(french.discountCode, 'SBOY10');
  const english = getCampaignContent(campaign, 'en');
  assert.equal(english.subject, 'Base subject');
  assert.equal(english.message, 'Base message');
  assert.equal(getCampaignContent(campaign, 'de').language, 'ar');
});

test('localizes newsletter product names without mutating product business fields', () => {
  const product = { name: 'اسم المنتج', slug: 'item', sku: 'SKU-1', pricing: { regularPrice: 99 }, translations: { name: { en: 'Product name' } } };
  const localized = localizeCampaignProducts([product], 'en')[0];
  assert.equal(localized.localized.name, 'Product name');
  assert.equal(localized.name, 'اسم المنتج');
  assert.equal(localized.sku, 'SKU-1');
  assert.equal(localized.pricing.regularPrice, 99);
});

test('newsletter email chrome has localized copy for supported languages', () => {
  assert.equal(getEmailCopy('ar').unsubscribe, 'إلغاء الاشتراك');
  assert.equal(getEmailCopy('fr').shop, 'Acheter chez SBOY');
});

test('uses category and subcategory taxonomy translations with legacy name fallback', () => {
  const product = {
    category: { id: 'cat-1', name: 'الأحذية', translations: { name: { en: 'Shoes', fr: 'Chaussures' } } },
    subcategory: { id: 'sub-1', name: 'رياضية', translations: { name: { en: 'Sports', fr: 'Sport' } } },
  };
  assert.equal(localizeProduct(product, 'en').categoryName, 'Shoes');
  assert.equal(localizeProduct(product, 'fr').categoryName, 'Chaussures');
  assert.equal(localizeProduct(product, 'en').subcategoryName, 'Sports');
  assert.equal(localizeProduct(product, 'fr').subcategoryName, 'Sport');
  assert.equal(localizeProduct(product, 'ar').categoryName, 'الأحذية');
});
