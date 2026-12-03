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

describe('widgetsCdnUrl with a requested version', () => {
  const url = (specifier: string) => `https://cdn.jsdelivr.net/npm/@imtbl/checkout-widgets@${specifier}/dist/browser/index.js`;

  it('loads an alpha in the SDK major exactly', () => {
    expect(widgetsCdnUrl('2.24.10', {
      major: 2, minor: 25, patch: 0, prerelease: 'alpha', build: 3,
    })).toBe(url('2.25.0-alpha.3'));
  });

  it.each([
    ['a stable version', { major: 2, minor: 24, patch: 1 }],
    ['an alpha in another major', {
      major: 1, minor: 0, patch: 0, prerelease: 'alpha' as const, build: 1,
    }],
    ['an incomplete alpha', { major: 2, minor: 25, prerelease: 'alpha' as const }],
    ['a major alone', { major: 1 }],
  ])('loads the SDK major for %s', (_, requested) => {
    expect(widgetsCdnUrl('2.24.10', requested)).toBe(url('2'));
  });
});
