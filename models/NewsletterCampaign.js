const mongoose = require("mongoose");

const campaignTranslationSchema = new mongoose.Schema({
  title: { type: String, default: "", trim: true, maxlength: 120 },
  subject: { type: String, default: "", trim: true, maxlength: 180 },
  preheader: { type: String, default: "", trim: true, maxlength: 200 },
  message: { type: String, default: "", trim: true, maxlength: 5000 },
  offerLabel: { type: String, default: "", trim: true, maxlength: 100 },
}, { _id: false });

const newsletterCampaignSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 120 },
  subject: { type: String, required: true, trim: true, maxlength: 180 },
  preheader: { type: String, default: "", trim: true, maxlength: 200 },
  message: { type: String, required: true, trim: true, maxlength: 5000 },
  offerLabel: { type: String, default: "", trim: true, maxlength: 100 },
  discountCode: { type: String, default: "", trim: true, maxlength: 80 },
  translations: {
    ar: { type: campaignTranslationSchema, default: () => ({}) },
    en: { type: campaignTranslationSchema, default: () => ({}) },
    fr: { type: campaignTranslationSchema, default: () => ({}) },
  },
  audience: { type: String, enum: ["all", "offers", "new-arrivals", "style-guides"], default: "all" },
  productIds: { type: [String], default: [] },
  sentEmails: { type: [String], default: [] },
  status: { type: String, enum: ["draft", "sending", "sent", "partial", "failed"], default: "draft", index: true },
  stats: {
    attempted: { type: Number, default: 0 },
    sent: { type: Number, default: 0 },
    failed: { type: Number, default: 0 },
  },
  sentAt: { type: Date, default: null },
  createdBy: { type: String, default: null },
}, { timestamps: true, versionKey: false });

module.exports = mongoose.model("NewsletterCampaign", newsletterCampaignSchema);
