(() => {
  const ball = document.querySelector('#club-ball');
  const team = document.querySelector('#club-name');
  const sponsor = document.querySelector('#club-sponsor');
  const initials = ball.querySelector('.club-initials');
  const nameOnBall = ball.querySelector('.club-name-text');
  const sponsorOnBall = ball.querySelector('.club-sponsor-text');
  const colors = {
    avorio: '#e8e2d4', 'blu notte': '#0b2545', rosso: '#c8102e', giallo: '#f2c416',
    verde: '#1f8a50', nero: '#111111', viola: '#5b2a86', arancio: '#e86a12',
    bianco: '#f4f0e8', azzurro: '#3d9be9',
  };

  function drawName() {
    const name = team.value.trim() || 'La tua squadra';
    const monogram = name.split(/\s+/).slice(0, 3).map(word => Array.from(word)[0]).join('').toUpperCase();
    nameOnBall.textContent = name.toUpperCase();
    sponsorOnBall.textContent = sponsor.value.trim().toUpperCase();
    initials.textContent = monogram;
    initials.setAttribute('font-size', monogram.length > 2 ? '30' : '38');
    initials.setAttribute('y', monogram.length > 2 ? '160' : '163');
  }

  function addSwatches(id, names, current, property) {
    const group = document.querySelector(id);
    const buttons = names.map(name => {
      const button = document.createElement('button');
      button.type = 'button';
      button.setAttribute('aria-label', name);
      button.setAttribute('aria-pressed', String(name === current));
      button.style.setProperty('--swatch', colors[name]);
      button.addEventListener('click', () => {
        ball.style.setProperty(property, colors[name]);
        buttons.forEach(option => option.setAttribute('aria-pressed', String(option === button)));
      });
      return button;
    });
    group.append(...buttons);
  }

  addSwatches('#club-colors', ['avorio', 'blu notte', 'rosso', 'giallo', 'verde', 'nero', 'viola', 'arancio'], 'blu notte', '--club-body');
  addSwatches('#club-seams', ['nero', 'bianco', 'blu notte', 'rosso', 'giallo', 'azzurro'], 'giallo', '--club-seam');
  team.addEventListener('input', drawName);
  sponsor.addEventListener('input', drawName);

  for (const [id, message] of [
    ['#club-config', 'Richiesta simulata. Nessun dato inviato.'],
    ['#drops-form', 'Iscrizione simulata. Nessun dato salvato.'],
  ]) {
    const form = document.querySelector(id);
    form.addEventListener('submit', event => {
      event.preventDefault();
      form.querySelector('.preview-feedback').textContent = message;
    });
  }

  const status = document.querySelector('.status');
  let statusTimer;
  document.querySelectorAll('.equipment-item').forEach(card => {
    const add = card.querySelector('.equipment-add');
    if (!add) return;
    const price = card.querySelector('.equipment-price');
    const options = Array.from(card.querySelectorAll('.equipment-variants button'));
    const variants = options.map(option => ({ name: card.querySelector('h3').textContent + ' · ' + option.textContent }));
    let active = 0;
    options.forEach((option, index) => option.addEventListener('click', () => {
      active = index;
      options.forEach((choice, position) => choice.setAttribute('aria-pressed', String(position === active)));
      price.textContent = option.dataset.price;
    }));
    add.addEventListener('click', () => {
      const variant = variants[active];
      const quantity = envyCart.add(variant);
      clearTimeout(statusTimer);
      status.textContent = variant.name + ' nel carrello (' + quantity + ')';
      statusTimer = setTimeout(() => { status.textContent = ''; }, 2500);
    });
  });
})();
