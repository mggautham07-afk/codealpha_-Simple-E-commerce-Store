// Shared by every page: API calls, the cart, the header and small helpers.

// ---- Helpers ----

const rupees = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });
export const money = (amount) => rupees.format(amount);

export const formatDate = (iso) =>
  new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });

export const $ = (selector, root = document) => root.querySelector(selector);

/** Makes text safe to place inside HTML. Use it on every value that comes from the API. */
export const esc = (value) =>
  String(value).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// ---- API ----

/** Calls the server and returns its JSON. Throws an Error with .status and .fields when it fails. */
export async function api(path, { method = 'GET', body } = {}) {
  let response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error('Could not reach the store. Check your connection and try again.');
  }
  const data = response.status === 204 ? null : await response.json().catch(() => null);
  if (!response.ok) {
    const error = new Error(data?.error ?? 'Something went wrong. Please try again.');
    error.status = response.status;
    error.fields = data?.fields;
    throw error;
  }
  return data;
}

// ---- Cart ----
// The cart lives in this browser as { productId: quantity }, so it works before login.
// It never stores prices: the server looks those up when the order is placed.

const CART_KEY = 'cart';

export function getCart() {
  try {
    const saved = JSON.parse(localStorage.getItem(CART_KEY)) ?? {};
    return Object.fromEntries(
      Object.entries(saved).filter(([id, quantity]) => /^\d+$/.test(id) && Number.isInteger(quantity) && quantity > 0),
    );
  } catch {
    return {};
  }
}

function saveCart(cart) {
  localStorage.setItem(CART_KEY, JSON.stringify(cart));
  showCartCount();
}

export function setQuantity(productId, quantity) {
  const cart = getCart();
  if (quantity > 0) cart[productId] = quantity;
  else delete cart[productId];
  saveCart(cart);
}

export const clearCart = () => saveCart({});

/** Loads the products in the cart with their current price and stock. */
export async function loadCartLines() {
  const cart = getCart();
  const ids = Object.keys(cart);
  if (!ids.length) return [];

  const { products } = await api(`/products?ids=${ids.join(',')}`);
  for (const id of ids) {
    if (!products.some((product) => product.id === Number(id))) setQuantity(id, 0);
  }
  return products.map((product) => ({ product, quantity: cart[product.id] }));
}

export const cartTotal = (lines) => lines.reduce((sum, { product, quantity }) => sum + product.price * quantity, 0);

function showCartCount() {
  const count = Object.values(getCart()).reduce((sum, quantity) => sum + quantity, 0);
  const badge = $('#cart-count');
  if (!badge) return;
  badge.textContent = count;
  badge.hidden = count === 0;
  badge.closest('a').setAttribute('aria-label', `Cart, ${count} ${count === 1 ? 'item' : 'items'}`);
}

// Keep the count right when the cart changes in another tab.
window.addEventListener('storage', showCartCount);

// ---- Header ----

/** Draws the header and returns the logged-in user, or null. */
export async function setupPage() {
  const header = $('#site-header');
  const here = location.pathname.replace(/\.html$/, '');
  const link = (href, label) => `<a href="${href}"${here === href ? ' aria-current="page"' : ''}>${label}</a>`;

  header.innerHTML = `
    <a class="logo" href="/">roz</a>
    <nav aria-label="Main">
      <span id="account-links"></span>
      <a class="cart-link" href="/cart"${here === '/cart' ? ' aria-current="page"' : ''}>Cart <span id="cart-count" hidden></span></a>
    </nav>`;
  showCartCount();

  const user = await api('/auth/me').then((data) => data.user, () => null);
  $('#account-links').innerHTML = user
    ? `${user.isAdmin ? link('/admin', 'Admin') : ''}${link('/orders', 'Orders')}<button type="button" id="logout">Log out</button>`
    : `${link('/login', 'Log in')}${link('/register', 'Register')}`;

  $('#logout')?.addEventListener('click', async () => {
    try {
      await api('/auth/logout', { method: 'POST' });
      location.href = '/';
    } catch (error) {
      toast(error.message);
    }
  });
  return user;
}

/** Sends visitors who are not logged in to the login page, then back here afterwards. */
export async function setupPrivatePage() {
  const user = await setupPage();
  if (user) return user;
  location.replace(`/login?next=${encodeURIComponent(location.pathname + location.search)}`);
  return new Promise(() => {}); // stop here while the browser moves to the login page
}

// ---- Messages and forms ----

let toastTimer;
export function toast(message, linkHtml = '') {
  let box = $('#toast');
  if (!box) {
    box = document.createElement('div');
    box.id = 'toast';
    box.setAttribute('role', 'status');
    document.body.append(box);
  }
  box.innerHTML = `<span>${esc(message)}</span>${linkHtml}`;
  box.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => box.classList.remove('show'), 4000);
}

export const messageBox = (title, text, actionHtml = '') => `
  <div class="message"><h1>${esc(title)}</h1><p>${esc(text)}</p>${actionHtml}</div>`;

/** Submits a form with fetch and shows any errors next to the fields they belong to. */
export function handleForm(form, send) {
  const errorBox = $('.form-error', form);
  const button = $('button[type=submit]', form);

  const showFieldErrors = (fields = {}) => {
    for (const input of form.querySelectorAll('input, textarea')) {
      const note = $(`#${input.id}-error`);
      const text = fields[input.name] ?? '';
      if (note) note.textContent = text;
      input.toggleAttribute('aria-invalid', Boolean(text));
      if (text) input.setAttribute('aria-invalid', 'true');
    }
    form.querySelector('[aria-invalid=true]')?.focus();
  };

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    button.disabled = true; // a second click must not send the form twice
    errorBox.textContent = '';
    showFieldErrors();
    try {
      await send(Object.fromEntries(new FormData(form)));
    } catch (error) {
      errorBox.textContent = error.message;
      showFieldErrors(error.fields);
      button.disabled = false;
    }
  });

  // Coming back with the browser's Back button must not leave the button stuck.
  window.addEventListener('pageshow', () => { button.disabled = false; });
}

// ---- Orders ----

export const STATUS_LABELS = {
  placed: 'Placed',
  processing: 'Processing',
  shipped: 'Shipped',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};

export const statusTag = (status) => `<span class="status status-${esc(status)}">${esc(STATUS_LABELS[status])}</span>`;

export const thumb = ({ image, color }) =>
  `<span class="thumb" style="background:${esc(color)}"><img src="${esc(image)}" alt="" width="72" height="72"></span>`;
