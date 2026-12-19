import { $, api, esc, getCart, messageBox, money, setQuantity, setupPage, toast } from './common.js';

setupPage();

const main = $('main');
const id = new URLSearchParams(location.search).get('id') ?? '';
const backLink = '<a class="button" href="/">See all products</a>';

try {
  const { product } = await api(`/products/${encodeURIComponent(id)}`);
  draw(product);
  drawRelated(product);
} catch (error) {
  main.innerHTML = error.status === 404
    ? messageBox('Product not found', 'It may have been removed, or the link may be wrong.', backLink)
    : messageBox('This product did not load', error.message, backLink);
}

function draw(product) {
  document.title = `${product.name} | Roz`;
  const inStock = product.stock > 0;
  const stockText = !inStock ? 'Sold out' : product.stock <= 5 ? `Only ${product.stock} left` : 'In stock';

  main.innerHTML = `
    <article class="product">
      <div class="product-picture" style="background:${esc(product.color)}">
        <img src="${esc(product.image)}" alt="${esc(product.name)}" width="400" height="400">
      </div>
      <div class="product-info">
        <p class="crumb"><a href="/">Shop</a> / <a href="/?category=${encodeURIComponent(product.category)}">${esc(product.category)}</a></p>
        <h1>${esc(product.name)}</h1>
        <p class="price">${money(product.price)}</p>
        <p class="description">${esc(product.description)}</p>
        <form id="buy">
          ${inStock ? `
            <label for="quantity">Quantity</label>
            <input id="quantity" name="quantity" type="number" inputmode="numeric" min="1" max="${product.stock}" value="1" required>` : ''}
          <button class="button" type="submit" ${inStock ? '' : 'disabled'}>${inStock ? 'Add to cart' : 'Sold out'}</button>
        </form>
        <dl class="facts">
          <div><dt>Availability</dt><dd>${stockText}</dd></div>
          <div><dt>Material</dt><dd>${esc(product.material)}</dd></div>
          <div><dt>Size</dt><dd>${esc(product.size)}</dd></div>
        </dl>
      </div>
    </article>
    <section id="related"></section>`;

  $('#buy').addEventListener('submit', (event) => {
    event.preventDefault();
    const wanted = Number(event.target.quantity.value);
    const inCart = getCart()[product.id] ?? 0;
    const viewCart = '<a href="/cart">View cart</a>';

    if (inCart >= product.stock) {
      toast(`Your cart already has all ${product.stock} we have.`, viewCart);
      return;
    }
    const total = Math.min(inCart + wanted, product.stock);
    setQuantity(product.id, total);
    toast(total < inCart + wanted ? `Added ${total - inCart}. That is all we have left.` : `${product.name} added to cart.`, viewCart);
  });
}

async function drawRelated({ id: currentId, category }) {
  const { products } = await api(`/products?category=${encodeURIComponent(category)}`).catch(() => ({ products: [] }));
  const others = products.filter((product) => product.id !== currentId).slice(0, 3);
  if (!others.length) return;
  $('#related').innerHTML = `
    <h2 class="related-title">More for ${{ Desk: 'your desk', Kitchen: 'the kitchen', Carry: 'carrying things' }[category] ?? esc(category)}</h2>
    <ul class="tiles tiles-three">
      ${others.map((product) => `
        <li><a class="tile" href="/product?id=${product.id}" style="background:${esc(product.color)}">
          <img src="${esc(product.image)}" alt="" width="400" height="400" loading="lazy">
          <span class="tile-name">${esc(product.name)}</span>
          <span class="tile-price">${money(product.price)}</span>
          <span class="tile-note">${product.stock ? esc(product.summary) : 'Sold out'}</span>
        </a></li>`).join('')}
    </ul>`;
}
