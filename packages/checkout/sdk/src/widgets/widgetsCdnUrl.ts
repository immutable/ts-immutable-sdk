/**
 * Where `checkout.widgets()` loads the widgets bundle from.
 *
 * The widgets are released on their own (from immutable/play) and load by the
 * SDK's major version, so a widgets fix reaches integrations without a new SDK
 * release. Every widgets release must keep working with any checkout instance
 * of the same major. jsDelivr serves the newest stable version in that major.
 */
export const widgetsCdnUrl = (sdkVersion: string): string => {
  const major = sdkVersion.split('.')[0];
  // Build via join so rolldown cannot fold a template literal into import()
  // (it does that even with minify off, which breaks webpack/Vite consumers).
  return ['https://cdn.jsdelivr.net/npm/@imtbl/checkout-widgets@', major, '/dist/browser/index.js'].join('');
};
