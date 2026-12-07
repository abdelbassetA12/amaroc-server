const { translateApiMessage } = require("../utils/apiMessages");
const { normalizeLanguage } = require("../utils/localization");
module.exports = function languageMiddleware(req, res, next) {
  req.language = normalizeLanguage(req.query?.lang || req.get("Accept-Language"));
  res.set("Content-Language", req.language);
  const originalJson = res.json.bind(res);
  res.json = (payload) => {
    if (payload && typeof payload === "object" && !Array.isArray(payload) && typeof payload.message === "string") {
      const localized = translateApiMessage(payload.message, req.language);
      if (localized.code) payload = { ...payload, message: localized.message, code: payload.code || localized.code };
    }
    return originalJson(payload);
  };
  next();
};
