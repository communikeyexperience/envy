(() => {
  const stage = document.querySelector('.stage');
  const stageImage = stage.querySelector('img');
  const selector = Array.from(document.querySelectorAll('.product-select button'));
  const discover = document.querySelector('.hero-discover');
  const discoverLabel = discover.querySelector('.hero-discover-label');

  function showProduct(product, index) {
    stage.dataset.tone = product.hero.tone;
    stageImage.src = product.hero.image;
    stageImage.alt = 'Pallone ' + product.shortName + '. ' + product.hero.description;
    globalThis.envyProductView?.show(product);
    stage.querySelector('.stage-name').textContent = product.shortName;
    discover.dataset.model = product.id;
    discoverLabel.textContent = 'Scopri ' + product.name;
    selector.forEach((button, position) => {
      button.setAttribute('aria-pressed', String(position === index));
    });
    stageImage.classList.remove('enter');
    requestAnimationFrame(() => stageImage.classList.add('enter'));
  }

  selector.forEach((button, index) => {
    button.addEventListener('click', () => showProduct(envyCatalog.byId.get(button.dataset.model), index));
    button.addEventListener('keydown', event => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      event.preventDefault();
      const step = event.key === 'ArrowLeft' ? -1 : 1;
      const next = selector[(index + step + selector.length) % selector.length];
      next.click();
      next.focus();
    });
  });

  const header = document.querySelector('.header');
  const menuToggle = header.querySelector('.menu-toggle');
  const navigation = header.querySelector('#main-nav');
  const mobile = matchMedia('(max-width: 650px)');
  const menuOpen = () => menuToggle.getAttribute('aria-expanded') === 'true';
  const setMenu = open => menuToggle.setAttribute('aria-expanded', String(open));

  menuToggle.addEventListener('click', () => setMenu(!menuOpen()));
  navigation.addEventListener('click', event => {
    const link = event.target.closest('a');
    if (!link || !menuOpen()) return;
    setMenu(false);
    const section = document.getElementById(link.hash.slice(1));
    section.tabIndex = -1;
    section.focus({ preventScroll: true });
  });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || !menuOpen()) return;
    setMenu(false);
    menuToggle.focus();
  });
  document.addEventListener('pointerdown', event => {
    if (menuOpen() && !header.contains(event.target)) setMenu(false);
  });
  header.addEventListener('focusout', event => {
    if (menuOpen() && event.relatedTarget && !header.contains(event.relatedTarget)) setMenu(false);
  });
  mobile.addEventListener('change', () => setMenu(false));
})();
