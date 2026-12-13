import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const root = fileURLToPath(new URL('../', import.meta.url));
const read = name => readFile(join(root, name), 'utf8');
const catalog = JSON.parse(await read('data/catalogo.json'));
const index = await read('index.html');
const products = new Map(catalog.products.map(product => [product.id, product]));
assert.equal(products.size, catalog.products.length, 'Ogni pallone deve avere un ID univoco.');
assert.ok(products.size > 0, 'Il catalogo deve contenere almeno un pallone.');

const html = value => String(value).replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[char]);
const pathForImage = path => {
  assert.match(path, /^assets\/(?:[a-z0-9-]+\/)*[a-z0-9-]+\.webp$/, 'Percorso immagine WebP non valido.');
  return path;
};
const hexColor = color => {
  assert.match(color, /^#[0-9a-f]{6}$/i, 'Colore non valido.');
  return color;
};
const price = new Intl.NumberFormat('it-IT', {
  style: 'currency', currency: catalog.currency, minimumFractionDigits: 0,
});
const productData = catalog.products.map(product => {
  assert.match(product.id, /^[a-z0-9-]+$/);
  assert.ok(Number.isFinite(product.price.amount) && product.price.amount >= 0);
  assert.equal(product.price.status, 'example', 'I prezzi dei palloni devono essere marcati come di esempio.');
  assert.ok(product.gallery.length && product.gallery.every(view => view.alt && view.label));
  assert.ok(product.hero.projection.length === 4 && product.hero.projection.every(value => value > 0 && value <= 1));
  return { ...product, priceLabel: price.format(product.price.amount).replaceAll('\u00a0', ' ') };
});

const paths = new Set([
  ...productData.flatMap(product => [product.hero.image, ...product.gallery.map(view => view.image)]),
  ...catalog.times.articles.map(article => article.image.src),
]);
for (const path of paths) await readFile(join(root, pathForImage(path)));

function croppedPhoto(product, lazy = false) {
  const [x, y, radiusX, radiusY] = product.hero.projection;
  const crop = 'width:' + 100 / (1.96 * radiusX) + '%;height:' + 100 / (1.96 * radiusY) +
    '%;transform:translate(' + (-100 * x) + '%, ' + (-100 * y) + '%)';
  return '<img src="' + pathForImage(product.hero.image) + '" alt=""' + (lazy ? ' loading="lazy"' : '') + ' style="' + crop + '">';
}

function selectorButton(product, index) {
  return `<li><button type="button" aria-pressed="${index === 0}" data-model="${product.id}"><span class="product-thumb">${croppedPhoto(product)}</span><span>${html(product.shortName)}</span></button></li>`;
}

function collectionCard(product) {
  return `<article class="card">
          <div class="card-photo" style="--glow:${hexColor(product.glow)};--shade:${hexColor(product.shade)}">
            <div class="card-ball"><div class="ball-crop">${croppedPhoto(product, true)}</div></div>
            ${product.tag ? `<span class="card-tag">${html(product.tag)}</span>` : ''}
          </div>
          <div class="card-body">
            <h3><button class="card-open" type="button" aria-haspopup="dialog" data-model="${product.id}">${html(product.name)}</button></h3>
            <span class="card-price">${html(product.priceLabel)}</span>
            <p class="card-edition">${html(product.edition)}</p>
          </div>
        </article>`;
}

function timesArticle(article, first = false) {
  const product = products.get(article.productId);
  assert.ok(product, 'Articolo senza pallone nel catalogo: ' + article.title);
  const picture = article.image;
  const imageClass = picture.style ? ` class="times-${html(picture.style)}"` : '';
  const figure = `<figure>
          <img${imageClass} src="${pathForImage(picture.src)}" alt="${html(picture.alt)}" width="${Number(picture.width)}" height="${Number(picture.height)}" loading="lazy" decoding="async">
          <figcaption>${html(picture.caption)}</figcaption>
        </figure>`;
  let body = html(article.body);
  if (article.italic) body = body.replace(html(article.italic), `<i lang="en">${html(article.italic)}</i>`);
  const copy = `<p class="times-date">${html(article.date)}</p>
          <h3>${html(article.title)}</h3>
          ${article.lead ? `<p class="times-deck">${html(article.lead)}</p>` : ''}
          <p>${body}</p>
          <button type="button" class="times-product" data-model="${product.id}" aria-haspopup="dialog">${first ? 'Il pallone che lo racconta' : 'Il pallone'}: ${html(product.name)} <span aria-hidden="true">→</span></button>`;
  return first ? `<article class="times-lead"><div>${copy}</div>${figure}</article>` : `<article>${figure}${copy}</article>`;
}

function equipmentItem(item) {
  const picture = item.illustration
    ? illustration(item.illustration, 'equipment-art') : rackIllustration();
  const variants = item.variants
    ? `<div class="equipment-variants" role="group" aria-label="Opzioni per ${html(item.name)}">${item.variants.map((variant, index) =>
        `<button type="button" aria-pressed="${index === 0}" data-price="${html(price.format(variant.price).replaceAll('\u00a0', ' '))}">${html(variant.name)}</button>`).join('')}</div>` : '';
  const displayedPrice = item.variants
    ? price.format(item.variants[0].price).replaceAll('\u00a0', ' ') : item.availability;
  const action = item.variants
    ? '<button class="preview-submit equipment-add" type="button">Aggiungi</button>'
    : '<a class="preview-submit equipment-learn" href="#societa">Chiedi informazioni</a>';
  return `<article class="equipment-item">${picture}<h3>${html(item.name)}</h3><p>${html(item.description)}</p>
        <div class="equipment-options"><span class="equipment-price" aria-live="polite">${html(displayedPrice)}</span>${variants}</div>${action}</article>`;
}

function illustration(path, className = '') {
  assert.match(path, /^assets\/illustrazioni\/[a-z-]+\.svg$/);
  return `<img class="${className}" src="${path}" alt="" loading="lazy">`;
}

function rackIllustration() {
  return `<svg class="equipment-art" viewBox="0 0 320 200" aria-hidden="true">
    <path d="M40 70 280 120M40 70v110M280 120v60M150 93v87" fill="none" stroke="#9a948a" stroke-width="6" stroke-linecap="round"/>
    ${['leonardo', 'jellyfish', 'cyber', 'banana', 'shark'].map((id, index) => {
      const photo = pathForImage(products.get(id).gallery[0].image);
      return `<image href="${photo}" x="${34 + index * 46}" y="${18 + index * 10}" width="51" height="51"/>`;
    }).join('')}
  </svg>`;
}

function upcomingCard(item) {
  return `<article class="drops-card">${illustration(item.illustration)}<span class="drops-status">Presto</span><h3>${html(item.name)}</h3><p>${html(item.description)}</p></article>`;
}

for (const item of [...catalog.upcoming, ...catalog.accessories]) {
  if (item.illustration) {
    illustration(item.illustration);
    await readFile(join(root, item.illustration));
  }
}

const first = productData[0];
const regions = {
  'foto-hero': `<img class="stage-photo" src="${pathForImage(first.hero.image)}" alt="Pallone ${html(first.shortName)}. ${html(first.hero.description)}" width="720" height="720" fetchpriority="high">`,
  'nome-hero': `<strong class="stage-name">${html(first.shortName)}</strong>`,
  'scopri-hero': `<button type="button" class="button hero-discover" aria-haspopup="dialog" data-model="${first.id}"><span class="hero-discover-label">Scopri ${html(first.name)}</span><span aria-hidden="true">↗</span></button>`,
  selettore: productData.map(selectorButton).join('\n      '),
  collezione: productData.map(collectionCard).join('\n        '),
  'times-apertura': timesArticle(catalog.times.articles[0], true),
  'times-articoli': catalog.times.articles.slice(1).map(article => timesArticle(article)).join('\n        '),
  'times-crediti': catalog.times.credits.map(credit => `<li>${html(credit)}</li>`).join('\n          '),
  accessori: catalog.accessories.filter(item => item.featured).map(equipmentItem).join('\n        '),
  'prossimi-pezzi': catalog.upcoming.map(upcomingCard).join('\n        '),
  faq: catalog.faq.map(item => `<details><summary>${html(item.question)}</summary><p>${html(item.answer)}</p></details>`).join('\n        '),
  'dati-prodotti': '\n' + JSON.stringify(productData).replaceAll('<', '\\u003c') + '\n',
};

let page = index;
for (const [region, markup] of Object.entries(regions)) {
  const start = '<!-- catalogo:' + region + ':inizio -->';
  const end = '<!-- catalogo:' + region + ':fine -->';
  assert.equal(page.split(start).length, 2, 'Inizio sezione non univoco: ' + region);
  assert.equal(page.split(end).length, 2, 'Fine sezione non univoca: ' + region);
  const before = page.indexOf(start) + start.length;
  const after = page.indexOf(end);
  assert.ok(after >= before, 'Sezione non valida: ' + region);
  page = page.slice(0, before) + markup + page.slice(after);
}

const textures = {};
for (const product of productData) {
  const image = await readFile(join(root, product.hero.image));
  textures[product.id] = 'data:image/webp;base64,' + image.toString('base64');
}
const textureScript = '// Generato da scripts/build.mjs dalle immagini del catalogo.\n' +
  'globalThis.envyProductTextures = ' + JSON.stringify(textures) + ';\n';

if (process.argv.includes('--check')) {
  assert.ok(page === index && textureScript === await read('js/textures.js'), 'Output da rigenerare con node scripts/build.mjs.');
  console.log('HTML e texture allineati al catalogo.');
} else {
  await writeFile(join(root, 'index.html'), page);
  await writeFile(join(root, 'js/textures.js'), textureScript);
  console.log(`Catalogo aggiornato: ${productData.length} palloni e ${catalog.times.articles.length} articoli.`);
}
