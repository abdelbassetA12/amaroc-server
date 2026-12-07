const express = require("express");
const crypto = require("crypto");
const rateLimit = require("express-rate-limit");
const Joi = require("joi");
const mongoose = require("mongoose");
const protect = require("../middleware/auth");
const NewsletterSubscriber = require("../models/NewsletterSubscriber");
const NewsletterCampaign = require("../models/NewsletterCampaign");
const Product = require("../models/Product");
const { getCampaignContent, getEmailCopy, localizeCampaignProducts } = require("../utils/newsletterLocalization");
const { normalizeLanguage } = require("../utils/localization");

const router = express.Router();
const subscribeLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 8, standardHeaders: true, legacyHeaders: false });

const subscribeSchema = Joi.object({
  email: Joi.string().trim().email().max(254).required(),
  topics: Joi.array().items(Joi.string().valid("offers", "new-arrivals", "style-guides")).max(3).default(["offers", "new-arrivals"]),
  source: Joi.string().trim().max(80).default("website"),
  language: Joi.string().valid("ar", "en", "fr").default("ar"),
});

const campaignTranslationSchema = Joi.object({
  title: Joi.string().trim().allow("").max(120).default(""),
  subject: Joi.string().trim().allow("").max(180).default(""),
  preheader: Joi.string().trim().allow("").max(200).default(""),
  message: Joi.string().trim().allow("").max(5000).default(""),
  offerLabel: Joi.string().trim().allow("").max(100).default(""),
});

const campaignSchema = Joi.object({
  title: Joi.string().trim().min(2).max(120).required(),
  subject: Joi.string().trim().min(2).max(180).required(),
  preheader: Joi.string().trim().allow("").max(200).default(""),
  message: Joi.string().trim().min(2).max(5000).required(),
  offerLabel: Joi.string().trim().allow("").max(100).default(""),
  discountCode: Joi.string().trim().allow("").max(80).default(""),
  translations: Joi.object({
    ar: campaignTranslationSchema.default({}),
    en: campaignTranslationSchema.default({}),
    fr: campaignTranslationSchema.default({}),
  }).default({}),
  audience: Joi.string().valid("all", "offers", "new-arrivals", "style-guides").default("all"),
  productIds: Joi.array().items(Joi.string().trim().min(1)).max(8).default([]),
});

const escapeHtml = (value = "") => String(value).replace(/[&<>"']/g, (char) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
}[char]));

const getProductImage = (product) =>
  product?.thumbnail ||
  product?.images?.find((image) => image?.isPrimary)?.url ||
  product?.images?.[0]?.url ||
  "";

const getPrice = (product) => {
  const regular = Number(product?.pricing?.regularPrice || 0);
  const sale = Number(product?.pricing?.salePrice);
  return Number.isFinite(sale) && sale > 0 && sale < regular ? sale : regular;
};

const productCardHtml = (product, storeUrl, language) => {
  const localized = product?.localized || require("../utils/localization").localizeProduct(product, language);
  const rawImage = getProductImage(product);
  const image = rawImage && rawImage.startsWith("/") ? `${storeUrl}${rawImage}` : rawImage;
  const url = `${storeUrl}/products/${encodeURIComponent(product.slug)}`;
  const currency = product?.pricing?.currency || "MAD";
  const price = getPrice(product);
  const regular = Number(product?.pricing?.regularPrice || 0);
  return `<td style="width:50%;padding:8px;vertical-align:top">
    <a href="${escapeHtml(url)}" style="text-decoration:none;color:#171923">
      ${image ? `<img src="${escapeHtml(image)}" alt="${escapeHtml(localized.name || product.name)}" style="display:block;width:100%;height:220px;object-fit:cover;border-radius:12px;background:#f3f4f6">` : ""}
      <div style="font-weight:700;padding:10px 2px 4px">${escapeHtml(localized.name || product.name)}</div>
      <div style="font-size:14px;color:#5b21d6;font-weight:700">${price.toFixed(2)} ${escapeHtml(currency)} ${regular > price ? `<span style="color:#999;text-decoration:line-through;font-weight:400">${regular.toFixed(2)} ${escapeHtml(currency)}</span>` : ""}</div>
    </a>
  </td>`;
};

const renderCampaignEmail = ({ content, products, storeUrl, unsubscribeUrl, language }) => {
  const copy = getEmailCopy(language);
  const cards = [];
  for (let i = 0; i < products.length; i += 2) {
    cards.push(`<tr>${productCardHtml(products[i], storeUrl, language)}${products[i + 1] ? productCardHtml(products[i + 1], storeUrl, language) : "<td></td>"}</tr>`);
  }
  const message = escapeHtml(content.message).replace(/\r?\n/g, "<br>");
  return `<!doctype html><html lang="${language}" dir="${language === "ar" ? "rtl" : "ltr"}"><body style="margin:0;background:#f4f3f8;font-family:Arial,sans-serif;color:#171923">
    <div style="max-width:640px;margin:24px auto;background:#fff;border-radius:18px;overflow:hidden">
      <div style="padding:26px 30px;background:#21163e;color:#fff"><div style="font-size:25px;font-weight:800;letter-spacing:2px">SBOY</div><div style="opacity:.8;font-size:12px">WEAR BETTER</div></div>
      <div style="padding:30px">
        ${content.preheader ? `<p style="color:#777;font-size:13px;margin-top:0">${escapeHtml(content.preheader)}</p>` : ""}
        ${content.offerLabel ? `<div style="display:inline-block;padding:7px 12px;background:#efe8ff;color:#5b21d6;border-radius:20px;font-size:12px;font-weight:700">${escapeHtml(content.offerLabel)}</div>` : ""}
        <h1 style="font-size:27px;line-height:1.2;margin:18px 0 12px">${escapeHtml(content.title)}</h1>
        <p style="font-size:15px;line-height:1.8;color:#555">${message}</p>
        ${content.discountCode ? `<div style="padding:15px;background:#f7f4ff;border:1px dashed #8b5cf6;border-radius:12px;margin:20px 0">${escapeHtml(copy.useCode)} <strong style="color:#5b21d6">${escapeHtml(content.discountCode)}</strong> ${escapeHtml(copy.atCheckout)}</div>` : ""}
        ${products.length ? `<h2 style="font-size:18px;margin:28px 0 10px">${escapeHtml(copy.selectedForYou)}</h2><table role="presentation" style="width:100%;border-collapse:collapse"><tbody>${cards.join("")}</tbody></table>` : ""}
        <div style="text-align:center;margin:28px 0"><a href="${escapeHtml(storeUrl)}" style="display:inline-block;background:#5b21d6;color:#fff;text-decoration:none;padding:14px 25px;border-radius:28px;font-weight:700">${escapeHtml(copy.shop)}</a></div>
      </div>
      <div style="padding:20px 30px;background:#f8f7fb;color:#888;font-size:11px;line-height:1.7">${escapeHtml(copy.subscribedBecause)}<br><a href="${escapeHtml(unsubscribeUrl)}" style="color:#5b21d6">${escapeHtml(copy.unsubscribe)}</a></div>
    </div></body></html>`;
};

// Public subscription endpoint. Re-subscribing an old address reactivates it.
router.post("/subscribe", subscribeLimiter, async (req, res) => {
  const { error, value } = subscribeSchema.validate(req.body, { abortEarly: true });
  if (error) return res.status(400).json({ success: false, message: error.details[0].message });

  try {
    const email = value.email.toLowerCase();
    const subscriber = await NewsletterSubscriber.findOneAndUpdate(
      { email },
      {
        $set: { status: "subscribed", topics: value.topics, source: value.source, language: value.language, consentAt: new Date(), unsubscribeToken: crypto.randomBytes(24).toString("hex") },
        $setOnInsert: { email },
      },
      { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
    );

    return res.status(200).json({
      success: true,
      message: "You are subscribed to SBOY updates.",
      subscriber: { email: subscriber.email, status: subscriber.status },
    });
  } catch (error) {
    console.error("NEWSLETTER SUBSCRIBE ERROR:", error);
    return res.status(500).json({ success: false, message: "Unable to save your subscription right now." });
  }
});

// One-click unsubscribe link included in every campaign email.
router.get("/unsubscribe/:token", async (req, res) => {
  try {
    const subscriber = await NewsletterSubscriber.findOneAndUpdate(
      { unsubscribeToken: req.params.token },
      { $set: { status: "unsubscribed" } },
      { new: true }
    );
    if (!subscriber) return res.status(404).send("This unsubscribe link is invalid or has expired.");
    const language = normalizeLanguage(req.query.lang);
    const copy = {
      ar: { title: "تم إلغاء اشتراكك", body: "لن تصلك بعد الآن رسائل النشرة البريدية من SBOY." },
      en: { title: "You are unsubscribed", body: "You will no longer receive SBOY newsletter emails." },
      fr: { title: "Votre désabonnement est confirmé", body: "Vous ne recevrez plus les e-mails de la newsletter SBOY." },
    }[language];
    return res.status(200).send(`<!doctype html><html lang="${language}" dir="${language === "ar" ? "rtl" : "ltr"}"><meta name="viewport" content="width=device-width"><body style="font-family:Arial;text-align:center;padding:60px 20px;color:#222"><h1>${copy.title}</h1><p>${copy.body}</p></body></html>`);
  } catch (error) {
    console.error("NEWSLETTER UNSUBSCRIBE ERROR:", error);
    return res.status(500).send("Unable to process your request.");
  }
});


// RFC 8058 one-click unsubscribe POST endpoint.
router.post("/unsubscribe/:token", async (req, res) => {
  try {
    const subscriber = await NewsletterSubscriber.findOneAndUpdate(
      { unsubscribeToken: req.params.token },
      { $set: { status: "unsubscribed" } },
      { new: true }
    );
    if (!subscriber) return res.status(404).json({ success: false, message: "Invalid unsubscribe link." });
    return res.status(200).json({ success: true, message: "You are unsubscribed." });
  } catch (error) {
    console.error("NEWSLETTER ONE-CLICK UNSUBSCRIBE ERROR:", error);
    return res.status(500).json({ success: false, message: "Unable to process your request." });
  }
});

// All management endpoints below require an authenticated admin.
router.get("/admin/overview", protect, async (req, res) => {
  try {
    const [total, active, recentSubscribers, campaigns] = await Promise.all([
      NewsletterSubscriber.countDocuments(),
      NewsletterSubscriber.countDocuments({ status: "subscribed" }),
      NewsletterSubscriber.find().sort({ createdAt: -1 }).limit(100).select("email status topics createdAt lastEmailedAt").lean(),
      NewsletterCampaign.find().sort({ createdAt: -1 }).limit(30).lean(),
    ]);
    return res.json({ success: true, stats: { total, active, unsubscribed: total - active }, subscribers: recentSubscribers, campaigns });
  } catch (error) {
    console.error("NEWSLETTER OVERVIEW ERROR:", error);
    return res.status(500).json({ success: false, message: "Unable to load newsletter data." });
  }
});

router.post("/admin/campaigns", protect, async (req, res) => {
  const { error, value } = campaignSchema.validate(req.body, { abortEarly: true });
  if (error) return res.status(400).json({ success: false, message: error.details[0].message });

  try {
    if (value.productIds.length) {
      const validProducts = await Product.countDocuments({
        _id: { $in: value.productIds },
        isDeleted: false,
        "status.active": true,
        "status.published": true,
        "status.archived": { $ne: true },
      });
      if (validProducts !== new Set(value.productIds).size) {
        return res.status(400).json({ success: false, message: "One or more selected products are not published and active." });
      }
    }

    const campaign = await NewsletterCampaign.create({
      ...value,
      createdBy: String(req.admin._id),
    });
    return res.status(201).json({ success: true, campaign, message: "Campaign saved as draft." });
  } catch (error) {
    console.error("NEWSLETTER CAMPAIGN CREATE ERROR:", error);
    return res.status(500).json({ success: false, message: "Unable to save campaign." });
  }
});

router.post("/admin/campaigns/:id/send", protect, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ success: false, message: "Invalid campaign ID." });
  }

  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.NEWSLETTER_FROM;
  const storeUrl = (process.env.FRONTEND_URL || process.env.CLIENT_URL || "").replace(/\/+$/, "");
  const apiUrl = (process.env.API_PUBLIC_URL || "").replace(/\/+$/, "");

  if (!apiKey || !from || !storeUrl || !apiUrl) {
    return res.status(503).json({
      success: false,
      message: "Email delivery is not configured. Set RESEND_API_KEY, NEWSLETTER_FROM, FRONTEND_URL and API_PUBLIC_URL on the server.",
    });
  }

  let campaign;
  try {
    campaign = await NewsletterCampaign.findById(req.params.id);
    if (!campaign) return res.status(404).json({ success: false, message: "Campaign not found." });
    if (campaign.status === "sending") return res.status(409).json({ success: false, message: "This campaign is already sending." });
    if (campaign.status === "sent") return res.status(409).json({ success: false, message: "This campaign has already been sent." });

    const subscriberQuery = { status: "subscribed", email: { $nin: campaign.sentEmails || [] } };
    if (campaign.audience && campaign.audience !== "all") subscriberQuery.topics = campaign.audience;
    const subscribers = await NewsletterSubscriber.find(subscriberQuery).lean();
    if (!subscribers.length) return res.status(400).json({ success: false, message: "There are no active subscribers yet." });

    const products = campaign.productIds.length
      ? await Product.find({
          _id: { $in: campaign.productIds },
          isDeleted: false,
          "status.active": true,
          "status.published": true,
          "status.archived": { $ne: true },
        }).lean()
      : [];

    campaign.status = "sending";
    campaign.stats = { attempted: (campaign.sentEmails || []).length + subscribers.length, sent: (campaign.sentEmails || []).length, failed: 0 };
    await campaign.save();

    let sent = Number(campaign.stats.sent || 0);
    let failed = 0;
    const newlySentEmails = [];
    const localizedProductsByLanguage = {};
    for (const subscriber of subscribers) {
      const language = normalizeLanguage(subscriber.language);
      const unsubscribeUrl = `${apiUrl}/api/newsletter/unsubscribe/${subscriber.unsubscribeToken}?lang=${language}`;
      const content = getCampaignContent(campaign, language);
      if (!localizedProductsByLanguage[language]) {
        localizedProductsByLanguage[language] = localizeCampaignProducts(products, language);
      }
      const localizedProducts = localizedProductsByLanguage[language];
      const html = renderCampaignEmail({ content, products: localizedProducts, storeUrl, unsubscribeUrl, language });
      try {
        const response = await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
          body: JSON.stringify({
            from,
            to: [subscriber.email],
            subject: content.subject,
            html,
            headers: { "List-Unsubscribe": `<${unsubscribeUrl}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" },
          }),
        });
        if (!response.ok) {
          const detail = await response.text();
          throw new Error(`Resend ${response.status}: ${detail.slice(0, 300)}`);
        }
        sent += 1;
        newlySentEmails.push(subscriber.email);
        await NewsletterSubscriber.updateOne({ _id: subscriber._id }, { $set: { lastEmailedAt: new Date() } });
      } catch (sendError) {
        failed += 1;
        console.error(`NEWSLETTER DELIVERY FAILED for ${subscriber.email}:`, sendError.message);
      }
    }

    campaign.sentEmails = [...new Set([...(campaign.sentEmails || []), ...newlySentEmails])];
    campaign.stats = { attempted: campaign.sentEmails.length + failed, sent, failed };
    campaign.status = failed === 0 ? "sent" : sent > 0 ? "partial" : "failed";
    campaign.sentAt = sent > 0 ? new Date() : null;
    await campaign.save();

    return res.json({
      success: sent > 0,
      message: `Campaign delivery finished: ${sent} sent, ${failed} failed.`,
      stats: campaign.stats,
      status: campaign.status,
    });
  } catch (error) {
    console.error("NEWSLETTER SEND ERROR:", error);
    if (campaign) {
      campaign.status = "failed";
      await campaign.save().catch(() => {});
    }
    return res.status(500).json({ success: false, message: "Campaign delivery failed. Check the server logs." });
  }
});

module.exports = router;
