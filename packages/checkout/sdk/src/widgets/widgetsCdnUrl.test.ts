import { widgetsCdnUrl } from './widgetsCdnUrl';

describe('widgetsCdnUrl', () => {
  it.each([
    ['2.24.10', 'https://cdn.jsdelivr.net/npm/@imtbl/checkout-widgets@2/dist/browser/index.js'],
    ['2.25.0-alpha.1', 'https://cdn.jsdelivr.net/npm/@imtbl/checkout-widgets@2/dist/browser/index.js'],
    ['3.0.0', 'https://cdn.jsdelivr.net/npm/@imtbl/checkout-widgets@3/dist/browser/index.js'],
  ])('loads the widgets by major version for SDK %s', (sdkVersion, url) => {
    expect(widgetsCdnUrl(sdkVersion)).toBe(url);
  });
});
