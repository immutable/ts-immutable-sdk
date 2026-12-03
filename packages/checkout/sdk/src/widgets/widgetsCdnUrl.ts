import type { SemanticVersion } from './definitions/types';

// An alpha in the SDK's major loads exactly, so a widgets prerelease can be tried in a
// real app. Anything else loads the newest stable release in the major, so `version`
// can't opt an integration out of updates (old docs said it pinned the SDK version).
const alphaSpecifier = (major: string, v?: SemanticVersion): string | undefined => {
  if (v?.prerelease !== 'alpha' || String(v.major) !== major) return undefined;
  if (![v.minor, v.patch, v.build].every((n) => Number.isInteger(n) && (n as number) >= 0)) return undefined;
  return `${v.major}.${v.minor}.${v.patch}-alpha.${v.build}`;
};

/**
 * Where `checkout.widgets()` loads the widgets bundle from.
 *
 * The widgets are released on their own (from immutable/play) and load by the
 * SDK's major version, so a widgets fix reaches integrations without a new SDK
 * release. Every widgets release must keep working with any checkout instance
 * of the same major. jsDelivr serves the newest stable version in that major.
 */
export const widgetsCdnUrl = (sdkVersion: string, requested?: SemanticVersion): string => {
  const major = sdkVersion.split('.')[0];
  const specifier = alphaSpecifier(major, requested) ?? major;
  // Build via join so rolldown cannot fold a template literal into import()
  // (it does that even with minify off, which breaks webpack/Vite consumers).
  return ['https://cdn.jsdelivr.net/npm/@imtbl/checkout-widgets@', specifier, '/dist/browser/index.js'].join('');
};
