const trackMock = jest.fn();

jest.mock('@imtbl/metrics', () => ({
  track: (...args: unknown[]) => trackMock(...args),
  getDetail: jest.fn(),
  Detail: { RUNTIME_ID: 'runtime_id' },
}));

jest.mock('../utils/jwt', () => ({
  decodeJwtPayload: jest.fn(() => ({})),
}));

// eslint-disable-next-line import/first
import { handleLoginCallback, loginWithPopup, type LoginConfig } from './standalone';

const CONFIG: LoginConfig = {
  clientId: 'client-123',
  redirectUri: 'https://app.example.com/callback',
  authenticationDomain: 'https://auth.example.com',
};

const PKCE = {
  state: 'state-xyz',
  verifier: 'verifier-abc',
  redirectUri: 'https://app.example.com/callback',
};

const TOKENS = { access_token: 'access-tok', refresh_token: 'refresh-tok' };

function mockResponse(status: number, body: unknown): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
    text: async () => JSON.stringify(body),
  } as unknown as Response;
}

describe('exchangeCodeForTokens retry (via handleLoginCallback)', () => {
  let fetchMock: jest.Mock;

  beforeEach(() => {
    jest.useFakeTimers();
    window.sessionStorage.setItem('imtbl_pkce_data', JSON.stringify(PKCE));
    window.history.replaceState(null, '', '/?code=auth-code&state=state-xyz');
    fetchMock = jest.fn();
    global.fetch = fetchMock as unknown as typeof fetch;
  });

  afterEach(() => {
    jest.runOnlyPendingTimers();
    jest.useRealTimers();
    window.sessionStorage.clear();
  });

  it('retries a 5xx and resolves on the next success', async () => {
    fetchMock
      .mockResolvedValueOnce(mockResponse(503, { error: 'unavailable' }))
      .mockResolvedValueOnce(mockResponse(200, TOKENS));

    const promise = handleLoginCallback(CONFIG);
    await jest.advanceTimersByTimeAsync(2000);
    const result = await promise;

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(result?.accessToken).toBe('access-tok');
  });

  it('emits telemetry for the retry and the recovery', async () => {
    fetchMock
      .mockResolvedValueOnce(mockResponse(503, { error: 'unavailable' }))
      .mockResolvedValueOnce(mockResponse(200, TOKENS));

    const promise = handleLoginCallback(CONFIG);
    await jest.advanceTimersByTimeAsync(2000);
    await promise;

    expect(trackMock).toHaveBeenCalledWith(
      'passport',
      'standaloneTokenExchangeFailed',
    );
    expect(trackMock).toHaveBeenCalledWith(
      'passport',
      'standaloneTokenExchangeRecovered',
    );
  });

  it('aborts a stalled response body and retries', async () => {
    // Headers arrive but the body never completes — the abort must still be armed, or the
    // read hangs forever (fetch resolves on headers, not on the full body).
    fetchMock.mockImplementationOnce((_url: string, init: RequestInit) => Promise.resolve({
      ok: true,
      status: 200,
      json: () => new Promise((_resolve, reject) => {
        init.signal?.addEventListener('abort', () => {
          reject(Object.assign(new Error('The operation was aborted'), { name: 'AbortError' }));
        });
      }),
      text: async () => '',
    } as unknown as Response));
    fetchMock.mockResolvedValueOnce(mockResponse(200, TOKENS));

    const promise = handleLoginCallback(CONFIG);
    await jest.advanceTimersByTimeAsync(10000); // body-read timeout fires
    await jest.advanceTimersByTimeAsync(2000); // backoff before the retry
    const result = await promise;

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(result?.accessToken).toBe('access-tok');
  });

  it('retries a network error and resolves on the next success', async () => {
    fetchMock
      .mockRejectedValueOnce(new Error('network down'))
      .mockResolvedValueOnce(mockResponse(200, TOKENS));

    const promise = handleLoginCallback(CONFIG);
    await jest.advanceTimersByTimeAsync(2000);
    const result = await promise;

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(result?.accessToken).toBe('access-tok');
  });

  it('aborts a hung attempt at the timeout and retries', async () => {
    // First attempt never responds; the per-attempt AbortController should fire at
    // TOKEN_EXCHANGE_TIMEOUT_MS and reject it, which is treated as transient.
    fetchMock.mockImplementationOnce(
      (_url: string, init: RequestInit) => new Promise<Response>((_resolve, reject) => {
        init.signal?.addEventListener('abort', () => {
          reject(Object.assign(new Error('The operation was aborted'), { name: 'AbortError' }));
        });
      }),
    );
    fetchMock.mockResolvedValueOnce(mockResponse(200, TOKENS));

    const promise = handleLoginCallback(CONFIG);
    await jest.advanceTimersByTimeAsync(10000); // fire the attempt timeout -> abort
    await jest.advanceTimersByTimeAsync(2000); // backoff before the retry
    const result = await promise;

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(result?.accessToken).toBe('access-tok');
  });

  it('does not retry a 4xx', async () => {
    fetchMock.mockResolvedValueOnce(mockResponse(400, { error: 'invalid_grant' }));

    await expect(handleLoginCallback(CONFIG)).rejects.toThrow('invalid_grant');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('gives up after exhausting retries', async () => {
    fetchMock.mockResolvedValue(mockResponse(500, { error: 'boom' }));

    const promise = handleLoginCallback(CONFIG);
    promise.catch(() => {}); // avoid an unhandled rejection while advancing timers
    await jest.advanceTimersByTimeAsync(6000); // both backoffs, generous for jitter

    await expect(promise).rejects.toThrow('boom');
    expect(fetchMock).toHaveBeenCalledTimes(3); // initial + 2 retries
  });
});

interface PopupStub {
  open: jest.SpyInstance<Window | null, Parameters<typeof window.open>>;
  close: jest.Mock;
  location: { href: string };
}

function stubPopup(): PopupStub {
  let closed = false;
  const close = jest.fn(() => {
    closed = true;
  });
  const location = { href: '' };
  const popup = new Proxy(window, {
    get: (target, key) => {
      if (key === 'closed') return closed;
      if (key === 'close') return close;
      if (key === 'location') return location;
      return Reflect.get(target, key);
    },
  });
  const open = jest.spyOn(window, 'open').mockImplementation((url) => {
    location.href = String(url);
    return popup;
  });
  return { open, close, location };
}

async function redirectPopupWithCode(popup: PopupStub): Promise<void> {
  const state = new URL(popup.location.href).searchParams.get('state');
  popup.location.href = `${CONFIG.redirectUri}?code=auth-code&state=${String(state)}`;
  await jest.advanceTimersByTimeAsync(100);
}

describe('loginWithPopup', () => {
  const digest = jest.fn<Promise<ArrayBuffer>, [string, BufferSource]>();
  let fetchMock: jest.Mock<ReturnType<typeof fetch>, Parameters<typeof fetch>>;

  beforeAll(() => {
    Object.defineProperty(window.crypto, 'subtle', { value: { digest }, configurable: true });
  });

  beforeEach(() => {
    jest.useFakeTimers();
    digest.mockResolvedValue(new ArrayBuffer(32));
    fetchMock = jest.fn<ReturnType<typeof fetch>, Parameters<typeof fetch>>()
      .mockResolvedValue(mockResponse(200, TOKENS));
    global.fetch = fetchMock;
  });

  afterEach(() => {
    jest.clearAllTimers();
    jest.useRealTimers();
  });

  it('rejects when the browser blocks the popup', async () => {
    jest.spyOn(window, 'open').mockReturnValue(null);

    await expect(loginWithPopup(CONFIG)).rejects.toThrow('Popup was blocked. Please allow popups for this site.');
  });

  it('keeps polling while the popup is on the authorization page', async () => {
    const popup = stubPopup();
    const settled = jest.fn();
    const login = loginWithPopup(CONFIG).finally(settled);

    await jest.advanceTimersByTimeAsync(1000);

    expect(settled).not.toHaveBeenCalled();
    expect(popup.close).not.toHaveBeenCalled();
    await redirectPopupWithCode(popup);
    await expect(login).resolves.toMatchObject({ accessToken: 'access-tok' });
  });

  it('exchanges the code for tokens once the popup reaches the redirect URI', async () => {
    const popup = stubPopup();
    const login = loginWithPopup(CONFIG);
    await jest.advanceTimersByTimeAsync(0);

    await redirectPopupWithCode(popup);

    await expect(login).resolves.toMatchObject({ accessToken: 'access-tok', refreshToken: 'refresh-tok' });
    expect(popup.close).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith(
      'https://auth.example.com/oauth/token',
      expect.objectContaining({ method: 'POST' }),
    );
  });

  it('opens the popup in the same tick as the call, before the PKCE hash is awaited', async () => {
    const popup = stubPopup();
    const login = loginWithPopup(CONFIG);
    const openCallsInSameTick = [...popup.open.mock.calls];

    await jest.advanceTimersByTimeAsync(0);
    await redirectPopupWithCode(popup);
    await expect(login).resolves.toMatchObject({ accessToken: 'access-tok' });

    expect(openCallsInSameTick).toEqual([
      ['about:blank', 'immutable_login', expect.stringContaining('width=500')],
    ]);
  });

  it('navigates the blank popup to the authorization URL once it is built', async () => {
    const popup = stubPopup();
    const login = loginWithPopup(CONFIG);
    const hrefInSameTick = popup.location.href;

    await jest.advanceTimersByTimeAsync(0);
    const authorizeUrl = new URL(popup.location.href);
    await redirectPopupWithCode(popup);
    await expect(login).resolves.toMatchObject({ accessToken: 'access-tok' });

    expect(hrefInSameTick).toBe('about:blank');
    expect(`${authorizeUrl.origin}${authorizeUrl.pathname}`).toBe('https://auth.example.com/authorize');
    expect(authorizeUrl.searchParams.get('client_id')).toBe('client-123');
    expect(authorizeUrl.searchParams.get('redirect_uri')).toBe('https://app.example.com/callback');
    expect(authorizeUrl.searchParams.get('code_challenge_method')).toBe('S256');
  });

  it('closes the blank popup and rejects with the error when the authorization URL cannot be built', async () => {
    const popup = stubPopup();
    digest.mockRejectedValueOnce(new Error('digest unavailable'));

    await expect(loginWithPopup(CONFIG)).rejects.toThrow('digest unavailable');

    expect(popup.close).toHaveBeenCalledTimes(1);
    expect(jest.getTimerCount()).toBe(0);
  });
});
