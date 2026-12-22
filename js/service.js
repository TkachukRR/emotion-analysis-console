// Calls to the AI proxy (api/). Failures become a ServiceError with a code the
// page can explain.

const LOCAL = ['localhost', '127.0.0.1'].includes(location.hostname);
const API_URL = LOCAL
  ? 'http://localhost:8787'
  : 'https://emotion-analysis-api.roman-tk-dev.workers.dev';

const STATUS_TIMEOUT = 6000;
const ANALYSIS_TIMEOUT = 40000;

export class ServiceError extends Error {
  constructor(code) {
    super(`AI service: ${code}`);
    this.code = code;
  }
}

async function call(path, timeout, options) {
  let response;
  let body;
  try {
    response = await fetch(`${API_URL}${path}`, {
      ...options,
      signal: AbortSignal.timeout(timeout),
    });
    body = await response.json();
  } catch {
    throw new ServiceError('unreachable');
  }
  if (!response.ok) throw new ServiceError(body.error);
  return body;
}

export const checkService = () => call('/status', STATUS_TIMEOUT);

/** @param turn { image, audio, text, history } */
export const analyse = (turn) =>
  call('/analyse', ANALYSIS_TIMEOUT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(turn),
  });
