(() => {
  const detail = document.querySelector('#product-detail');
  const content = detail.querySelector('.product-detail-content');
  const photo = detail.querySelector('.product-gallery-photo img');
  const gallery = detail.querySelector('.product-gallery-views');
  const features = detail.querySelector('.product-detail-features');
  const status = document.querySelector('.status');
  let activeProduct;
  let statusTimer;

  function showGallery(views) {
    gallery.replaceChildren();
    function selectView(index) {
      photo.src = views[index].image;
      photo.alt = views[index].alt;
      Array.from(gallery.children).forEach((button, position) => {
        button.setAttribute('aria-pressed', String(position === index));
      });
    }

    views.forEach((view, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'gallery-view';
      const thumbnail = document.createElement('img');
      thumbnail.alt = '';
      thumbnail.src = view.image;
      const label = document.createElement('span');
      label.textContent = view.label;
      button.append(thumbnail, label);
      button.addEventListener('click', () => selectView(index));
      gallery.append(button);
    });
    selectView(0);
  }

  function openProduct(product) {
    activeProduct = product;
    detail.querySelector('h2').textContent = product.name;
    showGallery(product.gallery);
    detail.querySelector('.product-detail-description').textContent = product.story;
    features.replaceChildren(...product.features.map(({ label, value }) => {
      const row = document.createElement('div');
      row.className = 'product-detail-feature';
      const term = document.createElement('dt');
      term.textContent = label;
      const definition = document.createElement('dd');
      definition.textContent = value;
      row.append(term, definition);
      return row;
    }));
    detail.querySelector('.product-detail-edition').textContent = product.edition;
    detail.querySelector('.product-detail-price').textContent = product.priceLabel;
    detail.showModal();
    content.scrollTop = 0;
  }

  document.querySelectorAll('.card-open, .times-product, .hero-discover').forEach(button => {
    button.addEventListener('click', () => openProduct(envyCatalog.byId.get(button.dataset.model)));
  });

  detail.querySelector('.add').addEventListener('click', () => {
    const quantity = envyCart.add(activeProduct);
    detail.close();
    clearTimeout(statusTimer);
    status.textContent = activeProduct.name + ' nel carrello (' + quantity + ')';
    statusTimer = setTimeout(() => { status.textContent = ''; }, 2500);
  });
})();
