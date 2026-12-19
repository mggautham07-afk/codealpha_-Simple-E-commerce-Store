import { $, api, esc, formatDate, messageBox, money, setupPrivatePage, statusTag, toast } from './common.js';

const user = await setupPrivatePage();
const main = $('main');

const ACTIONS = {
  processing: 'Start processing',
  shipped: 'Mark as shipped',
  delivered: 'Mark as delivered',
  cancelled: 'Cancel',
};

const row = (order) => `
  <tr data-id="${order.id}">
    <td><b>${order.id}</b><br><span class="muted">${formatDate(order.created_at)}</span></td>
    <td>${esc(order.name)}<br><span class="muted">${esc(order.email)}<br>${esc(order.phone)}</span></td>
    <td>${esc(order.address)}<br>${esc(order.city)} ${esc(order.pincode)}</td>
    <td>${order.items.map((item) => `${item.quantity} &times; ${esc(item.name)}`).join('<br>')}</td>
    <td class="number">${money(order.total)}</td>
    <td>${statusTag(order.status)}</td>
    <td class="actions">${order.nextStatuses
      .map((status) => `<button type="button" class="button button-small${status === 'cancelled' ? ' button-quiet' : ''}" data-status="${status}">${ACTIONS[status]}</button>`)
      .join('')}</td>
  </tr>`;

async function load() {
  const { orders } = await api('/admin/orders');
  const open = orders.filter((order) => order.nextStatuses.length).length;
  main.innerHTML = orders.length
    ? `<div class="page page-wide">
        <h1>Customer orders</h1>
        <p class="order-meta">${open} open, ${orders.length} in total</p>
        <div class="table-scroll"><table>
          <thead><tr><th>Order</th><th>Customer</th><th>Address</th><th>Items</th><th class="number">Total</th><th>Status</th><th>Next step</th></tr></thead>
          <tbody>${orders.map(row).join('')}</tbody>
        </table></div>
      </div>`
    : messageBox('No orders yet', 'New orders will show up here as customers place them.');
}

main.addEventListener('click', async (event) => {
  const button = event.target.closest('[data-status]');
  if (!button) return;
  const { id } = button.closest('tr').dataset;
  const { status } = button.dataset;
  if (status === 'cancelled' && !confirm(`Cancel order ${id}? Its items go back into stock.`)) return;

  button.disabled = true;
  try {
    await api(`/admin/orders/${id}`, { method: 'PATCH', body: { status } });
    toast(`Order ${id} is now ${status}.`);
  } catch (error) {
    toast(error.message);
  }
  load().catch((error) => toast(error.message));
});

if (user.isAdmin) {
  load().catch((error) => { main.innerHTML = messageBox('Orders did not load', error.message); });
} else {
  main.innerHTML = messageBox('Admins only', 'Your account cannot open this page.', '<a class="button" href="/">Back to the shop</a>');
}
