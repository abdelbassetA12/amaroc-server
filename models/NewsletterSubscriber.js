const mongoose = require("mongoose");
const crypto = require("crypto");

const newsletterSubscriberSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
  status: { type: String, enum: ["subscribed", "unsubscribed"], default: "subscribed", index: true },
  topics: { type: [String], default: ["offers", "new-arrivals"] },
  source: { type: String, default: "website", trim: true },
  language: { type: String, enum: ["ar", "en", "fr"], default: "ar", index: true },
  consentAt: { type: Date, default: Date.now },
  unsubscribeToken: { type: String, default: () => crypto.randomBytes(24).toString("hex"), unique: true, index: true },
  lastEmailedAt: { type: Date, default: null },
}, { timestamps: true, versionKey: false });

module.exports = mongoose.model("NewsletterSubscriber", newsletterSubscriberSchema);
