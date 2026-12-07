const messages = {
  'Route not found': {
    ar: 'المسار المطلوب غير موجود.', en: 'Route not found.', fr: 'Route introuvable.',
    code: 'ROUTE_NOT_FOUND',
  },
  'Internal server error': {
    ar: 'حدث خطأ داخلي في الخادم.', en: 'Internal server error.', fr: 'Erreur interne du serveur.',
    code: 'INTERNAL_SERVER_ERROR',
  },
  'Too many requests. Please try again later.': {
    ar: 'عدد الطلبات كبير جداً. يرجى المحاولة لاحقاً.', en: 'Too many requests. Please try again later.', fr: 'Trop de requêtes. Veuillez réessayer plus tard.',
    code: 'RATE_LIMIT_EXCEEDED',
  },
  'Too many authentication attempts. Please try again later.': {
    ar: 'محاولات تسجيل الدخول كثيرة جداً. يرجى المحاولة لاحقاً.', en: 'Too many authentication attempts. Please try again later.', fr: 'Trop de tentatives d’authentification. Veuillez réessayer plus tard.',
    code: 'AUTH_RATE_LIMIT_EXCEEDED',
  },
  'Authentication required': {
    ar: 'يجب تسجيل الدخول للمتابعة.', en: 'Authentication required.', fr: 'Authentification requise.',
    code: 'AUTHENTICATION_REQUIRED',
  },
  'Admin account not found': {
    ar: 'لم يتم العثور على حساب المسؤول.', en: 'Admin account not found.', fr: 'Compte administrateur introuvable.',
    code: 'ADMIN_NOT_FOUND',
  },
  'Admin account is disabled': {
    ar: 'حساب المسؤول معطّل.', en: 'Admin account is disabled.', fr: 'Le compte administrateur est désactivé.',
    code: 'ADMIN_DISABLED',
  },
  'Session expired': {
    ar: 'انتهت صلاحية الجلسة. يرجى تسجيل الدخول مجدداً.', en: 'Your session has expired. Please sign in again.', fr: 'Votre session a expiré. Veuillez vous reconnecter.',
    code: 'SESSION_EXPIRED',
  },
  'Invalid authentication': {
    ar: 'بيانات المصادقة غير صالحة.', en: 'Invalid authentication.', fr: 'Authentification invalide.',
    code: 'INVALID_AUTHENTICATION',
  },
  'You are subscribed to SBOY updates.': {
    ar: 'تم تسجيل اشتراكك في تحديثات SBOY.', en: 'You are subscribed to SBOY updates.', fr: 'Votre inscription aux actualités de SBOY est confirmée.',
    code: 'NEWSLETTER_SUBSCRIBED',
  },
  'Unable to save your subscription right now.': {
    ar: 'تعذر حفظ اشتراكك حالياً. يرجى المحاولة لاحقاً.', en: 'Unable to save your subscription right now.', fr: 'Impossible d’enregistrer votre inscription pour le moment.',
    code: 'NEWSLETTER_SUBSCRIBE_FAILED',
  },
};

function translateApiMessage(message, language = 'ar') {
  const entry = messages[String(message || '')];
  if (!entry) return { message, code: undefined };
  return { message: entry[language] || entry.en, code: entry.code };
}

module.exports = { translateApiMessage };
