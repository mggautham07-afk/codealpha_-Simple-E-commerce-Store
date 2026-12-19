import { $, cartTotal, esc, loadCartLines, messageBox, money, setQuantity, setupPage, thumb } from './common.js';

setupPage();

const main = $('main');
let lines = [];

const problemWith = ({ product, quantity }) => {
  if (product.stock === 0) return 'Sold out. Remove it to continue.';
  if (quantity > product.stock) return `Only ${product.stock} left. Lower the quantity to continue.`;
  return '';
};

const row = (line) => {
  const { product, quantity } = line;
  const name = esc(product.name);
  return `
    <li class="line" data-id="${product.id}">
      ${thumb(product)}
      <div class="line-info">
        <a href="/product?id=${product.id}">${name}</a>
        <span class="muted">${money(product.price)} each</span>
        ${problemWith(line) ? `<span class="problem">${problemWith(line)}</span>` : ''}
      </div>
      <div class="stepper">
        <button type="button" data-step="-1" aria-label="One less ${name}" ${quantity <= 1 ? 'disabled' : ''}>&minus;</button>
        <output aria-label="Quantity of ${name}">${quantity}</output>
        <button type="button" data-step="1" aria-label="One more ${name}" ${quantity >= product.stock ? 'disabled' : ''}>+</button>
      </div>
      <strong class="line-total">${money(product.price * quantity)}</strong>
      <button type="button" class="text-button" data-remove aria-label="Remove ${name}">Remove</button>
    </li>`;
};

function draw() {
  if (!lines.length) {
    main.innerHTML = messageBox('Your cart is empty', 'Anything you add will wait here, even if you close the page.',
      '<a class="button" href="/">Browse products</a>');
    return;
  }
  const blocked = lines.some(problemWith);
  main.innerHTML = `
    <div class="page">
      <h1>Cart</h1>
      <div class="split">
        <ul class="lines">${lines.map(row).join('')}</ul>
        <aside class="summary">
          <div class="summary-total"><span>Total</span><strong>${money(cartTotal(lines))}</strong></div>
          <p class="muted">Taxes included. Delivery is free.</p>
          ${blocked
            ? '<button class="button" disabled>Check out</button><p class="problem">Fix the items marked in your cart first.</p>'
            : '<a class="button" href="/checkout">Check out</a>'}
        </aside>
      </div>
    </div>`;
}

main.addEventListener('click', (event) => {
  const button = event.target.closest('button');
  const id = Number(button?.closest('.line')?.dataset.id);
  const line = lines.find(({ product }) => product.id === id);
  if (!line) return;

  if ('remove' in button.dataset) {
    lines = lines.filter((other) => other !== line);
    setQuantity(id, 0);
    draw();
    return;
  }
  // If stock has dropped below the quantity, "less" goes straight to what is available.
  const wanted = line.quantity + Number(button.dataset.step);
  line.quantity = Math.max(1, Math.min(wanted, line.product.stock || 1));
  setQuantity(id, line.quantity);
  draw();
  $(`.line[data-id="${id}"] [data-step="${button.dataset.step}"]:enabled`)?.focus(); // keep keyboard users in place
});

try {
  lines = await loadCartLines();
  draw();
} catch (error) {
  main.innerHTML = messageBox('Your cart did not load', error.message, '<a class="button" href="/cart">Try again</a>');
}
