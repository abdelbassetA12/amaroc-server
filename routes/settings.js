const express = require("express");
const Joi = require("joi");
const protect = require("../middleware/auth");
const StoreSettings = require("../models/StoreSettings");

const router = express.Router();
const languageSchema = Joi.object({ defaultLanguage: Joi.string().valid("ar", "en", "fr").required() });

// Public storefront setting. No customer data or administrative fields are exposed.
router.get("/store-language", async (req, res) => {
  try {
    const settings = await StoreSettings.findOne({ key: "main" }).select("defaultLanguage").lean();
    return res.json({ success: true, defaultLanguage: settings?.defaultLanguage || "ar" });
  } catch (error) {
    console.error("STORE LANGUAGE READ ERROR:", error);
    return res.status(500).json({ success: false, code: "STORE_SETTINGS_READ_FAILED", defaultLanguage: "ar" });
  }
});

// Only an authenticated administrator may change the default for first-time visitors.
router.patch("/admin/default-language", protect, async (req, res) => {
  const { error, value } = languageSchema.validate(req.body, { abortEarly: true, stripUnknown: true });
  if (error) return res.status(400).json({ success: false, code: "INVALID_DEFAULT_LANGUAGE" });
  try {
    const settings = await StoreSettings.findOneAndUpdate(
      { key: "main" },
      { $set: { defaultLanguage: value.defaultLanguage }, $setOnInsert: { key: "main" } },
      { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
    ).select("defaultLanguage");
    return res.json({ success: true, defaultLanguage: settings.defaultLanguage });
  } catch (error) {
    console.error("STORE LANGUAGE UPDATE ERROR:", error);
    return res.status(500).json({ success: false, code: "STORE_SETTINGS_UPDATE_FAILED" });
  }
});

module.exports = router;
