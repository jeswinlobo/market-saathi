const byId = (id) => document.getElementById(id);
const en = { heading: 'Staff desk', queue: 'Help requests', stock: 'Shelf stock', search: 'Find a product or shelf', placeholder: 'Good Day biscuits or A1', open: 'Open store', ready: 'Connected to the demo store', offline: 'The store is temporarily unavailable.', empty: 'No help requests yet.', noItems: 'No matching products.', accept: 'Accept request', resolve: 'Mark resolved', available: 'On shelf', sold: 'Sold out', markOut: 'Mark sold out', restock: 'Mark on shelf', requested: 'Requested', accepted: 'Accepted', resolved: 'Resolved', help: 'Shopper needs help', station: 'Kiosk' };
const kn = { heading: 'ಸಿಬ್ಬಂದಿ ಡೆಸ್ಕ್', queue: 'ಸಹಾಯದ ವಿನಂತಿಗಳು', stock: 'ಶೆಲ್ಫ್‌ನಲ್ಲಿರುವ ಸರಕು', search: 'ಉತ್ಪನ್ನ ಅಥವಾ ಶೆಲ್ಫ್ ಹುಡುಕಿ', placeholder: 'ಗುಡ್ ಡೇ ಬಿಸ್ಕತ್ತು ಅಥವಾ A1', open: 'ಅಂಗಡಿ ತೆರೆಯಿರಿ', ready: 'ಡೆಮೊ ಅಂಗಡಿಗೆ ಸಂಪರ್ಕಿಸಲಾಗಿದೆ', offline: 'ಅಂಗಡಿ ತಾತ್ಕಾಲಿಕವಾಗಿ ಲಭ್ಯವಿಲ್ಲ.', empty: 'ಇನ್ನೂ ಸಹಾಯದ ವಿನಂತಿಗಳಿಲ್ಲ.', noItems: 'ಯಾವುದೇ ಉತ್ಪನ್ನಗಳು ಸಿಗಲಿಲ್ಲ.', accept: 'ಸ್ವೀಕರಿಸಿ', resolve: 'ಪೂರ್ಣಗೊಂಡಿದೆ', available: 'ಲಭ್ಯವಿದೆ', sold: 'ಖಾಲಿಯಾಗಿದೆ', markOut: 'ಖಾಲಿಯಾಗಿದೆ ಎಂದು ಗುರುತಿಸಿ', restock: 'ಲಭ್ಯವಿದೆ ಎಂದು ಗುರುತಿಸಿ', requested: 'ವಿನಂತಿಸಲಾಗಿದೆ', accepted: 'ಸ್ವೀಕರಿಸಲಾಗಿದೆ', resolved: 'ಪೂರ್ಣಗೊಂಡಿದೆ', help: 'ಗ್ರಾಹಕರಿಗೆ ಸಹಾಯ ಬೇಕಿದೆ', station: 'ಕಿಯೋಸ್ಕ್' };

let data = { products: [], requests: [] };
let language = en;
let inProgress = false;
let polling = false;

function element(tag, content = '', className = '') {
  const node = document.createElement(tag);
  node.textContent = content;
  node.className = className;
  return node;
}

async function api(path, body) {
  const headers = { Accept: 'application/json' };
  const options = body ? { method: 'PATCH', headers: { ...headers, 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : { headers };
  const response = await fetch(path, options);
  if (!response.ok) throw new Error(await response.text());
  return response.json();
}

async function perform(button, path, payload) {
  if (inProgress) return;
  inProgress = true;
  button.disabled = true;
  try {
    await api(path, payload);
    await refresh(true);
  } catch {
    byId('desk-status').textContent = language.offline;
  } finally {
    inProgress = false;
    button.disabled = false;
  }
}

function action(text, run) {
  const button = element('button', text);
  button.type = 'button';
  button.addEventListener('click', () => run(button));
  return button;
}

function ticket(request) {
  const node = element('article', '', 'ticket');
  const top = element('div', '', 'line');
  top.append(element('strong', request.product || language.help), element('span', language[request.status], 'badge'));
  const zone = request.targetId.split('-').at(-1).toUpperCase();
  const time = new Date(request.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  node.append(top, element('p', `${language.station} ${zone} · ${time}`, 'meta'), element('p', request.question));
  if (request.status !== 'resolved') {
    const next = request.status === 'requested' ? 'accepted' : 'resolved';
    const actions = element('div', '', 'actions');
    actions.append(action(request.status === 'requested' ? language.accept : language.resolve, (button) => perform(button, '/api/requests', { id: request.id, status: next })));
    node.append(actions);
  }
  return node;
}

function shelfItem(product) {
  const node = element('div', '', 'item line');
  const label = element('div');
  const status = product.available ? language.available : language.sold;
  label.append(element('strong', product.name), element('p', `${product.compartments.join(' · ')} / ${status}`, product.available ? 'meta badge' : 'meta badge sold-out'));
  const button = action(product.available ? language.markOut : language.restock, (target) => perform(target, '/api/inventory', { productId: product.id, available: !product.available }));
  node.append(label, button);
  return node;
}

function renderStock() {
  const query = byId('stock-search').value.trim().toLocaleLowerCase();
  const products = data.products.filter((product) => `${product.name} ${product.compartments.join(' ')}`.toLocaleLowerCase().includes(query));
  byId('stock-count').textContent = products.length;
  byId('stock-list').replaceChildren(...(products.length ? products.map(shelfItem) : [element('p', language.noItems, 'empty')]));
}

function render() {
  byId('heading').textContent = language.heading;
  byId('queue-heading').textContent = language.queue;
  byId('stock-heading').textContent = language.stock;
  byId('search-label').textContent = language.search;
  byId('stock-search').placeholder = language.placeholder;
  byId('store-link').textContent = language.open;
  byId('desk-status').textContent = language.ready;
  byId('queue-count').textContent = data.requests.filter((request) => request.status !== 'resolved').length;
  byId('queue').replaceChildren(...(data.requests.length ? data.requests.map(ticket) : [element('p', language.empty, 'empty')]));
  renderStock();
}

async function refresh(force = false) {
  if (polling || (inProgress && !force)) return;
  polling = true;
  try {
    const [{ products }, { requests }] = await Promise.all([api('/api/catalog'), api('/api/requests')]);
    const next = { products, requests };
    if (force || JSON.stringify(data) !== JSON.stringify(next)) {
      data = next;
      render();
    } else byId('desk-status').textContent = language.ready;
  } catch {
    byId('desk-status').textContent = language.offline;
  } finally {
    polling = false;
  }
}

byId('desk-language').addEventListener('change', (event) => {
  const code = event.currentTarget.value;
  document.documentElement.lang = code;
  language = code === 'kn' ? kn : en;
  render();
});
byId('stock-search').addEventListener('input', renderStock);
render();
refresh();
setInterval(() => refresh(), 2000);
