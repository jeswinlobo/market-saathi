import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createServer } from 'node:net';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { demoPhrases } from '../public/demo-phrases.mjs';

const project = fileURLToPath(new URL('../', import.meta.url));

async function reservePort() {
  const socket = createServer();
  socket.listen(0, '127.0.0.1');
  await once(socket, 'listening');
  const { port } = socket.address();
  await new Promise((resolve) => socket.close(resolve));
  return port;
}

function waitForStore(child) {
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error('Store did not start within five seconds.')), 5000);
    child.once('error', (error) => {
      clearTimeout(timeout);
      reject(error);
    });
    child.once('exit', (code) => {
      clearTimeout(timeout);
      reject(new Error(`Store exited with code ${code}.`));
    });
    child.stdout.on('data', (chunk) => {
      if (chunk.toString().includes('Mall Saathi is ready')) {
        clearTimeout(timeout);
        resolve();
      }
    });
  });
}

test('keyless customer and staff flow', { timeout: 20000 }, async (fixture) => {
  const port = await reservePort();
  const child = spawn(process.execPath, ['server.mjs'], {
    cwd: project,
    env: { ...process.env, PORT: String(port), SARVAM_API_KEY: '' },
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  fixture.after(() => child.kill());
  await waitForStore(child);
  const origin = `http://127.0.0.1:${port}`;

  async function request(path, method = 'GET', payload) {
    const response = await fetch(origin + path, {
      method,
      headers: payload ? { 'Content-Type': 'application/json' } : {},
      body: payload ? JSON.stringify(payload) : undefined,
      signal: AbortSignal.timeout(4000),
    });
    const body = await response.text();
    assert.equal(response.ok, true, `${method} ${path} returned ${response.status}: ${body}`);
    return path.startsWith('/api/') ? JSON.parse(body) : body;
  }

  const ask = (targetId, text, language) => request('/api/ask', 'POST', { targetId, text, language });
  const storefront = await request('/');
  assert.match(storefront, /Mall Saathi/);
  assert.match(storefront, /Walk up to an employee or kiosk/);
  assert.match(storefront, /id="scene-interact"/);
  assert.match(storefront, /id="reply-audio"/);
  assert.doesNotMatch(storefront, /\/qr\.html/u);
  const retiredPage = await fetch(`${origin}/qr.html`, { signal: AbortSignal.timeout(4000) });
  assert.equal(retiredPage.status, 404);
  assert.match(await request('/staff.html'), /Staff desk/);
  assert.match(await request('/vendor/three.module.js'), /three.module.min.js/);
  const config = await request('/api/config');
  assert.equal(config.sarvam, false);
  assert.equal(config.languages.length, 11);
  const { products } = await request('/api/catalog');
  assert.equal(new Set(products.map(({ rack }) => rack)).size, 8);
  const codes = products.flatMap(({ compartments }) => compartments);
  assert.equal(codes.length, products.length * 4);
  assert.equal(new Set(codes).size, codes.length);
  assert.deepEqual(products.find(({ id }) => id === 'good-day').compartments, ['A1', 'A2', 'A3', 'A4']);

  const receipt = await request('/api/checkout', 'POST', { items: [{ id: 'good-day', quantity: 12 }] });
  assert.equal(receipt.total, 480);
  assert.equal(receipt.lines[0].unitPrice, 40);
  const soldOut = await fetch(origin + '/api/checkout', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ items: [{ id: 'shampoo', quantity: 1 }] }),
  });
  assert.equal(soldOut.status, 409);

  const english = await ask('staff-a', 'Where are the Good Day biscuits?', 'en-IN');
  assert.equal(english.shelf, 'A1');
  const chocolate = await ask('staff-a', 'Where is the chocolate?', 'en-IN');
  assert.equal(chocolate.shelf, 'A5');
  assert.match(chocolate.text, /shelf A5/u);

  const malayalam = 'ഗുഡ് ഡേ ബിസ്കറ്റ് എവിടെയാണ്?';
  const staff = await ask('staff-a', malayalam, 'ml-IN');
  assert.equal(staff.status, 'language_barrier');
  assert.equal(staff.language, 'en-IN');
  assert.equal(staff.audioSource, 'prerecorded-demo');

  const cashier = await ask('cashier', malayalam, 'ml-IN');
  assert.equal(cashier.status, 'language_barrier');
  assert.equal(cashier.language, 'en-IN');

  const kiosk = await ask('kiosk-a', malayalam, 'ml-IN');
  assert.equal(kiosk.shelf, 'A1');
  assert.equal(kiosk.language, 'ml-IN');
  assert.match(kiosk.text, /[\u0D00-\u0D7F]/u);
  assert.equal(kiosk.audioSource, 'prerecorded-demo');
  assert.match(kiosk.audioUrl, /^\/audio\/.+\.wav$/u);
  const clip = await fetch(origin + kiosk.audioUrl, { signal: AbortSignal.timeout(4000) });
  assert.equal(clip.status, 200);
  assert.match(clip.headers.get('content-type'), /^audio\/wav/u);
  const wav = Buffer.from(await clip.arrayBuffer());
  assert.equal(wav.toString('ascii', 0, 4), 'RIFF');
  assert.equal(wav.toString('ascii', 8, 12), 'WAVE');
  assert.ok(wav.length > 1000);

  for (const { language, question, script } of [
    { language: 'hi-IN', question: 'गुड डे बिस्किट कहाँ मिलेगा?', script: /[\u0900-\u097f]/u },
    { language: 'kn-IN', question: 'ಗುಡ್ ಡೇ ಬಿಸ್ಕತ್ತು ಎಲ್ಲಿದೆ?', script: /[\u0c80-\u0cff]/u },
  ]) {
    const answer = await ask('kiosk-a', question, language);
    assert.equal(answer.shelf, 'A1');
    assert.equal(answer.language, language);
    assert.match(answer.text, script);
    assert.equal((await ask('staff-a', question, language)).status, 'language_barrier');
  }

  const offer = await ask('kiosk-a', 'ഗുഡ് ഡേ ബിസ്കറ്റിന് ഓഫർ ഉണ്ടോ?', 'ml-IN');
  assert.equal(offer.intent, 'offer');
  assert.equal(offer.price, 45);
  assert.equal(offer.offer.price, 40);
  assert.equal(offer.offer.minimumBasket, 500);
  assert.match(offer.text, /500/u);

  const unavailable = await ask('kiosk-b', 'ഷാംപൂ എവിടെയാണ്?', 'ml-IN');
  assert.equal(unavailable.status, 'unavailable');

  for (const { code, label } of config.languages) {
    const sample = demoPhrases[code];
    assert.ok(sample, `${label} demo phrases`);
    const [locationReply, unavailableReply, offerReply] = await Promise.all([
      ask('kiosk-a', sample.location, code),
      ask('kiosk-b', sample.unavailable, code),
      ask('kiosk-a', sample.offer, code),
    ]);
    assert.equal(locationReply.shelf, 'A1', `${label} shelf lookup`);
    assert.equal(unavailableReply.status, 'unavailable', `${label} shampoo lookup`);
    assert.equal(offerReply.intent, 'offer', `${label} offer lookup`);
    for (const reply of [locationReply, unavailableReply, offerReply]) {
      assert.equal(reply.language, code, `${label} response language`);
    }
  }

  await request('/api/inventory', 'PATCH', { productId: 'good-day', available: false });
  const changed = await ask('kiosk-a', malayalam, 'ml-IN');
  assert.equal(changed.status, 'unavailable');
  assert.notEqual(changed.audioUrl, kiosk.audioUrl);

  const { request: ticket } = await request('/api/requests', 'POST', {
    targetId: 'kiosk-a', language: 'ml-IN', product: 'Good Day biscuits', question: 'Help me find an alternative.',
  });
  assert.equal(ticket.status, 'requested');
  await request('/api/requests', 'PATCH', { id: ticket.id, status: 'accepted' });
  await request('/api/requests', 'PATCH', { id: ticket.id, status: 'resolved' });
  const { requests } = await request('/api/requests');
  assert.equal(requests.find(({ id }) => id === ticket.id)?.status, 'resolved');
});
