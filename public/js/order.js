import { $, api, esc, formatDate, messageBox, money, setupPrivatePage, STATUS_LABELS, statusTag, thumb, toast } from './common.js';

await setupPrivatePage();

const main = $('main');
const params = new URLSearchParams(location.search);
const path = `/orders/${encodeURIComponent(params.get('id') ?? '')}`;
const justPlaced = params.has('placed');

const STEPS = ['placed', 'processing', 'shipped', 'delivered'];

const progress = (status) => {
  if (status === 'cancelled') return '<p class="cancelled-note">This order was cancelled. Nothing will be delivered.</p>';
  const current = STEPS.indexOf(status);
  return `<ol class="progress">
    ${STEPS.map((step, i) => `<li class="${i <= current ? 'done' : ''}"${i === current ? ' aria-current="step"' : ''}>${STATUS_LABELS[step]}</li>`).join('')}
  </ol>`;
};

function draw(order) {
  document.title = `Order ${order.id} | Roz`;
  main.innerHTML = `
    <div class="page">
      <p class="crumb"><a href="/orders">All orders</a></p>
      <h1>${justPlaced && order.status === 'placed' ? 'Thank you, your order is placed' : `Order ${order.id}`}</h1>
      <p class="order-meta">Order ${order.id}, placed on ${formatDate(order.created_at)} ${statusTag(order.status)}</p>
      ${progress(order.status)}
      <div class="split">
        <ul class="lines">
          ${order.items.map((item) => `
            <li class="line">
              ${thumb(item)}
              <div class="line-info"><a href="/product?id=${item.productId}">${esc(item.name)}</a>
              <span class="muted">${item.quantity} &times; ${money(item.price)}</span></div>
              <strong class="line-total">${money(item.price * item.quantity)}</strong>
            </li>`).join('')}
        </ul>
        <aside class="summary">
          <div class="summary-total"><span>Total</span><strong>${money(order.total)}</strong></div>
          <p class="muted">Cash on delivery</p>
          <h2>Deliver to</h2>
          <address>${esc(order.name)}<br>${esc(order.address)}<br>${esc(order.city)} ${esc(order.pincode)}<br>${esc(order.phone)}</address>
          ${order.status === 'placed' ? '<button type="button" class="button button-quiet" id="cancel">Cancel order</button>' : ''}
        </aside>
      </div>
    </div>`;

  $('#cancel')?.addEventListener('click', async (event) => {
    if (!confirm(`Cancel order ${order.id}?`)) return;
    event.target.disabled = true;
    try {
      draw((await api(`${path}/cancel`, { method: 'POST' })).order);
      toast('Order cancelled.');
    } catch (error) {
      toast(error.message);
      // The order may have moved on since this page was opened, so show where it is now.
      api(path).then((data) => draw(data.order), () => { event.target.disabled = false; });
    }
  });
}

try {
  draw((await api(path)).order);
} catch (error) {
  main.innerHTML = messageBox(error.status === 404 ? 'Order not found' : 'This order did not load',
    error.status === 404 ? 'Check that you are logged in to the account that placed it.' : error.message,
    '<a class="button" href="/orders">See your orders</a>');
}
