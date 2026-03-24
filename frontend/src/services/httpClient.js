const DEFAULT_TIMEOUT_MS = 10000;

export class HttpError extends Error {
  constructor(message, status, details) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
    this.details = details;
  }
}

function resolveBaseUrl(baseUrl) {
  return baseUrl ? baseUrl.replace(/\/$/, '') : '';
}

function resolveEndpoint(endpoint) {
  return endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
}

export function createHttpClient({ baseUrl, timeoutMs = DEFAULT_TIMEOUT_MS }) {
  const normalizedBase = resolveBaseUrl(baseUrl);

  async function request(method, endpoint, data) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(`${normalizedBase}${resolveEndpoint(endpoint)}`, {
        method,
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
        },
        body: data ? JSON.stringify(data) : undefined,
        signal: controller.signal,
      });

      const rawText = await response.text();
      let payload = null;
      if (rawText) {
        try {
          payload = JSON.parse(rawText);
        } catch {
          payload = { raw: rawText };
        }
      }

      if (!response.ok) {
        const apiMessage = payload && typeof payload === 'object'
          ? payload.error || payload.message
          : null;
        throw new HttpError(
          apiMessage || `Erreur API (${response.status})`,
          response.status,
          payload
        );
      }

      return payload;
    } catch (error) {
      if (error.name === 'AbortError') {
        throw new HttpError('Délai dépassé. Vérifiez votre connexion.', 408, null);
      }

      if (error instanceof HttpError) {
        throw error;
      }

      throw new HttpError('Erreur réseau. Veuillez réessayer.', 0, null);
    } finally {
      clearTimeout(timeoutId);
    }
  }

  return {
    get: (endpoint) => request('GET', endpoint),
    post: (endpoint, data) => request('POST', endpoint, data),
    put: (endpoint, data) => request('PUT', endpoint, data),
    patch: (endpoint, data) => request('PATCH', endpoint, data),
    delete: (endpoint) => request('DELETE', endpoint),
  };
}
