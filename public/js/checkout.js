import { $, api, cartTotal, clearCart, esc, handleForm, loadCartLines, messageBox, money, setupPrivatePage } from './common.js';

const user = await setupPrivatePage();

try {
  const lines = await loadCartLines();
  if (!lines.length) {
    $('main').innerHTML = messageBox('Your cart is empty', 'Add something before you check out.',
      '<a class="button" href="/">Browse products</a>');
  } else {
    start(lines);
  }
} catch (error) {
  $('main').innerHTML = messageBox('Checkout did not load', error.message, '<a class="button" href="/checkout">Try again</a>');
}

function start(lines) {
  $('#order-lines').innerHTML = lines
    .map(({ product, quantity }) => `<li><span>${quantity} &times; ${esc(product.name)}</span><span>${money(product.price * quantity)}</span></li>`)
    .join('');
  $('#order-total').textContent = money(cartTotal(lines));
  $('#name').value = user.name;
  $('#checkout').hidden = false;

  handleForm($('#checkout-form'), async (address) => {
    const items = lines.map(({ product, quantity }) => ({ productId: product.id, quantity }));
    const { order } = await api('/orders', { method: 'POST', body: { ...address, items } });
    clearCart();
    location.replace(`/order?id=${order.id}&placed=1`);
  });
}
