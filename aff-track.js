/* Affiliate click tracking for Google Analytics 4.
 * Sends an "affiliate_click" event whenever a visitor clicks (or middle-clicks) a link to Amazon
 * or a CJ brand partner. Parameters: merchant, product, link_text, link_location, link_domain.
 * Does nothing if GA (gtag) isn't on the page. */
(function () {
  var CJ = /(^|\.)(dpbolvw\.net|anrdoezrs\.net|jdoqocy\.com|kqzyfj\.com|tkqlhce\.com|emjcd\.com)$/;
  var AMAZON = /(^|\.)(amazon\.[a-z.]+|amzn\.to)$/;

  function text(el) { return el ? (el.innerText || el.textContent || '') : ''; }
  var ALIASES = { "DICK'S": "DICK'S Sporting Goods" };
  function alias(m) { return ALIASES[m] || m; }
  function clean(s) { return (s || '').replace(/\s+/g, ' ').replace(/[→←]|&#8594;/g, '').trim().slice(0, 100); }

  function merchantFor(a, host) {
    if (AMAZON.test(host)) return 'Amazon';
    if (/(^|\.)etsy\.com$/.test(host)) return 'Etsy (Grid & Glow)'; // our own shop
    var brandEl = a.closest('.deal-card') ? a.closest('.deal-card').querySelector('.deal-brand')
      : a.closest('.brand-card') ? a.closest('.brand-card').querySelector('.brand-name')
      : a.closest('.gg-spot li') ? a.closest('.gg-spot li').querySelector('em') : null;
    if (brandEl) return clean(brandEl.textContent.split('·')[0]);
    var t = clean(a.textContent);
    var m = t.match(/\b(?:at|on|Shop|Visit)\s+(.+?)\s*$/i);
    if (CJ.test(host)) return m ? alias(m[1].replace(/\s+(Fire Pits|Sale)$/i, '')) : 'CJ partner';
    return (a.rel || '').indexOf('sponsored') > -1 ? host.replace(/^www\./, '') : '';
  }

  // "1. NOCO Boost Plus GB40: Best for Most Cars" -> "NOCO Boost Plus GB40"
  function pickName(s) { return clean(s).replace(/^\d+\.\s*/, '').replace(/:\s+Best\b.*$/i, ''); }

  function productFor(a) {
    var card = a.closest('.product-rec, .product-card, .featured-card, .deal-card, .brand-card, .gg-spot li, .bts-card, .gg-shop');
    if (card) {
      var h = card.querySelector('h3, .card-title, .featured-title, .deal-title, .brand-name, .bts-card-name, strong');
      if (h) return { product: clean(text(h)), where: card.className.split(' ')[0] };
    }
    // Deep guides: the button follows the pick's <h3>; walk back through earlier siblings.
    for (var n = a; n && n !== document.body; n = n.parentElement) {
      for (var s = n.previousElementSibling; s; s = s.previousElementSibling) {
        if (/^H[23]$/.test(s.tagName)) return { product: pickName(text(s)), where: 'article' };
        var hs = s.querySelectorAll ? s.querySelectorAll('h3') : [];
        if (hs.length) return { product: pickName(text(hs[hs.length - 1])), where: 'article' };
      }
    }
    return { product: '', where: 'page' };
  }

  function onClick(e) {
    if (typeof window.gtag !== 'function') return;
    if (e.type === 'auxclick' && e.button !== 1) return;
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a) return;
    var url;
    try { url = new URL(a.href, location.href); } catch (err) { return; }
    var host = url.hostname.toLowerCase();
    var merchant = merchantFor(a, host);
    if (!merchant) return;
    var p = productFor(a);
    window.gtag('event', 'affiliate_click', {
      merchant: merchant,
      product: p.product,
      link_text: clean(a.textContent),
      link_location: p.where,
      link_domain: host,
      transport_type: 'beacon'
    });
  }

  document.addEventListener('click', onClick, true);
  document.addEventListener('auxclick', onClick, true);
})();
