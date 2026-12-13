// I dati serializzati dal build consentono di aprire la pagina anche da file.
const envyCatalog = (() => {
  const json = document.querySelector('#catalogo-prodotti').textContent
    .replace(/<!-- catalogo:dati-prodotti:(?:inizio|fine) -->/g, '');
  const products = JSON.parse(json);
  const byId = new Map(products.map(product => [product.id, product]));
  return { products, byId };
})();
