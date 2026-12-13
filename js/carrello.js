const envyCart = (() => {
  const cart = document.querySelector('#cart');
  const items = cart.querySelector('.cart-items');
  const count = document.querySelector('#cart-count');
  const empty = document.querySelector('#empty-cart');
  const close = cart.querySelector('.close-cart');
  const quantities = new Map();

  function changeQuantity(product, amount) {
    const quantity = (quantities.get(product) || 0) + amount;
    if (quantity > 0) quantities.set(product, quantity);
    else quantities.delete(product);
    render();
    return quantity;
  }

  function quantityButton(product, amount) {
    const button = document.createElement('button');
    button.textContent = amount < 0 ? '−' : '+';
    const label = (amount < 0 ? 'Diminuisci quantità di ' : 'Aumenta quantità di ') + product.name;
    button.setAttribute('aria-label', label);
    button.addEventListener('click', () => {
      changeQuantity(product, amount);
      const replacement = Array.from(items.querySelectorAll('button'))
        .find(control => control.getAttribute('aria-label') === label);
      (replacement || close).focus();
    });
    return button;
  }

  function render() {
    count.textContent = Array.from(quantities.values()).reduce((sum, quantity) => sum + quantity, 0);
    empty.hidden = quantities.size > 0;
    items.replaceChildren();
    for (const [product, quantity] of quantities) {
      const row = document.createElement('li');
      row.className = 'cart-row';
      const name = document.createElement('strong');
      name.textContent = product.name;
      const controls = document.createElement('div');
      controls.className = 'cart-qty';
      const value = document.createElement('span');
      value.textContent = quantity;
      controls.append(quantityButton(product, -1), value, quantityButton(product, 1));
      row.append(name, controls);
      items.append(row);
    }
  }

  document.querySelector('.cart-open').addEventListener('click', () => cart.showModal());
  return { add: product => changeQuantity(product, 1) };
})();
