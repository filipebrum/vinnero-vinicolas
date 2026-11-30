/* ==========================================================================
   Vinnero Vinícolas — Configuração Tailwind & Utilitários Compartilhados
   ========================================================================== */

if (window.tailwind) {
  window.tailwind.config = {
    theme: {
      extend: {
        colors: {
          vinnero: {
            alabaster: '#F9F6F0',
            surface: '#FFFFFF',
            sandLight: '#F3EEE4',
            sand: '#E4DCCF',
            sandDark: '#CEC3B0',
            moss: '#353B25',
            mossDark: '#272C1B',
            mossSoft: '#EDF0E7',
            wine: '#4A0D17',
            wineDark: '#330810',
            wineSoft: '#F7ECEE',
            terracotta: '#B85A3A',
            terracottaSoft: '#FBF0EC',
            ink: '#1F1D1A',
            muted: '#696359'
          }
        },
        fontFamily: {
          editorial: ['Cinzel', 'Georgia', 'serif'],
          brand: ['Montserrat', 'Inter', 'sans-serif'],
          sans: ['Inter', 'system-ui', 'sans-serif']
        }
      }
    }
  };
}

window.VinneroUI = (function () {
  function escapeHtml(value) {
    if (value === null || value === undefined) return '';
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatBRL(value) {
    var num = Number(value);
    if (!Number.isFinite(num)) return '';
    return num.toLocaleString('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    });
  }

  function sanitizePhone(phone) {
    if (!phone) return '';
    var digits = String(phone).replace(/\D/g, '');
    if (!digits) return '';
    if (digits.length === 10 || digits.length === 11) {
      return '55' + digits;
    }
    return digits;
  }

  function buildWhatsAppUrl(phone, message) {
    var clean = sanitizePhone(phone);
    if (!clean) return '';
    return 'https://wa.me/' + clean + '?text=' + encodeURIComponent(message || '');
  }

  function isStaticFileMode() {
    return (
      window.location.protocol === 'file:' ||
      /\/index\.html$/i.test(window.location.pathname)
    );
  }

  function getDirectoryUrl() {
    return isStaticFileMode() ? '../vinicolas/index.html' : '/vinicolas';
  }

  function getWineryUrl(slug) {
    var safeSlug = encodeURIComponent(slug || '');
    if (isStaticFileMode()) {
      return '../vinicola/index.html?slug=' + safeSlug;
    }
    return '/vinicola/' + safeSlug;
  }

  function getAdminUrl() {
    if (isStaticFileMode()) {
      return '../admin/vinicola/index.html';
    }
    return '/admin/vinicola';
  }

  function getAbsoluteWineryUrl(slug) {
    var origin = window.location.origin && window.location.origin !== 'null'
      ? window.location.origin
      : '';
    return origin + '/vinicola/' + encodeURIComponent(slug || '');
  }

  function normalizeText(value) {
    return String(value || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim();
  }

  function wineTypeDotClass(type) {
    var key = normalizeText(type);
    if (key === 'tinto') return 'wine-dot-tinto';
    if (key === 'branco') return 'wine-dot-branco';
    if (key === 'rose') return 'wine-dot-rose';
    if (key === 'espumante') return 'wine-dot-espumante';
    if (key === 'sobremesa') return 'wine-dot-sobremesa';
    return 'wine-dot-tinto';
  }

  function planLabel(plan) {
    if (plan === 'ecossistema') return 'Plano Ecossistema';
    if (plan === 'vitrine') return 'Plano Vitrine';
    return 'Plano Presença (Free)';
  }

  function isPaidPlan(plan) {
    return plan === 'vitrine' || plan === 'ecossistema';
  }

  function isValidHttpUrl(url) {
    if (!url) return false;
    try {
      var parsed = new URL(String(url).trim());
      return parsed.protocol === 'http:' || parsed.protocol === 'https:';
    } catch (e) {
      return false;
    }
  }

  function parseGrapes(input) {
    var rawList = [];
    if (Array.isArray(input)) {
      rawList = input;
    } else if (typeof input === 'string' && input.trim()) {
      rawList = input.split(/[,;/\n]+/);
    }
    var seen = {};
    var out = [];
    rawList.forEach(function (item) {
      String(item || '')
        .split(/[,;/]+/)
        .forEach(function (part) {
          var clean = part.trim();
          var key = normalizeText(clean);
          if (clean && !seen[key]) {
            seen[key] = true;
            out.push(clean);
          }
        });
    });
    return out;
  }

  function getFallbackCoverSvg(name) {
    var label = escapeHtml((name || 'Vinnero').slice(0, 2).toUpperCase());
    return (
      "data:image/svg+xml," +
      encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 450">' +
          '<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">' +
          '<stop offset="0%" stop-color="#353B25"/><stop offset="100%" stop-color="#4A0D17"/>' +
          '</linearGradient></defs>' +
          '<rect width="800" height="450" fill="url(#g)"/>' +
          '<text x="50%" y="54%" fill="#F9F6F0" fill-opacity="0.22" font-family="Georgia,serif" font-size="120" text-anchor="middle">' +
          label +
          '</text></svg>'
      )
    );
  }

  function getFallbackLogoSvg(name) {
    var initials = String(name || 'V')
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map(function (w) { return w[0] || ''; })
      .join('')
      .toUpperCase() || 'V';
    return (
      "data:image/svg+xml," +
      encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">' +
          '<rect width="120" height="120" rx="24" fill="#F3EEE4"/>' +
          '<text x="50%" y="56%" fill="#4A0D17" font-family="Georgia,serif" font-size="40" font-weight="700" text-anchor="middle" dominant-baseline="middle">' +
          initials +
          '</text></svg>'
      )
    );
  }

  function getFallbackWineSvg(type) {
    var bg = '#4A0D17';
    var key = normalizeText(type);
    if (key === 'branco') bg = '#9B8449';
    else if (key === 'rose') bg = '#A85863';
    else if (key === 'espumante') bg = '#7D6F47';
    else if (key === 'sobremesa') bg = '#8B592B';
    return (
      "data:image/svg+xml," +
      encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 500">' +
          '<rect width="400" height="500" fill="#F3EEE4"/>' +
          '<path d="M182 80h36v68c0 22 28 38 28 78v194c0 12-10 22-22 22h-48c-12 0-22-10-22-22V226c0-40 28-56 28-78V80z" fill="' +
          bg +
          '" fill-opacity="0.88"/>' +
          '<rect x="166" y="250" width="68" height="92" rx="4" fill="#F9F6F0"/>' +
          '</svg>'
      )
    );
  }

  var toastTimer = null;
  function showToast(message) {
    var el = document.getElementById('vinneroToast');
    var txt = document.getElementById('vinneroToastText');
    if (!el || !txt) return;
    txt.textContent = message;
    el.classList.remove('translate-y-24', 'opacity-0', 'pointer-events-none');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      el.classList.add('translate-y-24', 'opacity-0', 'pointer-events-none');
    }, 3200);
  }

  return {
    escapeHtml: escapeHtml,
    formatBRL: formatBRL,
    sanitizePhone: sanitizePhone,
    buildWhatsAppUrl: buildWhatsAppUrl,
    getDirectoryUrl: getDirectoryUrl,
    getWineryUrl: getWineryUrl,
    getAdminUrl: getAdminUrl,
    getAbsoluteWineryUrl: getAbsoluteWineryUrl,
    normalizeText: normalizeText,
    wineTypeDotClass: wineTypeDotClass,
    planLabel: planLabel,
    isPaidPlan: isPaidPlan,
    isValidHttpUrl: isValidHttpUrl,
    parseGrapes: parseGrapes,
    getFallbackCoverSvg: getFallbackCoverSvg,
    getFallbackLogoSvg: getFallbackLogoSvg,
    getFallbackWineSvg: getFallbackWineSvg,
    showToast: showToast
  };
})();
