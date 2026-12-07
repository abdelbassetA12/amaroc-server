# SBOY backend multilingual implementation — stage 5

## Existing multilingual foundation
- Product translations are additive; legacy names/descriptions remain the fallback.
- Supported languages are Arabic (`ar`), English (`en`) and French (`fr`).
- Store default language is available through public `GET /api/settings/store-language` and protected `PATCH /api/settings/admin/default-language`.
- Newsletter subscribers retain their preferred language; campaign delivery selects translated subject/body/headline/preheader/offer label per subscriber and falls back to the campaign's base fields.
- Newsletter product cards and email chrome are localized when translations exist.
- Orders store an additive language snapshot; existing IDs, SKUs, prices, inventory and order totals are not recalculated by localization.
- API language middleware localizes a bounded set of known generic messages while preserving stable error codes and unknown/dynamic text.

## Stage 5 shipping changes
- `ShippingMethod` already had additive localized `name` and `description` fields. The shipping API now returns those translations to the storefront.
- Shipping create/update Joi validation now accepts optional `translations.name` and `translations.description` objects with `ar`, `en`, and `fr` values.
- Requests from older clients that omit `translations` remain valid; legacy `name` and `description` continue to be used as fallbacks.
- No shipping price, delivery window, currency, free-shipping eligibility, method code, method ID or order calculation was changed.

## Verification performed
- `node --test tests/*.test.js`: 7 tests passed.
- `node --check routes/shipping.js` and `node --check server.js`: passed.
- MongoDB integration, full API integration and end-to-end tests were not run.

## Remaining backend work
- Full category/subcategory translation management APIs and data migration tools.
- Localized order confirmation, shipment, cancellation, refund and other transactional notification templates.
- Broader route-level API message localization and integration tests.
- Production database migration/backup plan and deployment verification.

# Stage 6 additions
- Added `GET /api/products/categories` to return unique categories and subcategories derived from existing non-deleted products, including linked product counts.
- Added authenticated `PATCH /api/products/admin/categories/:categoryId/translations` and `PATCH /api/products/admin/subcategories/:subcategoryId/translations` endpoints.
- Translation updates are applied to all product documents sharing the stable embedded category/subcategory IDs. Both the nested taxonomy translation and the product-level `categoryName` / `subcategoryName` translation snapshots are updated so existing localized product consumers continue to work.
- No category IDs, slugs, product IDs, SKU, prices, inventory, or order data are modified. The endpoints manage translations only; category creation/deletion is intentionally not introduced because the current schema has no standalone taxonomy collection.
