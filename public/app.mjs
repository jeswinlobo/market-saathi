import { demoPhrases } from './demo-phrases.mjs';

const byId = (id) => document.getElementById(id);
const language = byId('language');
const mic = byId('mic');
const sceneInteract = byId('scene-interact');
const replyAudio = byId('reply-audio');
const notice = byId('notice');
const viewToggle = byId('view-toggle');
const directory = byId('directory');
const directoryToggle = byId('directory-toggle');
const assistant = byId('assistant');
const assistantToggle = byId('assistant-toggle');
const compartmentCard = byId('compartment-card');
const compartmentTabs = byId('compartment-tabs');
const inspectNear = byId('inspect-near');
const mapDot = byId('shopper-map-dot');
const guide = byId('guided-demo');
const guideToggle = byId('guide-toggle');
const guideAction = byId('guide-action');
const guideAlternative = byId('guide-alternative');
const guideSkip = byId('guide-skip');
const input = byId('ask-input');
const staffHelp = byId('staff-help');
const requestStaff = byId('request-staff');
const helpStatus = byId('help-status');
const replyPlaybackHint = 'Use Hear reply or the audio player to listen. You can also read the answer below.';

const departments = {
  A: 'Snacks & Bakery',
  B: 'Kitchen & Daily Essentials',
  C: 'Dry Fruits & Nuts',
  D: 'Personal Care & Hygiene',
};
const targets = new Map([['cashier', { id: 'cashier', type: 'cashier', name: 'Cashier' }]]);
for (const [zone, label] of Object.entries(departments)) {
  const suffix = zone.toLowerCase();
  targets.set(`kiosk-${suffix}`, { id: `kiosk-${suffix}`, type: 'kiosk', name: `${label} kiosk`, zone });
  targets.set(`staff-${suffix}`, { id: `staff-${suffix}`, type: 'staff', name: `${label} employee`, zone });
}

const demoSteps = [
  { title: 'Ask an employee', action: 'Ask the employee', sample: 'location', target: 'staff-a' },
  { title: 'Ask the kiosk', action: 'Ask the kiosk', sample: 'location', target: 'kiosk-a' },
  { title: 'Check stock or an offer', action: 'Check shampoo stock', sample: 'unavailable', alternative: 'Check biscuit offer', alternateSample: 'offer' },
  { title: 'Request an employee’s help', action: 'Send help request' },
];
const state = {
  config: { sarvam: false },
  scene: null,
  sceneReady: false,
  micMode: 'idle',
  products: [],
  target: null,
  activeVoice: null,
  activeExchange: null,
  lastAnswer: null,
  failedReplyAudio: null,
  busy: false,
  overview: false,
  inspected: null,
  nearbyShelf: null,
  guide: { index: 0, done: new Set(), running: false, result: '', failed: false, trigger: null, requestId: null, lastSample: null },
  request: null,
  requestTimer: null,
};

const helpMessages = {
  'en-IN': ['Your request was sent to store staff.', 'A store employee accepted your request and is coming to help.', 'Staff marked your request resolved.'],
  'ml-IN': ['നിങ്ങളുടെ അഭ്യർത്ഥന സ്റ്റോർ ജീവനക്കാർക്ക് അയച്ചു.', 'ഒരു സ്റ്റോർ ജീവനക്കാരൻ നിങ്ങളുടെ അഭ്യർത്ഥന സ്വീകരിച്ചു. സഹായിക്കാൻ വരുന്നു.', 'നിങ്ങളുടെ അഭ്യർത്ഥന പൂർത്തിയായി.'],
  'kn-IN': ['ನಿಮ್ಮ ವಿನಂತಿಯನ್ನು ಅಂಗಡಿಯ ಸಿಬ್ಬಂದಿಗೆ ಕಳುಹಿಸಲಾಗಿದೆ.', 'ಸಿಬ್ಬಂದಿ ನಿಮ್ಮ ವಿನಂತಿಯನ್ನು ಸ್ವೀಕರಿಸಿದ್ದಾರೆ. ಅವರು ಸಹಾಯಕ್ಕೆ ಬರುತ್ತಿದ್ದಾರೆ.', 'ನಿಮ್ಮ ವಿನಂತಿಯನ್ನು ಪೂರ್ಣಗೊಳಿಸಲಾಗಿದೆ.'],
  'hi-IN': ['आपका अनुरोध स्टोर के कर्मचारी को भेज दिया गया है।', 'एक कर्मचारी ने आपका अनुरोध स्वीकार कर लिया है। वे आपकी मदद के लिए आ रहे हैं।', 'कर्मचारी ने आपका अनुरोध पूरा कर दिया है।'],
  'ta-IN': ['உங்கள் கோரிக்கை கடை ஊழியருக்கு அனுப்பப்பட்டது.', 'ஒரு ஊழியர் உங்கள் கோரிக்கையை ஏற்றுக்கொண்டார். அவர் உதவிக்கு வருகிறார்.', 'உங்கள் கோரிக்கை நிறைவு செய்யப்பட்டது.'],
  'te-IN': ['మీ అభ్యర్థన స్టోర్ సిబ్బందికి పంపబడింది.', 'ఒక ఉద్యోగి మీ అభ్యర్థనను స్వీకరించారు. సహాయం చేయడానికి వస్తున్నారు.', 'మీ అభ్యర్థన పూర్తయింది.'],
  'bn-IN': ['আপনার অনুরোধ দোকানের কর্মীদের পাঠানো হয়েছে।', 'একজন কর্মী আপনার অনুরোধ গ্রহণ করেছেন। তিনি সাহায্য করতে আসছেন।', 'কর্মী আপনার অনুরোধের সমাধান করেছেন।'],
  'mr-IN': ['तुमची विनंती दुकानातील कर्मचाऱ्यांना पाठवली आहे.', 'एका कर्मचाऱ्याने तुमची विनंती स्वीकारली आहे. ते मदतीसाठी येत आहेत.', 'कर्मचाऱ्याने तुमची विनंती पूर्ण केली आहे.'],
  'gu-IN': ['તમારી વિનંતી સ્ટોરના કર્મચારીઓને મોકલવામાં આવી છે.', 'એક કર્મચારીએ તમારી વિનંતી સ્વીકારી છે. તેઓ મદદ માટે આવી રહ્યા છે.', 'કર્મચારીએ તમારી વિનંતી પૂર્ણ કરી છે.'],
  'pa-IN': ['ਤੁਹਾਡੀ ਬੇਨਤੀ ਸਟੋਰ ਦੇ ਕਰਮਚਾਰੀਆਂ ਨੂੰ ਭੇਜ ਦਿੱਤੀ ਗਈ ਹੈ।', 'ਇੱਕ ਕਰਮਚਾਰੀ ਨੇ ਤੁਹਾਡੀ ਬੇਨਤੀ ਸਵੀਕਾਰ ਕਰ ਲਈ ਹੈ। ਉਹ ਮਦਦ ਲਈ ਆ ਰਹੇ ਹਨ।', 'ਕਰਮਚਾਰੀ ਨੇ ਤੁਹਾਡੀ ਬੇਨਤੀ ਪੂਰੀ ਕਰ ਦਿੱਤੀ ਹੈ।'],
  'od-IN': ['ଆପଣଙ୍କ ଅନୁରୋଧ ଦୋକାନର କର୍ମଚାରୀଙ୍କୁ ପଠାଯାଇଛି।', 'ଜଣେ କର୍ମଚାରୀ ଆପଣଙ୍କ ଅନୁରୋଧ ଗ୍ରହଣ କରିଛନ୍ତି। ସେ ସାହାଯ୍ୟ କରିବାକୁ ଆସୁଛନ୍ତି।', 'ଦୋକାନର କର୍ମଚାରୀ ଆପଣଙ୍କ ଅନୁରୋଧ ପୂରଣ କରିଛନ୍ତି।'],
};

const kioskGreetings = {
  'en-IN': 'Welcome', 'ml-IN': 'സ്വാഗതം', 'kn-IN': 'ಸುಸ್ವಾಗತ', 'hi-IN': 'स्वागत है',
  'ta-IN': 'வணக்கம்', 'te-IN': 'స్వాగతం', 'bn-IN': 'স্বাগতম', 'mr-IN': 'स्वागत आहे',
  'gu-IN': 'સ્વાગત છે', 'pa-IN': 'ਜੀ ਆਇਆਂ ਨੂੰ', 'od-IN': 'ସ୍ୱାଗତ',
};

const browserLocale = (locale) => locale === 'od-IN' ? 'or-IN' : locale;
const sampleLocale = () => language.value === 'auto' ? 'ml-IN' : language.value;
const localeHint = (locale) => locale === 'auto' ? null : locale;
const phraseFor = (locale) => demoPhrases[locale] ?? demoPhrases['en-IN'];
const normalizedSentence = (text) => text.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim();
const sampleHelpCommands = new Set(Object.values(demoPhrases).map(({ help }) => normalizedSentence(help)));
const isHelpCommand = (text) => sampleHelpCommands.has(normalizedSentence(text)) || /(?:\b(?:call|send)\s+(?:someone|staff|(?:a|the)\s+(?:person|employee|staff member))\b|\b(?:need|want|please)\s+(?:some\s+)?(?:help|assistance)\b|\bhelp me\b|സഹായം വേണം|ആരെയെങ്കിലും വിളി|ಸಿಬ್ಬಂದಿಯನ್ನು ಕರೆ|ಸಹಾಯ ಬೇಕು|मदद चाहिए|किसी को बुला|உதவி வேண்டும்|సహాయం కావాలి|সাহায্য চাই|मदत हवी|મદદ જોઈએ|ਮਦਦ ਚਾਹੀਦੀ|ସାହାଯ୍ୟ ଦରକାର)/iu.test(text);

function syncLanguageChoice() {
  const locale = sampleLocale();
  const sampleLanguage = byId('sample-language');
  sampleLanguage.textContent = phraseFor(locale).name;
  sampleLanguage.lang = browserLocale(locale);
  for (const button of document.querySelectorAll('[data-language]')) {
    button.setAttribute('aria-pressed', String(button.dataset.language === language.value));
  }
  updateTargetLanguage();
  updateScenePrompt();
  if (!guide.hidden) renderGuide();
}

function setAssistant(mode = '') {
  assistant.hidden = !mode;
  assistant.dataset.mode = mode;
  byId('assistant-title').textContent = mode === 'reply' ? 'Store reply' : 'Voice tools';
  assistantToggle.setAttribute('aria-expanded', String(Boolean(mode)));
  if (mode) assistant.scrollTop = 0;
}

function setNotice(message = '') {
  notice.textContent = message;
  notice.hidden = !message;
}

function setMicState(mode = 'idle') {
  state.micMode = mode;
  if (mode === 'idle') state.activeExchange = null;
  const controls = {
    idle: ['Tap to speak', 'Or press E when nearby', 'Start microphone'],
    connecting: ['Opening the microphone', 'Allow microphone access in your browser', 'Opening microphone'],
    listening: ['Listening…', 'Tap again or press E to send your question', 'Send question'],
    processing: ['Checking the store…', 'Looking up your question', 'Processing question'],
  };
  const [title, subtitle, label] = controls[mode];
  byId('mic-title').textContent = title;
  const subtitleNode = byId('mic-subtitle');
  subtitleNode.textContent = subtitle;
  if (mode === 'idle') {
    const key = document.createElement('kbd');
    key.textContent = 'E';
    subtitleNode.replaceChildren('Or press ', key, ' when nearby');
    if (window.matchMedia?.('(pointer: coarse)').matches) subtitleNode.textContent = 'Tap the mic to ask a question';
  }
  mic.setAttribute('aria-label', label);
  mic.setAttribute('aria-pressed', String(mode === 'listening'));
  mic.disabled = mode === 'processing' || mode === 'connecting';
  byId('talk').classList.toggle('is-listening', mode === 'listening');
  updateScenePrompt();
}

function updateScenePrompt() {
  const { micMode, sceneReady, activeExchange, inspected, nearbyShelf } = state;
  const target = activeExchange?.target ?? state.target;
  const locale = activeExchange?.locale ?? language.value;
  const languageName = phraseFor(locale).name;
  const languageHint = locale === 'auto' ? 'Speak in your language.' : `Ask in ${languageName}.`;
  const listening = micMode === 'listening';
  const kiosk = target?.type === 'kiosk';
  byId('scene-near').hidden = !sceneReady || Boolean(inspected) || (!target && !listening);
  byId('scene-near').dataset.kind = kiosk ? 'kiosk' : '';
  byId('walk-hint').hidden = !sceneReady || Boolean(target || inspected || nearbyShelf) || listening;
  inspectNear.hidden = !nearbyShelf || Boolean(inspected) || micMode !== 'idle' || state.overview;
  if (nearbyShelf) inspectNear.lastElementChild.textContent = `Inspect ${nearbyShelf.name}`;
  byId('scene-welcome').hidden = !kiosk;
  byId('store-viewport').classList.toggle('is-at-kiosk', sceneReady && kiosk);
  const greeting = byId('scene-greeting');
  greeting.lang = browserLocale(locale);
  greeting.textContent = kioskGreetings[locale] ?? kioskGreetings['en-IN'];
  byId('scene-welcome-name').textContent = target?.name ?? '';
  byId('scene-welcome-language').textContent = languageHint;
  const arrival = byId('arrival-status');
  const announcement = sceneReady && kiosk ? `${target.name} is ready. ${languageHint}` : '';
  if (arrival.textContent !== announcement) arrival.textContent = announcement;
  const labels = { listening: 'Send question', processing: 'Checking the store…', connecting: 'Opening microphone…' };
  const label = labels[micMode] ?? (kiosk ? 'Talk to kiosk' : `Talk to ${target?.name ?? 'staff'}`);
  const shortcut = window.matchMedia?.('(pointer: coarse)').matches ? 'Tap' : 'Press E or tap';
  byId('scene-near-text').textContent = label;
  const hints = { listening: `${shortcut} to send`, processing: 'Looking up your question', connecting: 'Allow microphone access' };
  byId('scene-near-hint').textContent = hints[micMode] ?? `${shortcut} to start`;
  sceneInteract.setAttribute('aria-label', label);
  sceneInteract.setAttribute('aria-pressed', String(listening));
  sceneInteract.disabled = micMode === 'processing' || micMode === 'connecting';
}

function updateTargetLanguage() {
  const target = state.target;
  const kioskHint = language.value === 'auto' ? 'Ready. Speak in your language.' : `Ready. Ask in ${phraseFor(language.value).name}.`;
  const hint = target?.type === 'kiosk' ? kioskHint : 'This employee answers in English.';
  byId('target-help').textContent = target ? hint : 'Walk to a person or kiosk, or use a shortcut.';
}

function showTarget(target) {
  state.target = target;
  if (cart.size && target?.type === 'cashier' && !state.inspected) { openBasket(); void scanBasket(); }
  renderBasket();
  byId('target-name').textContent = target?.name ?? 'Choose who to ask';
  byId('target-card').dataset.kind = target?.type ?? '';
  updateTargetLanguage();
  byId('target-indicator').hidden = !target;
  staffHelp.hidden = target?.type !== 'kiosk' && !state.request;
  requestStaff.hidden = target?.type !== 'kiosk';
  for (const node of document.querySelectorAll('[data-target]')) {
    const active = node.dataset.target === target?.id;
    node.classList.toggle('is-active', active);
    node.setAttribute('aria-pressed', String(active));
  }
  updateScenePrompt();
}

function chooseTarget(id) {
  const target = targets.get(id);
  if (!target || state.activeVoice || state.busy) return;
  state.scene?.selectTarget(id);
  if (state.target?.id !== id) showTarget(target);
  setNotice();
}

function currentTarget() {
  if (state.target) return state.target;
  setNotice('Move near a staff member or a kiosk, or use a visit button.');
  return null;
}

function stopSpokenAnswer() {
  replyAudio.pause();
  window.speechSynthesis?.cancel();
}

function replyAudioUrl(answer) {
  if (answer.audio) return answer.audio.startsWith('data:') ? answer.audio : `data:audio/wav;base64,${answer.audio}`;
  return answer.audioUrl || '';
}

function playAnswer(answer) {
  stopSpokenAnswer();
  const url = replyAudioUrl(answer);
  if (url && state.failedReplyAudio !== answer) {
    if (replyAudio.getAttribute('src') !== url) replyAudio.setAttribute('src', url);
    if (replyAudio.currentTime > 0) replyAudio.currentTime = 0;
    replyAudio.play().catch((error) => {
      if (error.name !== 'AbortError') setNotice(replyPlaybackHint);
    });
    return;
  }
  if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) {
    setNotice('Audio playback is unavailable in this browser. The answer is shown below.');
    return;
  }
  const locale = browserLocale(answer.language || language.value);
  const family = locale.split('-')[0].toLowerCase();
  const voices = speechSynthesis.getVoices();
  const voice = voices.find((item) => item.lang.toLowerCase() === locale.toLowerCase())
    ?? voices.find((item) => item.lang.toLowerCase().split(/[-_]/)[0] === family);
  if (!voice && family !== 'en') {
    setNotice('This device has no voice for this reply language. You can read the answer below.');
    return;
  }
  const utterance = new SpeechSynthesisUtterance(answer.text);
  utterance.lang = locale;
  if (voice) utterance.voice = voice;
  utterance.onerror = (event) => {
    if (event.error !== 'canceled' && event.error !== 'interrupted') setNotice('Audio playback is unavailable. The answer is shown below.');
  };
  speechSynthesis.speak(utterance);
}

function showPriceDetails(answer) {
  const price = answer.price ?? answer.product?.price;
  const offer = answer.offer ?? answer.product?.offer;
  const detail = byId('answer-details');
  detail.hidden = answer.status !== 'available' || !Number.isFinite(price);
  if (detail.hidden) return;
  const locale = answer.language || 'en-IN';
  const formatter = new Intl.NumberFormat(browserLocale(locale), { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });
  const labels = {
    'ml-IN': ['വില', 'ഓഫർ', 'യോഗ്യമായ വാങ്ങൽ കുറഞ്ഞത്'],
    'kn-IN': ['ಬೆಲೆ', 'ಆಫರ್', 'ಅರ್ಹ ಖರೀದಿ ಕನಿಷ್ಠ'],
    'hi-IN': ['कीमत', 'ऑफ़र', 'पात्र खरीद कम से कम'],
    'ta-IN': ['விலை', 'சலுகை', 'தகுதியுள்ள கொள்முதல் குறைந்தது'],
    'te-IN': ['ధర', 'ఆఫర్', 'అర్హ కొనుగోలు కనీసం'],
    'bn-IN': ['দাম', 'অফার', 'যোগ্য কেনাকাটা অন্তত'],
    'mr-IN': ['किंमत', 'ऑफर', 'पात्र खरेदी किमान'],
    'gu-IN': ['કિંમત', 'ઓફર', 'પાત્ર ખરીદી ઓછામાં ઓછી'],
    'pa-IN': ['ਕੀਮਤ', 'ਆਫ਼ਰ', 'ਯੋਗ ਖਰੀਦ ਘੱਟੋ-ਘੱਟ'],
    'od-IN': ['ମୂଲ୍ୟ', 'ଅଫର', 'ଯୋଗ୍ୟ କିଣାକିଣି ଅତି କମରେ'],
  };
  const [priceLabel, offerLabel, minimumLabel] = labels[locale] ?? ['Shelf price', 'Offer', 'Eligible basket at least'];
  detail.lang = browserLocale(locale);
  byId('answer-price').textContent = `${priceLabel} ${formatter.format(price)}`;
  const offerNode = byId('answer-offer');
  offerNode.hidden = !Number.isFinite(offer?.price);
  if (!offerNode.hidden) {
    const minimum = Number.isFinite(offer.minimumBasket) ? ` · ${minimumLabel} ${formatter.format(offer.minimumBasket)}` : '';
    offerNode.textContent = `${offerLabel} ${formatter.format(offer.price)}${minimum}`;
  }
}

function displayAnswer(question, answer, shouldPlay, target) {
  const captions = {
    available: 'Available',
    unavailable: 'Unavailable',
    not_found: 'Product not found',
    needs_clarification: 'Choose a product',
    language_barrier: 'English-speaking staff',
  };
  state.lastAnswer = answer;
  state.failedReplyAudio = null;
  byId('conversation').hidden = false;
  byId('question').hidden = !question;
  byId('question-text').textContent = question || '';
  byId('answer').hidden = false;
  byId('answer').dataset.status = answer.status;
  byId('answer-source').textContent = target.name;
  byId('answer-status').textContent = captions[answer.status] ?? 'Reply';
  byId('answer-text').textContent = answer.text;
  byId('answer-text').lang = browserLocale(answer.language || 'en');
  showPriceDetails(answer);
  byId('audio-source').hidden = !answer.audioUrl || Boolean(answer.audio);
  const audioUrl = replyAudioUrl(answer);
  replyAudio.hidden = !audioUrl;
  if (audioUrl) replyAudio.setAttribute('src', audioUrl);
  else replyAudio.removeAttribute('src');
  const shelf = answer.status === 'available' ? answer.shelf : null;
  const showShelf = byId('show-shelf');
  showShelf.hidden = !shelf || !state.sceneReady;
  showShelf.textContent = shelf ? `Inspect shelf ${shelf}` : '';
  state.scene?.highlightShelf(shelf);
  if (assistant.hidden || assistant.dataset.mode === 'reply') setAssistant('reply');
  if (shouldPlay) playAnswer(answer);
}

function showHelpRequest(request, speak) {
  const index = ['requested', 'accepted', 'resolved'].indexOf(request.status);
  if (index < 0) return;
  const locale = helpMessages[request.language] ? request.language : 'en-IN';
  const text = helpMessages[locale][index];
  state.request = request;
  if (assistant.hidden && guide.hidden) setAssistant('reply');
  staffHelp.hidden = false;
  helpStatus.hidden = false;
  helpStatus.lang = browserLocale(locale);
  helpStatus.dataset.status = request.status;
  helpStatus.textContent = text;
  requestStaff.disabled = request.status !== 'resolved';
  requestStaff.textContent = request.status === 'resolved' ? 'Request staff help' : 'Help requested';
  if (state.guide.requestId === request.id && state.guide.index === demoSteps.length - 1) {
    state.guide.result = guideRequestStatus(request);
    renderGuide();
  }
  if (speak && !state.activeVoice && !state.busy) playAnswer({ text, language: locale });
}

function pollHelpRequest() {
  clearTimeout(state.requestTimer);
  if (!state.request || state.request.status === 'resolved') return;
  state.requestTimer = setTimeout(async () => {
    try {
      const { requests = [] } = await loadJson('/api/requests');
      const current = requests.find(({ id }) => id === state.request.id);
      if (current && current.status !== state.request.status) showHelpRequest(current, true);
    } catch {
      // Keep the last confirmed state visible until the next poll succeeds.
    }
    pollHelpRequest();
  }, 1800);
}

async function askForStaff(target = state.target, question = input.value.trim(), locale = localeHint(language.value) ?? 'en-IN') {
  if (target?.type !== 'kiosk' || requestStaff.disabled || state.activeVoice) return null;
  requestStaff.disabled = true;
  setNotice();
  const result = state.lastAnswer?.product;
  const product = typeof result === 'string' ? result : result?.name ?? '';
  try {
    const response = await fetch('/api/requests', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ targetId: target.id, language: locale, product, question: question || phraseFor(locale).help }),
      signal: AbortSignal.timeout(12000),
    });
    const result = await response.json();
    if (!response.ok || !result.request) throw new Error(result.error || 'The help request could not be sent.');
    showHelpRequest(result.request, true);
    pollHelpRequest();
    return result.request;
  } catch (error) {
    requestStaff.disabled = false;
    setNotice(error.name === 'TimeoutError' ? 'The staff console took too long to respond. Try again.' : error.message);
    return null;
  }
}

async function sendQuestion(target, text, { recording, locale = language.value, shouldPlay = true, source = 'typed' } = {}) {
  if (state.busy) return null;
  locale = localeHint(locale);
  if (target.type === 'kiosk' && text && isHelpCommand(text)) {
    const request = await askForStaff(target, text, locale ?? 'en-IN');
    return request ? { status: 'help_requested' } : null;
  }
  state.busy = true;
  state.activeExchange = { target, locale };
  setNotice();
  setMicState('processing');
  try {
    let response;
    const productId = state.lastAnswer?.product?.id;
    if (recording) {
      const query = new URLSearchParams({ targetId: target.id });
      if (locale) query.set('language', locale);
      if (productId) query.set('productId', productId);
      response = await fetch(`/api/voice?${query}`, {
        method: 'POST',
        headers: { 'Content-Type': recording.type || 'application/octet-stream' },
        body: recording,
        signal: AbortSignal.timeout(35000),
      });
    } else {
      response = await fetch('/api/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ targetId: target.id, text, language: locale, productId }),
        signal: AbortSignal.timeout(20000),
      });
    }
    const answer = await response.json();
    if (!response.ok || typeof answer.text !== 'string') throw new Error(answer.error ?? 'The store could not answer the question.');
    const nativeTranscript = answer.rawTranscript || '';
    const transcript = nativeTranscript || answer.transcript || text;
    if (target.type === 'kiosk' && answer.transcript && [nativeTranscript, answer.transcript].some((words) => words && isHelpCommand(words))) {
      const request = await askForStaff(target, transcript, answer.language || locale || 'en-IN');
      return request ? { status: 'help_requested' } : null;
    }
    const fromMic = Boolean(recording) || source === 'browser';
    const translated = !nativeTranscript && Boolean(answer.transcriptTranslated);
    const transcriptLabel = translated ? 'Speech transcript · English translation' : fromMic ? 'Speech transcript' : source === 'sample' ? 'Sample question' : 'You asked';
    byId('question').querySelector('small').textContent = transcriptLabel;
    byId('question-text').lang = translated ? 'en' : browserLocale(locale || answer.language);
    displayAnswer(transcript, answer, shouldPlay, target);
    void refreshInventory();
    return answer;
  } catch (error) {
    setNotice(error.name === 'TimeoutError' ? 'The voice service took too long. Try a typed question.' : error.message);
    return null;
  } finally {
    setMicState();
    state.busy = false;
  }
}

function stopAfterQuiet(stream, stop) {
  const Context = window.AudioContext || window.webkitAudioContext;
  if (!Context) return () => {};
  let context;
  try {
    context = new Context();
    const inputNode = context.createMediaStreamSource(stream);
    const analyzer = context.createAnalyser();
    if (typeof analyzer.getFloatTimeDomainData !== 'function') {
      void context.close().catch(() => {});
      return () => {};
    }
    analyzer.fftSize = 1024;
    inputNode.connect(analyzer);
    const samples = new Float32Array(analyzer.fftSize);
    let voiceFrames = 0;
    let lastSpeechAt = 0;
    const timer = setInterval(() => {
      if (context.state !== 'running') return;
      analyzer.getFloatTimeDomainData(samples);
      const rms = Math.sqrt(samples.reduce((square, sample) => square + sample * sample, 0) / samples.length);
      if (rms >= 0.025) {
        if (++voiceFrames >= 2 || lastSpeechAt) lastSpeechAt = Date.now();
      } else {
        voiceFrames = 0;
        if (lastSpeechAt && Date.now() - lastSpeechAt >= 1100) stop();
      }
    }, 100);
    if (context.state === 'suspended') void context.resume().catch(() => {});
    return () => {
      clearInterval(timer);
      inputNode.disconnect();
      void context.close().catch(() => {});
    };
  } catch {
    if (context) void context.close().catch(() => {});
    return () => {};
  }
}

async function recordSarvam(target) {
  const locale = state.activeExchange?.locale ?? language.value;
  setMicState('connecting');
  const tracks = await navigator.mediaDevices.getUserMedia({ audio: true });
  let stopQuietWatcher = () => {};
  let maximumTimer;
  try {
    const preferred = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/webm'];
    const mimeType = preferred.find((type) => MediaRecorder.isTypeSupported(type));
    const recorder = new MediaRecorder(tracks, mimeType ? { mimeType } : {});
    const chunks = [];
    const stop = () => {
      if (recorder.state !== 'recording') return;
      setMicState('processing');
      recorder.stop();
    };
    state.activeVoice = { stop };
    recorder.ondataavailable = ({ data }) => { if (data.size) chunks.push(data); };
    recorder.onerror = () => {
      setNotice('The recording failed. Try the microphone again or type the question.');
      stop();
    };
    recorder.onstop = () => {
      tracks.getTracks().forEach((track) => track.stop());
      clearTimeout(maximumTimer);
      stopQuietWatcher();
      state.activeVoice = null;
      const recording = new Blob(chunks, { type: recorder.mimeType });
      if (recording.size < 512) {
        setMicState();
        setNotice('The recording was too short. Try speaking again.');
        return;
      }
      void sendQuestion(target, '', { recording, locale });
    };
    recorder.start();
    maximumTimer = setTimeout(stop, 8000);
    stopQuietWatcher = stopAfterQuiet(tracks, stop);
    setMicState('listening');
  } catch (error) {
    clearTimeout(maximumTimer);
    stopQuietWatcher();
    tracks.getTracks().forEach((track) => track.stop());
    state.activeVoice = null;
    throw error;
  }
}

function listenWithBrowser(target, Recognition) {
  const recognition = new Recognition();
  const locale = state.activeExchange?.locale ?? language.value;
  let transcript = '';
  let recognitionFailed = false;
  recognition.lang = browserLocale(localeHint(locale) ?? 'en-IN');
  recognition.continuous = false;
  recognition.interimResults = false;
  recognition.maxAlternatives = 1;
  recognition.onresult = (event) => { transcript = event.results[0][0].transcript.trim(); };
  recognition.onerror = (event) => {
    recognitionFailed = true;
    const messages = {
      'not-allowed': 'Allow microphone access, or use a sample or typed question.',
      'language-not-supported': 'This browser cannot recognise the selected language. Try a sample or type your question.',
      'no-speech': 'No speech was heard. Move closer to the mic and try again.',
      network: 'Browser speech recognition could not connect. Try a sample or type your question.',
    };
    setNotice(messages[event.error] ?? 'Browser speech recognition is unavailable. Try a sample or type your question.');
  };
  recognition.onend = () => {
    state.activeVoice = null;
    if (transcript && !recognitionFailed) void sendQuestion(target, transcript, { locale, source: 'browser' });
    else setMicState();
  };
  recognition.start();
  state.activeVoice = { stop: () => recognition.stop() };
  setMicState('listening');
}

async function toggleMic(target = state.target) {
  if (state.activeVoice) {
    state.activeVoice.stop();
    return;
  }
  if (mic.disabled || state.busy || !(target ?? currentTarget())) return;
  stopSpokenAnswer();
  setNotice();
  state.activeExchange = { target, locale: language.value };
  try {
    if (state.config.sarvam && navigator.mediaDevices?.getUserMedia && window.MediaRecorder) {
      await recordSarvam(target);
    } else {
      const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!Recognition) {
        setMicState();
        setNotice('Live mic requires a compatible browser or a configured Sarvam connection. Try a sample or type your question.');
        return;
      }
      listenWithBrowser(target, Recognition);
    }
  } catch (error) {
    setMicState();
    setNotice(error.name === 'NotAllowedError' ? 'Allow microphone access, or use a sample or typed question.' : 'The microphone could not start. Try a sample or type your question.');
  }
}

function setDirectory(isOpen) {
  directory.hidden = !isOpen;
  directoryToggle.setAttribute('aria-expanded', String(isOpen));
  if (isOpen) byId('directory-close').focus();
}

function renderDirectory(products) {
  const wrapper = byId('directory-sections');
  wrapper.replaceChildren();
  for (const [zone, name] of Object.entries(departments)) {
    const group = document.createElement('section');
    group.className = 'directory-group';
    const heading = document.createElement('h3');
    heading.textContent = name;
    group.append(heading);
    const departmentProducts = products.filter((item) => item.section === zone);
    const dockRange = document.querySelector(`.departments [data-target="kiosk-${zone.toLowerCase()}"] small`);
    dockRange.hidden = departmentProducts.length === 0;
    if (departmentProducts.length) {
      dockRange.textContent = `${departmentProducts[0].shelf}–${departmentProducts.at(-1).compartments.at(-1)}`;
    }
    for (const product of departmentProducts) {
      const row = document.createElement('button');
      row.type = 'button';
      row.className = 'directory-product';
      const shelf = document.createElement('strong');
      shelf.textContent = `${product.shelf}–${product.compartments.at(-1)}`;
      const title = document.createElement('span');
      title.textContent = product.name;
      row.append(shelf, title);
      if (product.available === false) {
        const soldOut = document.createElement('small');
        soldOut.textContent = 'Sold out';
        row.append(soldOut);
      }
      row.addEventListener('click', () => {
        setDirectory(false);
        if (!state.scene?.inspectShelf(product.shelf)) directoryToggle.focus();
      });
      group.append(row);
    }
    wrapper.append(group);
  }
}

function drawCompartment() {
  const item = state.inspected;
  if (!item) return;
  const live = state.products.find(({ id }) => id === item.id) ?? item;
  const stock = byId('compartment-stock');
  byId('buy-item').disabled = !live.available || paying || (cart.get(live.id) ?? 0) >= 99;
  stock.dataset.available = String(live.available);
  const price = Number.isFinite(live.price) ? ` · ₹${live.price}` : '';
  stock.textContent = live.available ? `In stock${price}` : 'Out of stock';
}

function showCompartment(item) {
  const previous = state.inspected;
  state.inspected = item;
  compartmentCard.hidden = !item;
  byId('store-viewport').classList.toggle('is-inspecting', Boolean(item));
  if (item) {
    state.overview = false;
    viewToggle.setAttribute('aria-pressed', 'false');
    viewToggle.lastChild.textContent = 'Overview';
    byId('view-label').lastChild.textContent = ' SHELF INSPECTION';
    byId('compartment-code').textContent = item.shelf;
    byId('compartment-zone').textContent = departments[item.section];
    byId('compartment-product').textContent = item.name;
    if (previous?.id !== item.id) {
      compartmentTabs.replaceChildren(...item.compartments.map((code) => {
        const tab = document.createElement('button');
        tab.type = 'button';
        tab.textContent = code;
        tab.addEventListener('click', () => state.scene?.inspectShelf(code));
        return tab;
      }));
    }
    for (const tab of compartmentTabs.children) tab.setAttribute('aria-pressed', String(tab.textContent === item.shelf));
    drawCompartment();
    if (!previous) byId('compartment-close').focus({ preventScroll: true });
  } else {
    byId('view-label').lastChild.textContent = ' SHOPPER VIEW';
    if (previous) byId('store-scene').focus({ preventScroll: true });
  }
  updateScenePrompt();
}

function runSample(sample, targetId = null, locale = sampleLocale()) {
  if (state.busy || state.activeVoice) return Promise.resolve(null);
  const text = phraseFor(locale)[sample];
  const id = targetId || (sample === 'unavailable' ? 'kiosk-b' : 'kiosk-a');
  chooseTarget(id);
  return sendQuestion(targets.get(id), text, { locale, source: 'sample' });
}

function guideLocale(index) {
  const selected = sampleLocale();
  return index < 2 && selected === 'en-IN' ? 'ml-IN' : selected;
}

function renderGuide() {
  const { index, done, running, failed, result, requestId, lastSample } = state.guide;
  const step = demoSteps[index];
  const finished = !step;
  const ranStep = done.has(index);
  for (const label of guide.querySelectorAll('[data-guide-step]')) {
    const key = Number(label.dataset.guideStep);
    label.dataset.complete = String(done.has(key));
    if (key === index) label.setAttribute('aria-current', 'step');
    else label.removeAttribute('aria-current');
  }
  byId('guide-title').textContent = step?.title ?? 'Guided demo complete';
  const locale = lastSample?.locale ?? guideLocale(index);
  const examples = phraseFor(locale);
  const descriptions = [
    `Send a sample ${examples.name} question to an English-speaking employee.`,
    `Ask the kiosk in ${examples.name} and see which shelf it finds.`,
    `Check stock or offer terms with a sample in ${examples.name}.`,
    `Optional. Send a ${examples.name} help request and accept it from the staff console.`,
  ];
  const fallback = !lastSample && index < 2 && language.value === 'en-IN' ? ' With English selected, these two steps use Malayalam to show the language barrier.' : '';
  byId('guide-description').textContent = step ? descriptions[index] + fallback : `${done.size} of ${demoSteps.length} steps run. Explore the store by voice or return to the samples.`;
  const guideExample = byId('guide-example');
  guideExample.hidden = !step;
  guideExample.textContent = step ? examples[lastSample?.key ?? step.sample ?? 'help'] : '';
  guideExample.lang = browserLocale(locale);
  const guideResult = byId('guide-result');
  guideResult.textContent = result;
  guideResult.hidden = !result;
  guideResult.dataset.error = String(failed);
  byId('guide-staff-link').hidden = !requestId || index !== demoSteps.length - 1;
  guideAction.textContent = running ? 'Waiting for reply…' : finished ? 'Restart demo' : ranStep ? (index === demoSteps.length - 1 ? 'Finish demo' : 'Next step') : step.action;
  guideAction.disabled = running;
  guideAlternative.hidden = !step?.alternative || ranStep;
  guideAlternative.textContent = step?.alternative ?? '';
  guideAlternative.disabled = running;
  guideSkip.hidden = finished || ranStep;
  guideSkip.disabled = running;
}

function toggleGuide(open, trigger = null) {
  guide.hidden = !open;
  guideToggle.setAttribute('aria-expanded', String(open));
  if (open) {
    setDirectory(false);
    setAssistant();
    state.guide.trigger = trigger ?? guideToggle;
    renderGuide();
    byId('guide-title').focus({ preventScroll: true });
  } else if (guide.contains(document.activeElement)) {
    if (assistant.hidden) setAssistant('tools');
    const focusTarget = assistant.dataset.mode === 'reply' ? byId('assistant-close') : state.guide.trigger;
    focusTarget?.focus();
  }
}

function advanceGuide() {
  if (state.guide.running) return;
  state.guide.index++;
  state.guide.result = '';
  state.guide.failed = false;
  state.guide.lastSample = null;
  renderGuide();
  byId('guide-title').focus({ preventScroll: true });
}

function guideRequestStatus(request) {
  if (request.status === 'resolved') return 'The employee marked this request resolved.';
  if (request.status === 'accepted') return 'The employee accepted this request. Their acknowledgement appears below the voice panel.';
  return 'The staff queue received this request. Open the console to accept it.';
}

function guideAnswerStatus(answer) {
  if (answer.status === 'language_barrier') return 'The employee replied in English. The full response is in the voice panel.';
  if (answer.status === 'unavailable') return `The inventory lookup marked ${answer.product?.name || 'this product'} out of stock.`;
  if (answer.status === 'available' && answer.intent === 'offer') {
    return answer.offer ? 'The kiosk returned the current offer and its basket minimum. See the full reply in the voice panel.' : 'The kiosk returned no offer for this product.';
  }
  if (answer.status === 'available' && answer.shelf) return `The kiosk located shelf ${answer.shelf}${state.scene ? ' and highlighted it on the floor' : ''}. The answer is in the voice panel.`;
  return 'The store returned a reply. See the result in the voice panel.';
}

async function runGuideAction(alternate = false) {
  const demo = state.guide;
  if (guide.hidden || demo.running) return;
  if (!demoSteps[demo.index]) {
    demo.index = 0;
    demo.done.clear();
    demo.result = '';
    demo.failed = false;
    demo.requestId = null;
    demo.lastSample = null;
    renderGuide();
    byId('guide-title').focus({ preventScroll: true });
    return;
  }
  if (demo.done.has(demo.index)) { advanceGuide(); return; }
  if (state.busy || state.activeVoice) {
    demo.failed = true;
    demo.result = 'Finish the active voice interaction before running this step.';
    renderGuide();
    return;
  }
  demo.running = true;
  demo.failed = false;
  demo.result = '';
  const index = demo.index;
  const step = demoSteps[index];
  const locale = guideLocale(index);
  const key = (alternate ? step.alternateSample : step.sample) ?? 'help';
  demo.lastSample = { key, locale };
  renderGuide();
  if (step.sample) {
    const answer = await runSample(key, step.target, locale);
    if (answer) {
      demo.done.add(index);
      demo.result = guideAnswerStatus(answer);
    }
  } else {
    const target = state.target?.type === 'kiosk' ? state.target : targets.get('kiosk-a');
    chooseTarget(target.id);
    const previous = state.request?.status !== 'resolved' ? state.request : null;
    const request = previous?.language === locale ? previous : !previous ? await askForStaff(target, phraseFor(locale).help, locale) : null;
    if (request) {
      demo.done.add(index);
      demo.requestId = request.id;
      demo.result = guideRequestStatus(request);
    } else if (previous) {
      demo.requestId = previous.id;
      demo.result = 'Resolve the current request in the staff console, then retry this step in the selected language.';
    }
  }
  if (!demo.done.has(index)) {
    demo.result ||= notice.textContent || 'The store did not return a result. Try again.';
    demo.lastSample = null;
    demo.failed = true;
  }
  demo.running = false;
  renderGuide();
  if (!guide.hidden) guideAction.focus({ preventScroll: true });
}

async function loadJson(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(10000) });
  if (!response.ok) throw new Error(`Could not load ${url}`);
  return response.json();
}

async function refreshInventory() {
  if (document.hidden) return;
  try {
    const { products = [] } = await loadJson('/api/catalog');
    const previous = new Map(state.products.map(({ id, available }) => [id, available]));
    if (previous.size === products.length && products.every(({ id, available }) => previous.get(id) === available)) return;
    state.products = products;
    state.scene?.setProducts(products);
    drawCompartment();
    renderDirectory(products);
  } catch {
    // A failed refresh should leave the previously loaded store intact.
  }
}

function configureLanguages(languages, autoDetect) {
  if (!Array.isArray(languages) || !languages.length) return;
  const current = language.value;
  language.replaceChildren();
  if (autoDetect) language.add(new Option('Auto-detect', 'auto'));
  for (const { code, label } of languages) {
    const option = document.createElement('option');
    option.value = code;
    option.textContent = label;
    option.lang = browserLocale(code);
    language.append(option);
  }
  if (Array.from(language.options).some(({ value }) => value === current)) language.value = current;
}

function showSceneProblem() {
  state.sceneReady = false;
  updateScenePrompt();
  const placeholder = byId('scene-loading');
  placeholder.querySelector('strong').textContent = '3D view is unavailable';
  placeholder.querySelector('p').textContent = 'Visit staff or a kiosk using the buttons. Voice and typed questions still work.';
  byId('floor-context').hidden = false;
  byId('floor-context').textContent = 'Choose a department to visit a kiosk';
  setAssistant('tools');
  byId('view-label').hidden = true;
}

async function boot() {
  setMicState();
  const [config, catalog] = await Promise.allSettled([loadJson('/api/config'), loadJson('/api/catalog')]);
  const indicator = byId('service-state').lastElementChild;
  if (config.status === 'fulfilled') {
    state.config = config.value;
    configureLanguages(config.value.languages, config.value.sarvam);
    if (Array.isArray(config.value.targets)) for (const target of config.value.targets) targets.set(target.id, target);
    indicator.textContent = state.config.sarvam ? 'Sarvam configured' : 'Keyless mode';
  } else {
    indicator.textContent = 'Store connection unavailable';
  }
  if (config.status === 'rejected') language.value = 'en-IN';
  syncLanguageChoice();
  const speechAvailable = window.SpeechRecognition || window.webkitSpeechRecognition;
  byId('engine-caption').textContent = state.config.sarvam ? 'Sarvam speech enabled'
    : `${speechAvailable ? 'Browser mic' : 'Samples and typed questions'} · Sarvam key not set`;
  if (catalog.status === 'fulfilled') {
    state.products = catalog.value.products ?? [];
    renderDirectory(state.products);
    setInterval(() => { void refreshInventory(); }, 5000);
  }
  try {
    const { mountStore } = await import('/scene.mjs');
    state.scene = mountStore({
      container: byId('store-scene'),
      products: state.products,
      onNearby: showTarget,
      onInspect: showCompartment,
      onShelfNearby: (item) => { state.nearbyShelf = item; updateScenePrompt(); },
      onPosition: (x, y) => {
        mapDot.style.left = `${x}%`;
        mapDot.style.top = `${y}%`;
      },
      onInteract: (target) => { void toggleMic(target ?? state.target); },
      onReady: () => {
        state.sceneReady = true;
        byId('scene-loading').hidden = true;
        updateScenePrompt();
      },
    });
    viewToggle.hidden = typeof state.scene?.setOverview !== 'function';
  } catch (error) {
    console.warn('Mall Saathi 3D scene unavailable', error);
    showSceneProblem();
  }
}

mic.addEventListener('click', () => { void toggleMic(); });
sceneInteract.addEventListener('click', () => { void toggleMic(); });
language.addEventListener('change', syncLanguageChoice);
for (const button of document.querySelectorAll('[data-language]')) {
  button.addEventListener('click', () => {
    language.value = button.dataset.language;
    syncLanguageChoice();
  });
}
byId('ask-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  if (state.activeVoice) return;
  const text = input.value.trim();
  if (!text) return;
  const target = currentTarget();
  if (!target) return;
  const answer = await sendQuestion(target, text);
  if (answer && input.value.trim() === text) input.value = '';
});
for (const button of document.querySelectorAll('[data-target]')) button.addEventListener('click', () => chooseTarget(button.dataset.target));
for (const button of document.querySelectorAll('[data-sample]')) button.addEventListener('click', () => { void runSample(button.dataset.sample); });
assistantToggle.addEventListener('click', () => {
  const openTools = assistant.dataset.mode !== 'tools';
  if (openTools) {
    setDirectory(false);
    if (state.inspected) state.scene?.inspectShelf();
  }
  setAssistant(openTools ? 'tools' : '');
});
byId('assistant-close').addEventListener('click', () => {
  setAssistant();
  assistantToggle.focus();
});
guideToggle.addEventListener('click', () => toggleGuide(guide.hidden, guideToggle));
byId('guide-close').addEventListener('click', () => toggleGuide(false));
guideAction.addEventListener('click', () => { void runGuideAction(); });
guideAlternative.addEventListener('click', () => { void runGuideAction(true); });
guideSkip.addEventListener('click', advanceGuide);
requestStaff.addEventListener('click', () => { void askForStaff(); });
byId('replay-answer').addEventListener('click', () => { if (state.lastAnswer) playAnswer(state.lastAnswer); });
replyAudio.addEventListener('playing', () => { if (notice.textContent === replyPlaybackHint) setNotice(); });
replyAudio.addEventListener('error', () => {
  if (replyAudio.hidden) return;
  state.failedReplyAudio = state.lastAnswer;
  replyAudio.hidden = true;
  setNotice('The reply audio could not load. Try Hear reply to use the browser voice, or read the answer below.');
});
byId('show-shelf').addEventListener('click', () => {
  if (state.scene?.inspectShelf(state.lastAnswer?.shelf)) setAssistant();
});
inspectNear.addEventListener('click', () => state.scene?.inspectShelf(state.nearbyShelf?.shelf));
byId('compartment-close').addEventListener('click', () => state.scene?.inspectShelf());
byId('directory-close').addEventListener('click', () => { setDirectory(false); directoryToggle.focus(); });
directoryToggle.addEventListener('click', () => {
  if (directory.hidden) setAssistant();
  setDirectory(directory.hidden);
});
viewToggle.addEventListener('click', () => {
  state.overview = !state.overview;
  state.scene?.setOverview(state.overview);
  viewToggle.setAttribute('aria-pressed', String(state.overview));
  viewToggle.lastChild.textContent = state.overview ? 'Shopper view' : 'Overview';
  byId('view-label').lastChild.textContent = state.overview ? ' FLOOR OVERVIEW' : ' SHOPPER VIEW';
});

for (const button of document.querySelectorAll('[data-direction]')) {
  const direction = button.dataset.direction;
  button.addEventListener('pointerdown', (event) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    button.setPointerCapture(event.pointerId);
    state.scene?.setDirection(direction, true);
  });
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    button.addEventListener(event, () => state.scene?.setDirection(direction, false));
  }
}

window.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') {
    if (!basketPanel.hidden) { openBasket(false); return; }
    if (!directory.hidden) { setDirectory(false); directoryToggle.focus(); }
    else if (!guide.hidden && guide.contains(document.activeElement)) toggleGuide(false);
    else if (state.inspected) state.scene?.inspectShelf();
    else if (!assistant.hidden) { setAssistant(); assistantToggle.focus(); }
    else if (!guide.hidden) toggleGuide(false);
  }
  if (registerStage || event.repeat || event.ctrlKey || event.metaKey || event.altKey || event.key.toLowerCase() !== 'e' || event.target?.closest?.('input, textarea, select, [contenteditable]')) return;
  if (!state.scene || state.activeVoice) {
    event.stopImmediatePropagation();
    event.preventDefault();
    void toggleMic();
  }
}, true);

const cart = new Map();
const basketPanel = byId('basket-panel');
let receipt = null;
let paying = false;
let basketError = '';
let registerStage = '';
let scanCount = 0;
let scanTotal = 0;
let scanLabel = '';

function registerMode(stage) {
  registerStage = stage;
  document.body.classList.toggle('at-register', Boolean(stage));
  for (const node of document.querySelectorAll('.topbar, .store-card, .assistant')) node.inert = Boolean(stage);
  byId('basket-close').disabled = stage === 'scan' || stage === 'pay';
}

async function scanBasket() {
  if (registerStage || !state.scene || state.target?.type !== 'cashier' || !cart.size) return;
  scanCount = scanTotal = 0;
  scanLabel = 'Starting scanner…';
  basketError = '';
  registerMode('scan');
  state.scene.setRegister(true);
  renderBasket();
  const entries = [...cart].map(([id, quantity]) => ({ item: state.products.find((p) => p.id === id), quantity }));
  const subtotal = entries.reduce((sum, { item, quantity }) => sum + item.price * quantity, 0);
  try {
    for (const { item, quantity } of entries) {
      if (!item.available) throw new Error(`${item.name} is sold out. Remove it to continue.`);
      const price = item.offer && subtotal >= item.offer.minimumBasket ? item.offer.price : item.price;
      for (let i = 0; i < quantity; i++) {
        await state.scene.scanUnit(item, scanTotal + price, () => {
          scanCount++;
          scanTotal += price;
          scanLabel = `${item.name} · ₹${price}`;
          renderBasket();
        });
      }
    }
    state.scene.showRegisterTotal('TOTAL DUE', scanTotal);
    registerMode('ready');
  } catch (error) {
    basketError = error.message;
    registerMode('');
    state.scene.setRegister(false);
  }
  renderBasket();
}

function openBasket(open = true) {
  if (!open && (registerStage === 'scan' || registerStage === 'pay')) return;
  if (!open && registerStage) { registerMode(''); state.scene.setRegister(false); }
  basketPanel.hidden = !open;
  byId('basket-toggle').setAttribute('aria-expanded', String(open));
  if (open) renderBasket();
}

function renderBasket() {
  const units = [...cart.values()].reduce((sum, quantity) => sum + quantity, 0);
  byId('basket-toggle').textContent = `Basket · ${units}`;
  if (basketPanel.hidden) return;
  byId('basket-title').textContent = receipt ? 'Purchase complete' : 'Your basket';
  const lines = byId('basket-lines');
  lines.replaceChildren();
  const entries = [...cart].map(([id, quantity]) => ({ product: state.products.find((item) => item.id === id), quantity }));
  const subtotal = entries.reduce((sum, { product, quantity }) => sum + product.price * quantity, 0);
  let total = 0;
  const rows = receipt?.lines ?? entries.map(({ product, quantity }) => {
    const price = product.offer && subtotal >= product.offer.minimumBasket ? product.offer.price : product.price;
    return { id: product.id, name: product.name, quantity, amount: price * quantity };
  });
  for (const row of rows) {
    total += row.amount;
    const line = document.createElement('div');
    const amount = document.createElement('strong');
    amount.textContent = `₹${row.amount}`;
    line.append(`${row.quantity} × ${row.name}`, amount);
    if (!receipt && !registerStage) {
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.textContent = '−';
      remove.disabled = paying;
      remove.setAttribute('aria-label', `Remove one ${row.name}`);
      remove.onclick = () => {
        if (row.quantity === 1) cart.delete(row.id); else cart.set(row.id, row.quantity - 1);
        basketError = '';
        renderBasket();
        drawCompartment();
      };
      line.append(remove);
    }
    lines.append(line);
  }
  byId('basket-total').textContent = rows.length ? `${receipt ? 'Paid' : 'Total'} ₹${total}` : '';
  const atTill = state.target?.type === 'cashier' && !state.inspected;
  byId('basket-message').textContent = basketError || (receipt ? 'Thank you for shopping at Mall Saathi.' : !units ? 'Inspect a shelf and press G to add an item.' : atTill ? 'Ready to check out.' : 'Bring your basket to the cashier near the entrance.');
  const action = byId('basket-action');
  action.hidden = !units;
  action.disabled = paying;
  if (registerStage) {
    byId('basket-title').textContent = registerStage === 'scan' ? 'Scanning your basket' : 'At the register';
    byId('basket-total').textContent = `Register total ₹${scanTotal}`;
    byId('basket-message').textContent = registerStage === 'scan' ? `${scanCount} / ${units} scanned · ${scanLabel}` : registerStage === 'pay' ? 'Printing your receipt…' : 'All items scanned. Ready for payment.';
    action.disabled = registerStage !== 'ready';
    action.textContent = registerStage === 'ready' ? `Pay ₹${scanTotal} (P)` : registerStage === 'scan' ? 'Scanning…' : 'Finishing purchase…';
    return;
  }
  action.textContent = paying ? 'Scanning items…' : atTill ? 'Scan basket (P)' : 'Go to cashier';
}

function addItem() {
  const item = state.products.find(({ id }) => id === state.inspected?.id);
  if (!item?.available || paying || (cart.get(item.id) ?? 0) >= 99) return;
  cart.set(item.id, (cart.get(item.id) ?? 0) + 1);
  receipt = null;
  basketError = '';
  state.scene?.animatePickup();
  renderBasket();
  drawCompartment();
}

async function checkout() {
  if (paying || !cart.size) return;
  if (state.inspected) state.scene?.inspectShelf();
  if (state.target?.type !== 'cashier') {
    chooseTarget('cashier');
    renderBasket();
    return;
  }
  if (registerStage !== 'ready') { await scanBasket(); return; }
  paying = true;
  registerMode('pay');
  basketError = '';
  renderBasket();
  try {
    const response = await fetch('/api/checkout', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items: [...cart].map(([id, quantity]) => ({ id, quantity })) }),
      signal: AbortSignal.timeout(10000),
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'Checkout failed.');
    await state.scene.handReceipt(result);
    receipt = result;
    cart.clear();
    basketPanel.classList.remove('receipt-ready');
    requestAnimationFrame(() => basketPanel.classList.add('receipt-ready'));
  } catch (error) {
    basketError = error.message;
  } finally {
    paying = false;
    registerMode('');
    state.scene.setRegister(false);
    openBasket();
    drawCompartment();
  }
}

byId('buy-item').onclick = addItem;
byId('basket-toggle').onclick = () => openBasket(basketPanel.hidden);
byId('basket-close').onclick = () => openBasket(false);
byId('basket-action').onclick = checkout;
window.addEventListener('keydown', (event) => {
  if (event.repeat || event.altKey || event.ctrlKey || event.metaKey || event.target.closest?.('input, textarea, select, [contenteditable]')) return;
  if (event.key.toLowerCase() === 'g' && state.inspected) addItem();
  if (event.key.toLowerCase() === 'p' && state.target?.type === 'cashier' && !state.inspected) void checkout();
});
window.speechSynthesis?.getVoices();
void boot();
