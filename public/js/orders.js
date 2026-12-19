import { $, api, esc, formatDate, messageBox, money, setupPrivatePage, statusTag, thumb } from './common.js';

await setupPrivatePage();
const main = $('main');

const summary = (items) => {
  const count = items.reduce((sum, item) => sum + item.quantity, 0);
  return `${items.map((item) => esc(item.name)).join(', ')} (${count} ${count === 1 ? 'item' : 'items'})`;
};

try {
  const { orders } = await api('/orders');
  main.innerHTML = orders.length
    ? `<div class="page">
        <h1>Your orders</h1>
        <ul class="lines">
          ${orders.map((order) => `
            <li><a class="order-row" href="/order?id=${order.id}">
              <span class="thumbs">${order.items.slice(0, 3).map(thumb).join('')}</span>
              <span class="line-info"><b>Order ${order.id}</b><span class="muted">${formatDate(order.created_at)}</span><span>${summary(order.items)}</span></span>
              ${statusTag(order.status)}
              <strong class="line-total">${money(order.total)}</strong>
            </a></li>`).join('')}
        </ul>
      </div>`
    : messageBox('No orders yet', 'When you place an order, you can follow it here.',
        '<a class="button" href="/">Browse products</a>');
} catch (error) {
  main.innerHTML = messageBox('Your orders did not load', error.message, '<a class="button" href="/orders">Try again</a>');
}
