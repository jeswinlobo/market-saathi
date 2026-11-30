import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { isIP } from 'node:net';
import { extname, isAbsolute, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { detectLanguage, findTarget, languages, products, respond, supportedLanguage, targets } from './store-data.mjs';

const root = fileURLToPath(new URL('./', import.meta.url));
const publicRoot = resolve(root, 'public');
const vendorRoot = resolve(root, 'node_modules', 'three', 'build');
const sarvamKey = process.env.SARVAM_API_KEY?.trim();
const sarvamBase = 'https://api.sarvam.ai';
const publicDemo = process.env.MALL_SAATHI_PUBLIC_DEMO === '1';
const publicSpeechLimit = 120;
const voiceWindow = 60_000;
const voiceLimit = 8;
const cacheLimit = 32;
const voiceClients = new Map();
const cachedAudio = new Map();
const pendingAudio = new Map();
let speechCalls = 0;
const requests = [];

function replyKey(language, text) {
  return `${language}\n${text}`;
}

async function readDemoClips() {
  const audioFolder = resolve(publicRoot, 'audio');
  try {
    const manifest = JSON.parse(await readFile(resolve(audioFolder, 'replies.json'), 'utf8'));
    const clips = await Promise.all(manifest.clips.map(async ({ file, language, text }) => {
      if (typeof file !== 'string' || !/^[a-z0-9-]+\.wav$/.test(file) || !supportedLanguage(language) || !text) return null;
      const stats = await stat(resolve(audioFolder, file)).catch(() => null);
      if (!stats?.isFile() || stats.size <= 44) return null;
      return [replyKey(language, text), `/audio/${file}`];
    }));
    return new Map(clips.filter(Boolean));
  } catch {
    return new Map();
  }
}

const demoClips = await readDemoClips();

const contentTypes = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.wav': 'audio/wav',
  '.mp3': 'audio/mpeg',
  '.glb': 'model/gltf-binary',
};

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function sendJson(response, status, data) {
  response.writeHead(status, {
    'content-type': contentTypes['.json'],
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
  });
  response.end(JSON.stringify(data));
}

async function readBody(request, limit) {
  const chunks = [];
  let size = 0;
  for await (const chunk of request) {
    size += chunk.length;
    if (size > limit) throw new HttpError(413, 'The request is too large.');
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

async function readJson(request) {
  const buffer = await readBody(request, 8192);
  try {
    const data = JSON.parse(buffer.toString('utf8'));
    if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('Expected an object');
    return data;
  } catch {
    throw new HttpError(400, 'Send a valid JSON question.');
  }
}

function requireTarget(targetId) {
  const target = findTarget(targetId);
  if (!target) throw new HttpError(400, 'Choose a staff member or kiosk before asking.');
  return target;
}

function createRequest(data) {
  const target = requireTarget(data.targetId);
  const language = supportedLanguage(data.language);
  const product = typeof data.product === 'string' ? data.product.trim() : '';
  const question = typeof data.question === 'string' ? data.question.trim() : '';
  if (!language || !question || question.length > 320 || product.length > 100) {
    throw new HttpError(400, 'A help request needs a language and a short question.');
  }
  if (requests.length >= 100) {
    const resolved = requests.findIndex((request) => request.status === 'resolved');
    if (resolved < 0) throw new HttpError(409, 'The demo queue is full. Resolve a request before adding another.');
    requests.splice(resolved, 1);
  }
  const createdAt = new Date().toISOString();
  const request = { id: randomUUID(), targetId: target.id, language, product, question, status: 'requested', createdAt };
  requests.push(request);
  return request;
}

function updateRequest(data) {
  const request = requests.find(({ id }) => id === data.id);
  if (!request) throw new HttpError(404, 'Help request not found.');
  if (!['accepted', 'resolved'].includes(data.status)) {
    throw new HttpError(400, 'Choose accepted or resolved.');
  }
  if (request.status === data.status) return request;
  const nextStatus = { requested: 'accepted', accepted: 'resolved' }[request.status];
  if (nextStatus !== data.status) throw new HttpError(409, 'Accept this request before resolving it.');
  request.status = data.status;
  request.updatedAt = new Date().toISOString();
  return request;
}

function checkSpeechBudget() {
  if (publicDemo && speechCalls >= publicSpeechLimit) {
    throw new HttpError(429, 'Live speech has reached the limit for this demo. You can still type a question or try a guided sample.');
  }
}

function checkVoiceRate(request) {
  const remote = request.socket.remoteAddress ?? '';
  const peerIsLoopback = ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(remote);
  const forwarded = request.headers['cf-connecting-ip'];
  // Trust the edge's client address only when the incoming connection is from the local tunnel.
  const client = peerIsLoopback && typeof forwarded === 'string' && isIP(forwarded) ? forwarded : remote;
  const now = Date.now();
  const previous = voiceClients.get(client);
  if (previous && previous.end > now) {
    if (previous.count >= voiceLimit) throw new HttpError(429, 'Give the microphone a moment. Try again in a minute, type a question, or use a sample.');
    previous.count++;
    return;
  }
  if (voiceClients.size >= 2_000) {
    for (const [key, record] of voiceClients) if (record.end <= now) voiceClients.delete(key);
    if (voiceClients.size >= 2_000) throw new HttpError(429, 'The live microphone is busy. Please type a question or use a sample.');
  }
  voiceClients.set(client, { count: 1, end: now + voiceWindow });
}

async function requestSarvam(path, body, timeout, contentType) {
  checkSpeechBudget();
  if (publicDemo) speechCalls++;
  const headers = { 'api-subscription-key': sarvamKey };
  if (contentType) headers['content-type'] = contentType;
  const result = await fetch(`${sarvamBase}${path}`, {
    method: 'POST', headers, body, signal: AbortSignal.timeout(timeout),
  });
  if (!result.ok) throw new Error(`Speech provider returned ${result.status}`);
  return result.json();
}

const extensionsByMime = {
  'audio/webm': 'webm', 'video/webm': 'webm', 'audio/ogg': 'ogg', 'audio/wav': 'wav',
  'audio/x-wav': 'wav', 'audio/mp4': 'm4a', 'video/mp4': 'mp4', 'audio/mpeg': 'mp3',
  'audio/aac': 'aac', 'audio/opus': 'opus', 'audio/flac': 'flac',
};

async function transcribe(request) {
  if (!sarvamKey) {
    throw new HttpError(503, 'Sarvam API key not set. Use browser speech if available, enter a question, or choose a sample.');
  }
  const mimetype = request.headers['content-type']?.split(';')[0].trim().toLowerCase();
  const extension = extensionsByMime[mimetype];
  if (!extension) throw new HttpError(415, 'The recording format is not supported.');
  const limit = (publicDemo ? 1 : 8) * 1024 * 1024;
  if (Number(request.headers['content-length']) > limit) throw new HttpError(413, 'That recording is too large. Try a shorter question.');
  if (publicDemo) {
    checkSpeechBudget();
    checkVoiceRate(request);
  }
  const recording = await readBody(request, limit);
  if (!recording.length) throw new HttpError(400, 'Record a short question before submitting.');

  const form = new FormData();
  form.append('file', new Blob([recording], { type: mimetype }), `question.${extension}`);
  form.append('model', 'saaras:v4');
  // Translate the query for catalog matching while preserving the detected source language.
  form.append('mode', 'translate');
  form.append('language_code', 'unknown');
  form.append('keyterms', JSON.stringify(products.map(({ name }) => name)));
  let result;
  try {
    result = await requestSarvam('/speech-to-text', form, 15_000);
  } catch (error) {
    if (error instanceof HttpError) throw error;
    throw new HttpError(502, 'Speech recognition did not respond. Try the mic again or enter the product name.');
  }
  const transcript = typeof result.transcript === 'string' ? result.transcript.trim() : '';
  if (!transcript) throw new HttpError(422, 'No speech was detected. Try saying a product name.');
  return { transcript, detected: typeof result.language_code === 'string' ? result.language_code : null };
}

async function synthesize(answer) {
  const body = JSON.stringify({
    text: answer.text,
    language_code: answer.language,
    speaker: 'shubh',
    model: 'bulbul:v3',
    output_audio_codec: 'wav',
    enable_preprocessing: true,
  });
  const result = await requestSarvam('/text-to-speech', body, 9_000, 'application/json');
  const audio = result.audios?.[0];
  return typeof audio === 'string' && audio.length ? audio : null;
}

async function synthesizePublicReply(answer, key) {
  if (cachedAudio.has(key)) return cachedAudio.get(key);
  if (pendingAudio.has(key)) return pendingAudio.get(key);

  const pending = synthesize(answer);
  pendingAudio.set(key, pending);
  try {
    const audio = await pending;
    if (audio && audio.length <= 750_000) {
      if (cachedAudio.size >= cacheLimit) cachedAudio.delete(cachedAudio.keys().next().value);
      cachedAudio.set(key, audio);
    }
    return audio;
  } finally {
    pendingAudio.delete(key);
  }
}

async function withAudio(answer) {
  const key = replyKey(answer.language, answer.text);
  if (sarvamKey) {
    try {
      const audio = publicDemo ? await synthesizePublicReply(answer, key) : await synthesize(answer);
      if (audio) return { ...answer, audio };
    } catch {
      // Exact prerecorded answers remain available if the speech provider is offline.
    }
  }
  const audioUrl = demoClips.get(key);
  return audioUrl ? { ...answer, audioUrl, audioSource: 'prerecorded-demo' } : answer;
}

function within(directory, file) {
  const path = relative(directory, file);
  return path !== '' && path !== '..' && !path.startsWith('../') && !path.startsWith('..\\') && !isAbsolute(path);
}

async function serveStatic(request, response, pathname) {
  if (request.method !== 'GET' && request.method !== 'HEAD') return false;
  let path;
  try {
    path = decodeURIComponent(pathname);
  } catch {
    throw new HttpError(400, 'Invalid path.');
  }
  if (path === '/' || path === '/kiosk' || /^\/kiosk\/(?:kiosk-)?[a-d]\/?$/i.test(path)) path = '/index.html';
  const filename = resolve(publicRoot, `.${path}`);
  if (!within(publicRoot, filename)) return false;
  const type = contentTypes[extname(filename)];
  if (!type) return false;

  let file;
  try {
    file = await readFile(filename);
  } catch (error) {
    if (!['ENOENT', 'ENOTDIR', 'EISDIR'].includes(error.code)) throw error;
    // The app works with the npm distribution or the same genuine Three.js files vendored under public/vendor.
    if (!/^\/vendor\/[a-zA-Z0-9_.-]+\.js$/.test(path)) return false;
    try {
      file = await readFile(resolve(vendorRoot, path.split('/').at(-1)));
    } catch (vendorError) {
      if (vendorError.code === 'ENOENT') return false;
      throw vendorError;
    }
  }
  response.writeHead(200, {
    'content-type': type, 'content-length': file.length,
    'cache-control': path.startsWith('/vendor/') ? 'public, max-age=3600' : 'no-cache',
    'x-content-type-options': 'nosniff',
  });
  response.end(request.method === 'HEAD' ? undefined : file);
  return true;
}

async function handle(request, response) {
  const url = new URL(request.url, 'http://localhost');
  const path = url.pathname;
  if (request.method === 'GET' && path === '/api/config') {
    return sendJson(response, 200, { sarvam: Boolean(sarvamKey), languages, targets });
  }
  if (request.method === 'GET' && path === '/api/catalog') {
    return sendJson(response, 200, { products });
  }
  if (request.method === 'POST' && path === '/api/checkout') {
    const { items } = await readJson(request);
    if (!Array.isArray(items) || !items.length || items.length > products.length) throw new HttpError(400, 'Choose items for your basket.');
    const seen = new Set();
    const lines = items.map((entry) => {
      const product = products.find(({ id }) => id === entry?.id);
      if (!product || seen.has(product.id) || !Number.isInteger(entry.quantity) || entry.quantity < 1 || entry.quantity > 99) {
        throw new HttpError(400, 'Invalid basket quantity or product.');
      }
      if (!product.available) throw new HttpError(409, `${product.name} is sold out. Remove it to continue.`);
      seen.add(product.id);
      return { product, quantity: entry.quantity };
    });
    const subtotal = lines.reduce((sum, { product, quantity }) => sum + product.price * quantity, 0);
    const receipt = lines.map(({ product, quantity }) => {
      const unitPrice = product.offer && subtotal >= product.offer.minimumBasket ? product.offer.price : product.price;
      return { name: product.name, quantity, unitPrice, amount: unitPrice * quantity };
    });
    return sendJson(response, 200, { lines: receipt, total: receipt.reduce((sum, line) => sum + line.amount, 0) });
  }
  if (request.method === 'PATCH' && path === '/api/inventory') {
    const { productId, available } = await readJson(request);
    if (typeof available !== 'boolean') throw new HttpError(400, 'Choose an in-stock or out-of-stock status.');
    const product = products.find(({ id }) => id === productId);
    if (!product) throw new HttpError(404, 'Product not found.');
    product.available = available;
    return sendJson(response, 200, { product });
  }
  if (request.method === 'GET' && path === '/api/requests') {
    return sendJson(response, 200, { requests: [...requests].reverse() });
  }
  if (request.method === 'POST' && path === '/api/requests') {
    return sendJson(response, 201, { request: createRequest(await readJson(request)) });
  }
  if (request.method === 'PATCH' && path === '/api/requests') {
    return sendJson(response, 200, { request: updateRequest(await readJson(request)) });
  }
  if (request.method === 'POST' && path === '/api/ask') {
    const question = await readJson(request);
    const target = requireTarget(question.targetId);
    const text = typeof question.text === 'string' ? question.text.trim() : '';
    if (!text || text.length > 320) throw new HttpError(400, 'Enter a product question with up to 320 characters.');
    const language = detectLanguage(text, question.language);
    return sendJson(response, 200, await withAudio(respond({ text, target, language, productId: question.productId })));
  }
  if (request.method === 'POST' && path === '/api/voice') {
    const target = requireTarget(url.searchParams.get('targetId'));
    const { transcript, detected } = await transcribe(request);
    const language = detected && detected !== 'unknown'
      ? supportedLanguage(detected) ?? detected
      : supportedLanguage(url.searchParams.get('language')) ?? 'en-IN';
    const answer = respond({ text: transcript, target, language, productId: url.searchParams.get('productId') });
    return sendJson(response, 200, await withAudio({ ...answer, transcript, transcriptTranslated: true }));
  }
  if (await serveStatic(request, response, path)) return;
  sendJson(response, 404, { error: 'Page not found.' });
}

const port = Number(process.env.PORT ?? 3000);
const host = process.env.MALL_SAATHI_HOST || '0.0.0.0';
createServer((request, response) => {
  handle(request, response).catch((error) => {
    if (error instanceof HttpError) {
      sendJson(response, error.status, { error: error.message });
    } else {
      console.error('Mall Saathi request failed:', error.message);
      sendJson(response, 500, { error: 'The store could not complete that request. Please try again.' });
    }
  });
}).listen(port, host, () => {
  console.log(`Mall Saathi is ready at http://localhost:${port}. Speech: ${sarvamKey ? 'Sarvam' : 'browser and samples'}.`);
});
