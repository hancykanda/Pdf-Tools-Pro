/**
 * Client-safe CV framework entry point.
 *
 * Server-only modules are deliberately NOT re-exported here, so client bundles
 * never pull in filesystem, geoip or auth code. Import them directly:
 *   - `@/lib/cv/content`  (loadCvJson, hasCvContent, listTemplateSlugs, ...)
 *   - `@/lib/cv/detect`   (detectCvContext)
 *   - `@/lib/cv/premium`  (cvIsPremium)
 */
export * from './countries';
export * from './locales';
export * from './urls';
export * from './schema';
