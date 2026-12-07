const mongoose = require("mongoose");

const storeSettingsSchema = new mongoose.Schema({
  key: { type: String, default: "main", unique: true, immutable: true },
  defaultLanguage: { type: String, enum: ["ar", "en", "fr"], default: "ar", required: true },
}, { timestamps: true, versionKey: false });

module.exports = mongoose.model("StoreSettings", storeSettingsSchema);
