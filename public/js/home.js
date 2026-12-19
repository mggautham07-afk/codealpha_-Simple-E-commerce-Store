import { $, api, esc, messageBox, money, setupPage } from './common.js';

setupPage();

const grid = $('#products');
const search = $('#search');
const sort = $('#sort');
const tabs = $('#categories');

// Filters are kept in the URL so a filtered page can be refreshed, shared or returned to.
const params = new URLSearchParams(location.search);
let category = params.get('category') ?? '';
search.value = params.get('search') ?? '';
sort.value = params.get('sort') ?? 'featured';
if (!sort.value) sort.value = 'featured';

const stockNote = (stock) => (stock === 0 ? 'Sold out' : stock <= 5 ? `Only ${stock} left` : '');

const card = (product) => `
  <li>
    <a class="tile${product.stock ? '' : ' sold-out'}" href="/product?id=${product.id}" style="background:${esc(product.color)}">
      <img src="${esc(product.image)}" alt="" width="400" height="400">
      <span class="tile-name">${esc(product.name)}</span>
      <span class="tile-price">${money(product.price)}</span>
      <span class="tile-note">${stockNote(product.stock) || esc(product.summary)}</span>
    </a>
  </li>`;

function drawTabs(categories) {
  const total = categories.reduce((sum, { count }) => sum + count, 0);
  tabs.innerHTML = [{ name: '', count: total }, ...categories]
    .map(({ name, count }) => `
      <button type="button" data-category="${esc(name)}" aria-pressed="${name === category}">
        ${esc(name || 'All')} <span>${count}</span>
      </button>`)
    .join('');
}

let latest = 0;
async function load() {
  const query = new URLSearchParams();
  if (search.value.trim()) query.set('search', search.value.trim());
  if (category) query.set('category', category);
  if (sort.value !== 'featured') query.set('sort', sort.value);
  history.replaceState(null, '', query.size ? `?${query}` : location.pathname);

  const request = ++latest;
  try {
    const { products, categories } = await api(`/products?${query}`);
    if (request !== latest) return; // a newer search has already started
    if (!tabs.children.length) drawTabs(categories);
    for (const tab of tabs.children) tab.setAttribute('aria-pressed', tab.dataset.category === category);

    $('#result-count').textContent = `${products.length} ${products.length === 1 ? 'product' : 'products'}`;
    grid.hidden = !products.length;
    grid.innerHTML = products.map(card).join('');
    $('#empty').innerHTML = products.length
      ? ''
      : messageBox('Nothing found', 'Try a shorter word, or look through everything we sell.',
          '<button type="button" class="button" id="clear">Show all products</button>');
  } catch (error) {
    if (request !== latest) return;
    grid.hidden = true;
    $('#empty').innerHTML = messageBox('Products did not load', error.message,
      '<button type="button" class="button" id="retry">Try again</button>');
  }
}

let typing;
search.addEventListener('input', () => {
  clearTimeout(typing);
  typing = setTimeout(load, 200);
});
$('#filters').addEventListener('submit', (event) => {
  event.preventDefault();
  load();
});
sort.addEventListener('change', load);
tabs.addEventListener('click', (event) => {
  const tab = event.target.closest('button');
  if (!tab) return;
  category = tab.dataset.category;
  load();
});
$('#empty').addEventListener('click', (event) => {
  if (event.target.id === 'clear') {
    search.value = '';
    category = '';
  }
  if (event.target.closest('button')) load();
});

load();
