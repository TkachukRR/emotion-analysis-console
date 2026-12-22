import { analyse, NoSpeech } from './analysis.js';
import { costOf } from './budget.js';
import { BadRequest, MAX_BODY, parseTurn } from './request.js';

const json = (status, body, headers) => Response.json(body, { status, headers });
const failure = (status, error, headers) => json(status, { error }, headers);

const quota = (env) => env.DAILY_QUOTA.get(env.DAILY_QUOTA.idFromName('site'));

async function status(env, cors) {
  return (await quota(env).hasRoom())
    ? json(200, { ok: true }, cors)
    : failure(503, 'daily-limit', cors);
}

async function analyseTurn(request, env, cors) {
  const visitor = request.headers.get('CF-Connecting-IP') ?? 'unknown';
  const { success } = await env.VISITOR_LIMIT.limit({ key: visitor });
  if (!success) return failure(429, 'too-many-requests', { ...cors, 'Retry-After': '60' });

  if (Number(request.headers.get('Content-Length')) > MAX_BODY)
    return failure(413, 'too-large', cors);
  const body = await request.text();
  if (body.length > MAX_BODY) return failure(413, 'too-large', cors);

  let turn;
  try {
    turn = parseTurn(body);
  } catch (error) {
    if (error instanceof BadRequest) return failure(400, 'bad-request', cors);
    throw error;
  }

  if (!(await quota(env).take(costOf(turn)))) return failure(503, 'daily-limit', cors);

  try {
    return json(200, await analyse(env.AI, turn), cors);
  } catch (error) {
    if (error instanceof NoSpeech) return failure(422, 'no-speech', cors);
    // Only the model's message: never the visitor's words, picture or voice.
    console.error('Analysis failed:', error.message);
    return failure(503, 'model-unavailable', cors);
  }
}

export async function handle(request, env) {
  const origin = request.headers.get('Origin');
  if (origin !== env.ALLOWED_ORIGIN) return failure(403, 'forbidden-origin');

  const cors = {
    'Access-Control-Allow-Origin': origin,
    Vary: 'Origin',
    'Cache-Control': 'no-store',
  };
  const { pathname } = new URL(request.url);
  const route = `${request.method} ${pathname}`;

  if (request.method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: {
        ...cors,
        'Access-Control-Allow-Methods': 'GET, POST',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Max-Age': '86400',
      },
    });
  }
  if (route === 'GET /status') return status(env, cors);
  if (route === 'POST /analyse') return analyseTurn(request, env, cors);
  return failure(404, 'not-found', cors);
}
