/* ==========================================================================
   Vinnero Vinícolas — Página Completa da Vinícola (/vinicola/:slug) — 4 Abas
   Abas:
     1. Vinhos (padrão, faixa de uvas, SEMPRE travado em Modo Lista + toggle Card)
     2. Enoturismo & Visitação (checklist visual em 4 blocos lendo experience_details)
     3. História & Terroir (A Vinícola + location_notes + A Região via wine_regions)
     4. Para Restaurantes (B2B) — apenas planos pagos (vitrine / ecossistema)
   ========================================================================== */

(function () {
  var UI = window.VinneroUI;

  var WINE_TYPES = ['Tinto', 'Branco', 'Rosé', 'Espumante', 'Sobremesa'];

  var state = {
    slug: '',
    winery: null,
    wines: [],
    representatives: [],
    activeTab: 'wines',
    // REGRA OBRIGATÓRIA: Sempre inicia travado no Modo Lista ('list')
    viewMode: 'list',
    selectedType: 'all',
    cart: {} // { [wineId]: qty }
  };

  var els = {};

  function cacheElements() {
    els.loading = document.getElementById('wineryLoading');
    els.notFound = document.getElementById('wineryNotFound');
    els.notFoundTitle = document.getElementById('notFoundTitle');
    els.notFoundDesc = document.getElementById('notFoundDesc');
    els.content = document.getElementById('wineryContent');

    els.backLink = document.getElementById('backToDirectoryLink');
    els.headerBrandLink = document.getElementById('headerBrandLink');
    els.notFoundBackLink = document.getElementById('notFoundBackLink');

    els.coverImg = document.getElementById('wineryCoverImg');
    els.logoImg = document.getElementById('wineryLogoImg');
    els.founderBadge = document.getElementById('founderBadge');
    els.profileTypeBadge = document.getElementById('profileTypeBadge');
    els.directSaleHeaderBadge = document.getElementById('directSaleHeaderBadge');
    els.locationLine = document.getElementById('wineryLocationLine');
    els.nameHeading = document.getElementById('wineryNameHeading');

    els.ecosystemLinksRow = document.getElementById('ecosystemLinksRow');
    els.customDomainBtn = document.getElementById('customDomainBtn');
    els.ownRestaurantHeaderBtn = document.getElementById('ownRestaurantHeaderBtn');

    els.tabBtns = {
      wines: document.getElementById('tabBtn_wines'),
      tourism: document.getElementById('tabBtn_tourism'),
      history: document.getElementById('tabBtn_history'),
      b2b: document.getElementById('tabBtn_b2b')
    };
    els.tabPanels = {
      wines: document.getElementById('tabPanel_wines'),
      tourism: document.getElementById('tabPanel_tourism'),
      history: document.getElementById('tabPanel_history'),
      b2b: document.getElementById('tabPanel_b2b')
    };

    els.wineryGrapesStrip = document.getElementById('wineryGrapesStrip');
    els.wineryGrapesList = document.getElementById('wineryGrapesList');
    els.wineTypeFilters = document.getElementById('wineTypeFilters');
    els.wineCountHint = document.getElementById('wineCountHint');
    els.viewModeListBtn = document.getElementById('viewModeListBtn');
    els.viewModeCardBtn = document.getElementById('viewModeCardBtn');
    els.freePlanCatalogNote = document.getElementById('freePlanCatalogNote');
    els.winesContainer = document.getElementById('winesContainer');
    els.winesEmpty = document.getElementById('winesEmpty');

    els.tourismContainer = document.getElementById('tourismContainer');
    els.historyContainer = document.getElementById('historyContainer');
    els.b2bContainer = document.getElementById('b2bContainer');

    els.floatingCartBar = document.getElementById('floatingCartBar');
    els.openCartDrawerBtn = document.getElementById('openCartDrawerBtn');
    els.floatingCartCount = document.getElementById('floatingCartCount');
    els.floatingCartLabel = document.getElementById('floatingCartLabel');
    els.floatingCartSubtotal = document.getElementById('floatingCartSubtotal');

    els.cartDrawer = document.getElementById('cartDrawer');
    els.cartDrawerBackdrop = document.getElementById('cartDrawerBackdrop');
    els.closeCartDrawerBtn = document.getElementById('closeCartDrawerBtn');
    els.cartItemsList = document.getElementById('cartItemsList');
    els.cartBottleSummary = document.getElementById('cartBottleSummary');
    els.cartTotalValue = document.getElementById('cartTotalValue');
    els.customerNameInput = document.getElementById('customerNameInput');
    els.customerCityInput = document.getElementById('customerCityInput');
    els.clearCartBtn = document.getElementById('clearCartBtn');
    els.sendWhatsAppOrderBtn = document.getElementById('sendWhatsAppOrderBtn');

    els.wineDetailModal = document.getElementById('wineDetailModal');
    els.wineDetailBackdrop = document.getElementById('wineDetailBackdrop');
    els.wineDetailBody = document.getElementById('wineDetailBody');
  }

  function resolveSlugFromUrl() {
    var params = new URLSearchParams(window.location.search);
    var querySlug = params.get('slug');
    if (querySlug && querySlug.trim()) return querySlug.trim();

    var path = window.location.pathname || '';
    var match = path.match(/\/vinicola\/([^/?#]+)\/?$/i);
    if (match && match[1] && match[1].toLowerCase() !== 'index.html') {
      try {
        return decodeURIComponent(match[1]);
      } catch (e) {
        return match[1];
      }
    }

    if (window.location.hash && window.location.hash.length > 1) {
      return decodeURIComponent(window.location.hash.slice(1).trim());
    }
    return '';
  }

  function isPaid() {
    return state.winery ? UI.isPaidPlan(state.winery.plan) : false;
  }

  function getRegionInfo() {
    var w = state.winery || {};
    var joined = w.wine_regions;
    if (Array.isArray(joined)) joined = joined[0] || null;
    return {
      name: (joined && joined.name) || w.region || '',
      state: (joined && joined.state) || w.state || '',
      history: (joined && joined.history) || ''
    };
  }

  function getExperienceDetails() {
    var w = state.winery || {};
    var raw = w.experience_details && typeof w.experience_details === 'object' ? w.experience_details : {};
    var openForVisits =
      typeof raw.open_for_visits === 'boolean' ? raw.open_for_visits : Boolean(w.accepts_visits);

    return {
      open_for_visits: openForVisits,
      requires_reservation: Boolean(raw.requires_reservation),
      has_tasting: Boolean(raw.has_tasting),
      has_restaurant_lunch: Boolean(raw.has_restaurant_lunch),
      direct_sales_onsite: Boolean(raw.direct_sales_onsite),
      has_physical_store: Boolean(raw.has_physical_store),
      has_souvenirs: Boolean(raw.has_souvenirs),
      has_own_hotel: Boolean(raw.has_own_hotel),
      recommended_stays: typeof raw.recommended_stays === 'string' ? raw.recommended_stays.trim() : ''
    };
  }

  function getVisibleWinesForPlan() {
    if (!state.winery) return [];
    // Regra de negócio: plano 'free' exibe no máximo 3 rótulos
    if (!isPaid()) {
      return state.wines.slice(0, 3);
    }
    return state.wines;
  }

  function getWineryGrapesList() {
    var explicit = UI.parseGrapes(state.winery && state.winery.grapes);
    if (explicit.length > 0) return explicit;
    var fromWines = state.wines.map(function (w) { return w.grape || ''; });
    return UI.parseGrapes(fromWines);
  }

  /* ==================== CARRINHO POR VINÍCOLA (LOCALSTORAGE) ==================== */
  function getCartStorageKey() {
    return 'vinnero_winery_cart_' + state.slug;
  }

  function loadCart() {
    state.cart = {};
    if (!isPaid() || !state.slug) return;
    try {
      var raw = localStorage.getItem(getCartStorageKey());
      if (!raw) return;
      var parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        var validIds = {};
        state.wines.forEach(function (w) {
          if (w.in_stock) validIds[w.id] = true;
        });
        Object.keys(parsed).forEach(function (id) {
          var qty = parseInt(parsed[id], 10);
          if (validIds[id] && qty > 0) {
            state.cart[id] = qty;
          }
        });
      }
    } catch (e) {
      state.cart = {};
    }
  }

  function saveCart() {
    if (!isPaid() || !state.slug) return;
    try {
      localStorage.setItem(getCartStorageKey(), JSON.stringify(state.cart));
    } catch (e) {}
  }

  function getCartEntries() {
    var entries = [];
    state.wines.forEach(function (wine) {
      var qty = state.cart[wine.id] || 0;
      if (qty > 0 && wine.in_stock) {
        entries.push({
          wine: wine,
          qty: qty,
          unitPrice: Number(wine.price) || 0,
          lineTotal: (Number(wine.price) || 0) * qty
        });
      }
    });
    return entries;
  }

  function getCartTotals() {
    var entries = getCartEntries();
    var totalBottles = 0;
    var totalAmount = 0;
    entries.forEach(function (item) {
      totalBottles += item.qty;
      totalAmount += item.lineTotal;
    });
    return {
      entries: entries,
      totalBottles: totalBottles,
      totalAmount: totalAmount
    };
  }

  function updateCartItem(wineId, delta) {
    if (!isPaid()) return;
    var wine = state.wines.find(function (w) { return w.id === wineId; });
    if (!wine || !wine.in_stock) return;

    var current = state.cart[wineId] || 0;
    var next = current + delta;
    if (next <= 0) {
      delete state.cart[wineId];
    } else {
      state.cart[wineId] = next;
      if (current === 0) {
        UI.showToast(wine.name + ' adicionado ao pedido');
      }
    }
    saveCart();
    renderWines();
    renderFloatingCart();
    if (!els.cartDrawer.classList.contains('hidden')) {
      renderCartDrawer();
    }
  }

  function clearCart() {
    state.cart = {};
    saveCart();
    renderWines();
    renderFloatingCart();
    closeCartDrawer();
    UI.showToast('Pedido limpo');
  }

  function renderFloatingCart() {
    if (!isPaid()) {
      els.floatingCartBar.classList.add('hidden');
      return;
    }
    var totals = getCartTotals();
    if (totals.totalBottles === 0) {
      els.floatingCartBar.classList.add('hidden');
      return;
    }
    els.floatingCartCount.textContent = String(totals.totalBottles);
    els.floatingCartLabel.textContent =
      totals.totalBottles === 1 ? '1 garrafa no pedido' : totals.totalBottles + ' garrafas no pedido';
    els.floatingCartSubtotal.textContent = UI.formatBRL(totals.totalAmount);
    els.floatingCartBar.classList.remove('hidden');
  }

  function openCartDrawer() {
    if (!isPaid()) return;
    try {
      var savedName = localStorage.getItem('vinnero_customer_name') || '';
      var savedCity = localStorage.getItem('vinnero_customer_city') || '';
      if (!els.customerNameInput.value && savedName) els.customerNameInput.value = savedName;
      if (!els.customerCityInput.value && savedCity) els.customerCityInput.value = savedCity;
    } catch (e) {}
    renderCartDrawer();
    els.cartDrawer.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
  }

  function closeCartDrawer() {
    els.cartDrawer.classList.add('hidden');
    document.body.style.overflow = '';
  }

  function renderCartDrawer() {
    var totals = getCartTotals();
    if (totals.totalBottles === 0) {
      closeCartDrawer();
      return;
    }

    els.cartItemsList.innerHTML = totals.entries
      .map(function (item) {
        var w = item.wine;
        var vintageLabel = w.vintage ? ' • ' + UI.escapeHtml(w.vintage) : '';
        return (
          '<div class="bg-vinnero-surface border border-vinnero-sand rounded-2xl p-3.5 flex items-center justify-between gap-3">' +
            '<div class="min-w-0 flex-1">' +
              '<p class="text-sm font-semibold text-vinnero-ink leading-snug truncate">' +
                UI.escapeHtml(w.name) +
              '</p>' +
              '<p class="text-[11px] text-vinnero-muted mt-0.5">' +
                UI.escapeHtml(w.type) +
                vintageLabel +
                ' • ' +
                UI.escapeHtml(UI.formatBRL(item.unitPrice)) +
              '</p>' +
            '</div>' +
            '<div class="flex items-center gap-2 shrink-0">' +
              '<button type="button" data-cart-dec="' + UI.escapeHtml(w.id) + '" class="w-7 h-7 rounded-lg border border-vinnero-sand bg-vinnero-alabaster text-vinnero-ink hover:border-vinnero-wine text-sm font-semibold flex items-center justify-center transition" aria-label="Remover 1 garrafa">−</button>' +
              '<span class="w-5 text-center text-xs font-bold text-vinnero-ink">' + item.qty + '</span>' +
              '<button type="button" data-cart-inc="' + UI.escapeHtml(w.id) + '" class="w-7 h-7 rounded-lg bg-vinnero-wine text-white hover:bg-vinnero-wineDark text-sm font-semibold flex items-center justify-center transition" aria-label="Adicionar 1 garrafa">+</button>' +
            '</div>' +
          '</div>'
        );
      })
      .join('');

    els.cartBottleSummary.textContent =
      totals.totalBottles === 1 ? '1 garrafa selecionada' : totals.totalBottles + ' garrafas selecionadas';
    els.cartTotalValue.textContent = UI.formatBRL(totals.totalAmount);
  }

  function sendWhatsAppOrder() {
    var totals = getCartTotals();
    if (totals.totalBottles === 0) return;

    var customerName = (els.customerNameInput.value || '').trim();
    var customerCity = (els.customerCityInput.value || '').trim();

    if (!customerName) {
      UI.showToast('Informe seu nome para enviar o pedido.');
      els.customerNameInput.focus();
      return;
    }
    if (!customerCity) {
      UI.showToast('Informe sua cidade/bairro para enviar o pedido.');
      els.customerCityInput.focus();
      return;
    }

    var phone = UI.sanitizePhone(state.winery.whatsapp_sales);
    if (!phone) {
      UI.showToast('WhatsApp de vendas não configurado para esta vinícola.');
      return;
    }

    try {
      localStorage.setItem('vinnero_customer_name', customerName);
      localStorage.setItem('vinnero_customer_city', customerCity);
    } catch (e) {}

    var lines = totals.entries.map(function (item) {
      var w = item.wine;
      var vintagePart = w.vintage ? ' (' + w.vintage + ')' : '';
      return '- ' + item.qty + 'x ' + w.name + vintagePart + ' — ' + UI.formatBRL(item.lineTotal);
    });

    var message =
      'Olá, ' + state.winery.name + '! Vim pela Vinnero e gostaria de fazer um pedido:\n\n' +
      lines.join('\n') +
      '\n\nTotal estimado: ' + UI.formatBRL(totals.totalAmount) +
      '\nNome: ' + customerName +
      '\nCidade/Bairro: ' + customerCity;

    var waUrl = UI.buildWhatsAppUrl(phone, message);
    window.open(waUrl, '_blank', 'noopener,noreferrer');
  }

  /* ==================== CABEÇALHO & ABAS ==================== */
  function renderHeader() {
    var w = state.winery;
    var paid = isPaid();
    var region = getRegionInfo();

    document.title = w.name + ' — Vinnero Vinícolas';

    els.coverImg.src = UI.isValidHttpUrl(w.cover_url) ? w.cover_url : UI.getFallbackCoverSvg(w.name);
    els.coverImg.alt = 'Capa de ' + w.name;

    els.logoImg.src = UI.isValidHttpUrl(w.logo_url) ? w.logo_url : UI.getFallbackLogoSvg(w.name);
    els.logoImg.alt = 'Logo de ' + w.name;

    els.founderBadge.classList.toggle('hidden', !w.is_founder);
    els.directSaleHeaderBadge.classList.toggle('hidden', !paid);

    if (w.profile_type && w.profile_type.trim()) {
      els.profileTypeBadge.textContent = w.profile_type.trim();
      els.profileTypeBadge.classList.remove('hidden');
    } else {
      els.profileTypeBadge.classList.add('hidden');
    }

    els.locationLine.textContent =
      (region.name ? region.name + ' • ' : '') + w.city + ', ' + w.state;
    els.nameHeading.textContent = w.name;

    // Links sutis de Ecossistema Vinnero (apenas se preenchidos)
    var hasDomain = UI.isValidHttpUrl(w.custom_domain);
    var hasRestUrl = UI.isValidHttpUrl(w.own_restaurant_url);

    if (hasDomain) {
      els.customDomainBtn.href = w.custom_domain;
      els.customDomainBtn.classList.remove('hidden');
    } else {
      els.customDomainBtn.classList.add('hidden');
    }

    if (hasRestUrl) {
      els.ownRestaurantHeaderBtn.href = w.own_restaurant_url;
      els.ownRestaurantHeaderBtn.classList.remove('hidden');
    } else {
      els.ownRestaurantHeaderBtn.classList.add('hidden');
    }

    els.ecosystemLinksRow.classList.toggle('hidden', !hasDomain && !hasRestUrl);

    // Aba B2B oculta para plano free
    els.tabBtns.b2b.classList.toggle('hidden', !paid);
    els.freePlanCatalogNote.classList.toggle('hidden', paid);
  }

  function setActiveTab(tab) {
    if (tab === 'b2b' && !isPaid()) tab = 'wines';
    state.activeTab = tab;

    ['wines', 'tourism', 'history', 'b2b'].forEach(function (key) {
      var btn = els.tabBtns[key];
      var panel = els.tabPanels[key];
      if (!btn || !panel) return;
      var active = key === tab;
      btn.className = active
        ? 'px-3.5 sm:px-4 py-3 text-xs sm:text-sm font-semibold border-b-2 border-vinnero-wine text-vinnero-wine whitespace-nowrap transition'
        : 'px-3.5 sm:px-4 py-3 text-xs sm:text-sm font-medium border-b-2 border-transparent text-vinnero-muted hover:text-vinnero-ink whitespace-nowrap transition';
      if (key === 'b2b' && !isPaid()) {
        btn.classList.add('hidden');
      }
      panel.classList.toggle('hidden', !active);
    });
  }

  /* ==================== ABA 1: VINHOS (MODO LISTA PADRÃO / MODO CARD) ==================== */
  function renderGrapesStrip() {
    var grapes = getWineryGrapesList();
    if (grapes.length === 0) {
      els.wineryGrapesStrip.classList.add('hidden');
      return;
    }
    els.wineryGrapesList.innerHTML = grapes
      .map(function (g) {
        return (
          '<span class="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-vinnero-alabaster text-vinnero-ink border border-vinnero-sand">' +
          UI.escapeHtml(g) +
          '</span>'
        );
      })
      .join('');
    els.wineryGrapesStrip.classList.remove('hidden');
  }

  function setViewMode(mode) {
    state.viewMode = mode === 'card' ? 'card' : 'list';
    if (state.viewMode === 'list') {
      els.viewModeListBtn.className =
        'inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-vinnero-surface text-vinnero-wine shadow-sm transition';
      els.viewModeCardBtn.className =
        'inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-medium text-vinnero-muted hover:text-vinnero-ink transition';
    } else {
      els.viewModeCardBtn.className =
        'inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-vinnero-surface text-vinnero-wine shadow-sm transition';
      els.viewModeListBtn.className =
        'inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-medium text-vinnero-muted hover:text-vinnero-ink transition';
    }
    renderWines();
  }

  function renderWineTypeFilters() {
    var visibleWines = getVisibleWinesForPlan();
    var counts = { all: visibleWines.length };
    visibleWines.forEach(function (w) {
      counts[w.type] = (counts[w.type] || 0) + 1;
    });

    var availableTypes = WINE_TYPES.filter(function (t) {
      return counts[t] > 0;
    });

    var pills = [{ key: 'all', label: 'Todos' }].concat(
      availableTypes.map(function (t) {
        return { key: t, label: t };
      })
    );

    els.wineTypeFilters.innerHTML = pills
      .map(function (p) {
        var active = state.selectedType === p.key;
        var cls = active
          ? 'bg-vinnero-wine text-vinnero-alabaster border-vinnero-wine font-semibold'
          : 'bg-vinnero-surface text-vinnero-muted border-vinnero-sand hover:border-vinnero-sandDark hover:text-vinnero-ink font-medium';
        return (
          '<button type="button" data-wine-type="' +
          UI.escapeHtml(p.key) +
          '" class="px-3 py-1.5 rounded-full text-xs border whitespace-nowrap transition ' +
          cls +
          '">' +
          UI.escapeHtml(p.label) +
          '</button>'
        );
      })
      .join('');
  }

  function renderPurchaseControl(wine, compact) {
    var paid = isPaid();
    if (!wine.in_stock) {
      return (
        '<span class="inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-semibold uppercase tracking-wide bg-vinnero-sandLight text-vinnero-muted border border-vinnero-sand">' +
          'Esgotado' +
        '</span>'
      );
    }
    if (!paid) return '';

    var qty = state.cart[wine.id] || 0;
    if (qty > 0) {
      return (
        '<div class="inline-flex items-center gap-1.5 bg-vinnero-alabaster border border-vinnero-sand rounded-xl p-0.5">' +
          '<button type="button" data-cart-dec="' + UI.escapeHtml(wine.id) + '" class="w-7 h-7 rounded-lg text-vinnero-wine hover:bg-vinnero-sandLight font-bold text-sm flex items-center justify-center transition" aria-label="Diminuir quantidade">−</button>' +
          '<span class="min-w-[18px] text-center text-xs font-bold text-vinnero-ink">' + qty + '</span>' +
          '<button type="button" data-cart-inc="' + UI.escapeHtml(wine.id) + '" class="w-7 h-7 rounded-lg bg-vinnero-wine text-white hover:bg-vinnero-wineDark font-bold text-sm flex items-center justify-center transition" aria-label="Aumentar quantidade">+</button>' +
        '</div>'
      );
    }

    return (
      '<button type="button" data-cart-inc="' + UI.escapeHtml(wine.id) + '" class="' +
      (compact ? 'w-9 h-9 rounded-xl' : 'h-9 px-3.5 rounded-xl gap-1.5') +
      ' inline-flex items-center justify-center bg-vinnero-wine hover:bg-vinnero-wineDark text-white text-xs font-semibold shadow-sm transition active:scale-95" aria-label="Adicionar ' +
      UI.escapeHtml(wine.name) +
      ' ao pedido">' +
        '<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>' +
        (compact ? '' : '<span>Adicionar</span>') +
      '</button>'
    );
  }

  function renderListMode(wines) {
    var paid = isPaid();
    return (
      '<div class="bg-vinnero-surface border border-vinnero-sand rounded-2xl divide-y divide-vinnero-sand/75 overflow-hidden shadow-sm">' +
      wines
        .map(function (wine) {
          var muted = !wine.in_stock ? 'opacity-65' : '';
          var vintageHtml = wine.vintage
            ? '<span class="text-xs font-normal text-vinnero-muted ml-1.5">' + UI.escapeHtml(wine.vintage) + '</span>'
            : '';
          var priceHtml =
            paid && wine.price !== null && wine.price !== undefined
              ? '<span class="text-sm font-bold text-vinnero-wine whitespace-nowrap">' +
                UI.escapeHtml(UI.formatBRL(wine.price)) +
                '</span>'
              : '';
          var notesPreview = wine.tasting_notes
            ? '<p class="text-xs text-vinnero-muted/90 mt-1 line-clamp-1">' +
              UI.escapeHtml(wine.tasting_notes) +
              '</p>'
            : '';

          return (
            '<article class="px-4 sm:px-5 py-3.5 sm:py-4 flex items-center justify-between gap-3 sm:gap-4 hover:bg-vinnero-alabaster/65 transition ' +
            muted +
            '">' +
              '<button type="button" data-open-wine="' + UI.escapeHtml(wine.id) + '" class="min-w-0 flex-1 text-left focus:outline-none">' +
                '<div class="flex items-center gap-2 text-[11px] text-vinnero-muted">' +
                  '<span class="w-2 h-2 rounded-full shrink-0 ' + UI.wineTypeDotClass(wine.type) + '"></span>' +
                  '<span class="font-medium text-vinnero-moss">' + UI.escapeHtml(wine.type) + '</span>' +
                  '<span aria-hidden="true">•</span>' +
                  '<span class="truncate">' + UI.escapeHtml(wine.grape) + '</span>' +
                '</div>' +
                '<h3 class="text-sm sm:text-[15px] font-semibold text-vinnero-ink leading-snug mt-0.5">' +
                  UI.escapeHtml(wine.name) +
                  vintageHtml +
                '</h3>' +
                notesPreview +
              '</button>' +
              '<div class="flex items-center gap-3 shrink-0">' +
                priceHtml +
                renderPurchaseControl(wine, true) +
              '</div>' +
            '</article>'
          );
        })
        .join('') +
      '</div>'
    );
  }

  function renderCardMode(wines) {
    var paid = isPaid();
    return (
      '<div class="grid grid-cols-1 sm:grid-cols-2 gap-4">' +
      wines
        .map(function (wine) {
          var muted = !wine.in_stock ? 'opacity-70' : '';
          var imgSrc = UI.isValidHttpUrl(wine.image_url)
            ? wine.image_url
            : UI.getFallbackWineSvg(wine.type);
          var vintageHtml = wine.vintage
            ? '<span class="text-xs text-vinnero-muted font-normal ml-1">' + UI.escapeHtml(wine.vintage) + '</span>'
            : '';
          var priceHtml =
            paid && wine.price !== null && wine.price !== undefined
              ? '<span class="text-base font-bold text-vinnero-wine">' +
                UI.escapeHtml(UI.formatBRL(wine.price)) +
                '</span>'
              : '<span></span>';

          return (
            '<article class="bg-vinnero-surface border border-vinnero-sand rounded-2xl overflow-hidden shadow-sm flex flex-col ' +
            muted +
            '">' +
              '<button type="button" data-open-wine="' + UI.escapeHtml(wine.id) + '" class="relative h-48 bg-vinnero-sandLight overflow-hidden block w-full text-left">' +
                '<img src="' + UI.escapeHtml(imgSrc) + '" alt="' + UI.escapeHtml(wine.name) + '" loading="lazy" class="w-full h-full object-cover">' +
                '<span class="absolute top-3 left-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium bg-vinnero-alabaster/95 text-vinnero-ink border border-vinnero-sand">' +
                  '<span class="w-2 h-2 rounded-full ' + UI.wineTypeDotClass(wine.type) + '"></span>' +
                  UI.escapeHtml(wine.type) +
                '</span>' +
              '</button>' +
              '<div class="p-4 flex-1 flex flex-col justify-between">' +
                '<button type="button" data-open-wine="' + UI.escapeHtml(wine.id) + '" class="text-left focus:outline-none">' +
                  '<p class="text-[11px] font-medium text-vinnero-moss">' + UI.escapeHtml(wine.grape) + '</p>' +
                  '<h3 class="font-editorial text-base font-semibold text-vinnero-wine mt-0.5 leading-snug">' +
                    UI.escapeHtml(wine.name) +
                    vintageHtml +
                  '</h3>' +
                  (wine.tasting_notes
                    ? '<p class="text-xs text-vinnero-muted mt-1.5 leading-relaxed line-clamp-2">' +
                      UI.escapeHtml(wine.tasting_notes) +
                      '</p>'
                    : '') +
                '</button>' +
                '<div class="mt-4 pt-3 border-t border-vinnero-sand/70 flex items-center justify-between gap-2">' +
                  priceHtml +
                  renderPurchaseControl(wine, false) +
                '</div>' +
              '</div>' +
            '</article>'
          );
        })
        .join('') +
      '</div>'
    );
  }

  function renderWines() {
    var visible = getVisibleWinesForPlan();
    var filtered =
      state.selectedType === 'all'
        ? visible
        : visible.filter(function (w) {
            return w.type === state.selectedType;
          });

    els.wineCountHint.textContent =
      filtered.length === 1 ? '1 rótulo' : filtered.length + ' rótulos';

    if (filtered.length === 0) {
      els.winesContainer.innerHTML = '';
      els.winesEmpty.classList.remove('hidden');
      return;
    }

    els.winesEmpty.classList.add('hidden');
    els.winesContainer.innerHTML =
      state.viewMode === 'card' ? renderCardMode(filtered) : renderListMode(filtered);
  }

  /* ==================== MODAL DE DETALHE DO RÓTULO ==================== */
  function openWineDetail(wineId) {
    var wine = getVisibleWinesForPlan().find(function (w) { return w.id === wineId; });
    if (!wine) return;
    var paid = isPaid();
    var imgSrc = UI.isValidHttpUrl(wine.image_url)
      ? wine.image_url
      : UI.getFallbackWineSvg(wine.type);

    var priceBlock =
      paid && wine.price !== null && wine.price !== undefined
        ? '<span class="text-xl font-bold text-vinnero-wine">' + UI.escapeHtml(UI.formatBRL(wine.price)) + '</span>'
        : '';

    els.wineDetailBody.innerHTML =
      '<div class="relative h-56 bg-vinnero-sandLight overflow-hidden">' +
        '<img src="' + UI.escapeHtml(imgSrc) + '" alt="' + UI.escapeHtml(wine.name) + '" class="w-full h-full object-cover">' +
        '<button type="button" id="closeWineDetailBtn" class="absolute top-3.5 right-3.5 w-9 h-9 rounded-full bg-vinnero-alabaster/95 text-vinnero-ink border border-vinnero-sand flex items-center justify-center shadow-sm" aria-label="Fechar detalhe">' +
          '<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>' +
        '</button>' +
      '</div>' +
      '<div class="p-5 sm:p-6 space-y-4">' +
        '<div>' +
          '<div class="flex items-center gap-2 text-xs text-vinnero-moss font-medium">' +
            '<span class="w-2 h-2 rounded-full ' + UI.wineTypeDotClass(wine.type) + '"></span>' +
            '<span>' + UI.escapeHtml(wine.type) + '</span>' +
            '<span>•</span>' +
            '<span>' + UI.escapeHtml(wine.grape) + '</span>' +
            (wine.vintage ? '<span>•</span><span>Safra ' + UI.escapeHtml(wine.vintage) + '</span>' : '') +
          '</div>' +
          '<h3 id="wineDetailTitle" class="font-editorial text-xl font-semibold text-vinnero-wine mt-1">' +
            UI.escapeHtml(wine.name) +
          '</h3>' +
        '</div>' +
        (wine.tasting_notes
          ? '<div class="bg-vinnero-surface border border-vinnero-sand rounded-2xl p-4">' +
              '<p class="text-[11px] uppercase tracking-[0.16em] text-vinnero-moss font-semibold mb-1">Notas de degustação</p>' +
              '<p class="text-sm text-vinnero-ink/90 leading-relaxed">' + UI.escapeHtml(wine.tasting_notes) + '</p>' +
            '</div>'
          : '') +
        (paid || !wine.in_stock
          ? '<div class="pt-2 flex items-center justify-between gap-3">' +
              priceBlock +
              renderPurchaseControl(wine, false) +
            '</div>'
          : '') +
      '</div>';

    els.wineDetailModal.classList.remove('hidden');
    document.body.style.overflow = 'hidden';

    var closeBtn = document.getElementById('closeWineDetailBtn');
    if (closeBtn) closeBtn.addEventListener('click', closeWineDetail);
  }

  function closeWineDetail() {
    els.wineDetailModal.classList.add('hidden');
    document.body.style.overflow = '';
  }

  /* ==================== ABA 2: ENOTURISMO & VISITAÇÃO (CHECKLIST 4 BLOCOS) ==================== */
  function renderStatusPill(status) {
    // status: 'yes' | 'no' | 'reservation'
    if (status === 'reservation') {
      return (
        '<span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-vinnero-terracottaSoft text-vinnero-terracotta border border-vinnero-terracotta/25">' +
          '<svg class="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>' +
          '<span>Sob reserva</span>' +
        '</span>'
      );
    }
    if (status === 'yes') {
      return (
        '<span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-vinnero-mossSoft text-vinnero-moss border border-vinnero-moss/20">' +
          '<svg class="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>' +
          '<span>Sim</span>' +
        '</span>'
      );
    }
    return (
      '<span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-vinnero-sandLight text-vinnero-muted border border-vinnero-sand">' +
        '<svg class="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>' +
        '<span>Não</span>' +
      '</span>'
    );
  }

  function renderChecklistRow(label, status) {
    return (
      '<div class="flex items-center justify-between gap-3 py-2.5 border-b border-vinnero-sand/60 last:border-b-0">' +
        '<span class="text-xs sm:text-sm text-vinnero-ink">' + UI.escapeHtml(label) + '</span>' +
        renderStatusPill(status) +
      '</div>'
    );
  }

  function renderTourism() {
    var w = state.winery;
    var paid = isPaid();
    var exp = getExperienceDetails();
    var region = getRegionInfo();

    var reservationStatus = !exp.open_for_visits
      ? 'no'
      : exp.requires_reservation
      ? 'reservation'
      : 'no';

    // Cabeçalho de localização (exibido em todos os planos)
    var locationHeader =
      '<div class="bg-vinnero-surface border border-vinnero-sand rounded-2xl p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">' +
        '<div>' +
          '<p class="text-[11px] uppercase tracking-[0.18em] text-vinnero-moss font-semibold">Localização</p>' +
          '<h2 class="font-editorial text-xl font-semibold text-vinnero-wine mt-0.5">' +
            UI.escapeHtml(w.city) + ', ' + UI.escapeHtml(w.state) +
          '</h2>' +
          '<p class="text-xs sm:text-sm text-vinnero-muted mt-0.5">' +
            UI.escapeHtml(region.name) +
          '</p>' +
        '</div>' +
        (exp.open_for_visits
          ? '<span class="inline-flex items-center self-start sm:self-center px-3 py-1 rounded-full text-xs font-semibold bg-vinnero-mossSoft text-vinnero-moss border border-vinnero-moss/20">Aberta para visitação</span>'
          : '<span class="inline-flex items-center self-start sm:self-center px-3 py-1 rounded-full text-xs font-medium bg-vinnero-sandLight text-vinnero-muted border border-vinnero-sand">Fechada para visitação</span>') +
      '</div>';

    // Bloco 1: Visitação
    var blockVisitation =
      '<div class="bg-vinnero-surface border border-vinnero-sand rounded-2xl p-5 shadow-sm">' +
        '<div class="flex items-center gap-2 mb-3">' +
          '<span class="w-7 h-7 rounded-lg bg-vinnero-mossSoft text-vinnero-moss flex items-center justify-center">' +
            '<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M8 22h8"/><path d="M7 10h10"/><path d="M12 15v7"/><path d="M12 15a5 5 0 0 0 5-5c0-2-.5-4-2-8H9c-1.5 4-2 6-2 8a5 5 0 0 0 5 5Z"/></svg>' +
          '</span>' +
          '<h3 class="font-editorial text-base font-semibold text-vinnero-wine">Visitação</h3>' +
        '</div>' +
        '<div>' +
          renderChecklistRow('Aberta ao público', exp.open_for_visits ? 'yes' : 'no') +
          renderChecklistRow('Agendamento / Reserva', reservationStatus) +
          renderChecklistRow('Oferece degustação', exp.has_tasting ? 'yes' : 'no') +
        '</div>' +
      '</div>';

    // Bloco 2: Gastronomia
    var restaurantCardBtn =
      paid && UI.isValidHttpUrl(w.own_restaurant_url)
        ? '<div class="mt-3 pt-3 border-t border-vinnero-sand/60">' +
            '<a href="' + UI.escapeHtml(w.own_restaurant_url) + '" target="_blank" rel="noopener noreferrer" class="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-vinnero-wineSoft hover:bg-vinnero-wine text-vinnero-wine hover:text-white border border-vinnero-wine/20 text-xs font-semibold transition">' +
              '<span>Ver carta de vinhos do restaurante</span>' +
              '<svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17 17 7"/><path d="M7 7h10v10"/></svg>' +
            '</a>' +
          '</div>'
        : '';

    var blockGastronomy =
      '<div class="bg-vinnero-surface border border-vinnero-sand rounded-2xl p-5 shadow-sm flex flex-col justify-between">' +
        '<div>' +
          '<div class="flex items-center gap-2 mb-3">' +
            '<span class="w-7 h-7 rounded-lg bg-vinnero-wineSoft text-vinnero-wine flex items-center justify-center">' +
              '<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2v0a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/></svg>' +
            '</span>' +
            '<h3 class="font-editorial text-base font-semibold text-vinnero-wine">Gastronomia</h3>' +
          '</div>' +
          renderChecklistRow('Almoço / Restaurante no local', exp.has_restaurant_lunch ? 'yes' : 'no') +
        '</div>' +
        restaurantCardBtn +
      '</div>';

    // Bloco 3: Loja & Compras no Local
    var blockStore =
      '<div class="bg-vinnero-surface border border-vinnero-sand rounded-2xl p-5 shadow-sm">' +
        '<div class="flex items-center gap-2 mb-3">' +
          '<span class="w-7 h-7 rounded-lg bg-vinnero-terracottaSoft text-vinnero-terracotta flex items-center justify-center">' +
            '<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>' +
          '</span>' +
          '<h3 class="font-editorial text-base font-semibold text-vinnero-wine">Loja &amp; Compras no Local</h3>' +
        '</div>' +
        '<div>' +
          renderChecklistRow('Venda presencial', exp.direct_sales_onsite ? 'yes' : 'no') +
          renderChecklistRow('Loja física', exp.has_physical_store ? 'yes' : 'no') +
          renderChecklistRow('Souvenirs & acessórios', exp.has_souvenirs ? 'yes' : 'no') +
        '</div>' +
      '</div>';

    // Bloco 4: Hospedagem & Apoio
    var blockStay =
      '<div class="bg-vinnero-surface border border-vinnero-sand rounded-2xl p-5 shadow-sm">' +
        '<div class="flex items-center gap-2 mb-3">' +
          '<span class="w-7 h-7 rounded-lg bg-vinnero-sandLight text-vinnero-moss flex items-center justify-center">' +
            '<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 20v-8a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v8"/><path d="M4 10V6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v4"/><path d="M12 4v6"/><path d="M2 18h20"/></svg>' +
          '</span>' +
          '<h3 class="font-editorial text-base font-semibold text-vinnero-wine">Hospedagem &amp; Apoio</h3>' +
        '</div>' +
        '<div>' +
          renderChecklistRow('Hotel / pousada própria', exp.has_own_hotel ? 'yes' : 'no') +
          (w.nearest_city
            ? '<div class="py-2.5 border-b border-vinnero-sand/60">' +
                '<span class="text-[11px] uppercase tracking-wider text-vinnero-muted font-semibold block">Cidade mais próxima</span>' +
                '<span class="text-xs sm:text-sm font-medium text-vinnero-ink mt-0.5 block">' + UI.escapeHtml(w.nearest_city) + '</span>' +
              '</div>'
            : '') +
          (exp.recommended_stays
            ? '<div class="pt-2.5">' +
                '<span class="text-[11px] uppercase tracking-wider text-vinnero-muted font-semibold block">Indicações de hospedagem</span>' +
                '<p class="text-xs sm:text-sm text-vinnero-ink/90 mt-0.5 leading-relaxed">' + UI.escapeHtml(exp.recommended_stays) + '</p>' +
              '</div>'
            : '') +
        '</div>' +
      '</div>';

    // Bloco de horários + botões de ação (APENAS planos pagos: vitrine / ecossistema)
    var paidActionsBlock = '';
    if (paid) {
      var tourismPhone = UI.sanitizePhone(w.whatsapp_tourism || w.whatsapp_sales);
      var visitMsg = 'Olá, ' + w.name + '! Vim pela Vinnero e gostaria de agendar uma visita de enoturismo.';
      var visitWaUrl = tourismPhone ? UI.buildWhatsAppUrl(tourismPhone, visitMsg) : '';

      var scheduleBtn =
        exp.open_for_visits && visitWaUrl
          ? '<a href="' + UI.escapeHtml(visitWaUrl) + '" target="_blank" rel="noopener noreferrer" class="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-vinnero-moss hover:bg-vinnero-mossDark text-white text-xs sm:text-sm font-semibold shadow-sm transition">' +
              '<svg class="w-4 h-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91S17.5 2 12.04 2Zm5.78 13.99c-.24.68-1.41 1.3-1.95 1.38-.5.07-1.14.1-1.84-.12-.43-.14-.98-.32-1.69-.63-2.97-1.28-4.91-4.27-5.06-4.47-.15-.2-1.21-1.61-1.21-3.07s.77-2.18 1.04-2.48c.27-.3.6-.37.8-.37.2 0 .4 0 .57.01.18.01.43-.07.67.51.24.59.84 2.04.91 2.19.07.15.12.32.02.52-.1.2-.15.32-.3.5-.15.17-.31.39-.45.52-.15.15-.3.31-.13.61.17.3.77 1.27 1.65 2.06 1.14 1.01 2.09 1.33 2.39 1.48.3.15.47.12.65-.07.17-.2.75-.87.95-1.17.2-.3.4-.25.67-.15.27.1 1.73.82 2.03.97.3.15.5.22.57.35.07.12.07.72-.17 1.4Z"/></svg>' +
              '<span>Agendar visita no WhatsApp</span>' +
            '</a>'
          : '';

      var mapsBtn = UI.isValidHttpUrl(w.maps_url)
        ? '<a href="' + UI.escapeHtml(w.maps_url) + '" target="_blank" rel="noopener noreferrer" class="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-vinnero-sand bg-vinnero-alabaster hover:border-vinnero-moss text-vinnero-ink text-xs sm:text-sm font-semibold transition">' +
            '<svg class="w-4 h-4 text-vinnero-moss" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>' +
            '<span>Abrir no Google Maps</span>' +
          '</a>'
        : '';

      paidActionsBlock =
        '<div class="bg-vinnero-surface border border-vinnero-sand rounded-2xl p-5 shadow-sm space-y-4">' +
          '<div>' +
            '<p class="text-[11px] uppercase tracking-wider text-vinnero-muted font-semibold">Horários de atendimento</p>' +
            '<p class="text-sm font-medium text-vinnero-ink mt-1">' +
              UI.escapeHtml(w.tourism_hours || (exp.open_for_visits ? 'Consulte horários e disponibilidade pelo WhatsApp.' : 'Visitação indisponível no momento.')) +
            '</p>' +
          '</div>' +
          (scheduleBtn || mapsBtn
            ? '<div class="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">' +
                scheduleBtn +
                mapsBtn +
              '</div>'
            : '') +
        '</div>';
    }

    els.tourismContainer.innerHTML =
      '<div class="space-y-4">' +
        locationHeader +
        '<div class="grid grid-cols-1 md:grid-cols-2 gap-4">' +
          blockVisitation +
          blockGastronomy +
          blockStore +
          blockStay +
        '</div>' +
        paidActionsBlock +
      '</div>';
  }

  /* ==================== ABA 3: HISTÓRIA & TERROIR ==================== */
  function formatMultilineParagraphs(text) {
    return String(text || '')
      .trim()
      .split(/\n+/)
      .filter(function (p) { return p.trim().length > 0; })
      .map(function (p) {
        return '<p class="text-sm text-vinnero-ink/90 leading-relaxed">' + UI.escapeHtml(p.trim()) + '</p>';
      })
      .join('');
  }

  function renderHistory() {
    var w = state.winery;
    var region = getRegionInfo();

    var wineryBlock =
      '<article class="bg-vinnero-surface border border-vinnero-sand rounded-2xl p-5 sm:p-7 shadow-sm space-y-4">' +
        '<div>' +
          '<p class="text-[11px] uppercase tracking-[0.18em] text-vinnero-moss font-semibold">A Vinícola</p>' +
          '<h2 class="font-editorial text-xl sm:text-2xl font-semibold text-vinnero-wine mt-0.5">' +
            UI.escapeHtml(w.name) +
          '</h2>' +
        '</div>' +
        (w.bio && w.bio.trim()
          ? '<div class="space-y-3">' + formatMultilineParagraphs(w.bio) + '</div>'
          : '<p class="text-sm text-vinnero-muted">História da vinícola em atualização.</p>') +
        (w.location_notes && w.location_notes.trim()
          ? '<div class="mt-4 p-4 rounded-xl bg-vinnero-mossSoft/60 border border-vinnero-moss/20 flex items-start gap-3">' +
              '<svg class="w-4 h-4 text-vinnero-moss shrink-0 mt-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>' +
              '<div>' +
                '<p class="text-[11px] uppercase tracking-wider text-vinnero-moss font-semibold">Notas de localização &amp; vinhedos</p>' +
                '<p class="text-xs sm:text-sm text-vinnero-ink/90 mt-1 leading-relaxed">' + UI.escapeHtml(w.location_notes.trim()) + '</p>' +
              '</div>' +
            '</div>'
          : '') +
      '</article>';

    var regionBlock =
      '<article class="bg-vinnero-surface border border-vinnero-sand rounded-2xl p-5 sm:p-7 shadow-sm space-y-4">' +
        '<div>' +
          '<p class="text-[11px] uppercase tracking-[0.18em] text-vinnero-terracotta font-semibold">A Região</p>' +
          '<h2 class="font-editorial text-xl sm:text-2xl font-semibold text-vinnero-wine mt-0.5">' +
            UI.escapeHtml(region.name || 'Terroir Brasileiro') +
            (region.state ? ' <span class="text-base font-sans font-medium text-vinnero-muted">(' + UI.escapeHtml(region.state) + ')</span>' : '') +
          '</h2>' +
        '</div>' +
        (region.history && region.history.trim()
          ? '<div class="space-y-3">' + formatMultilineParagraphs(region.history) + '</div>'
          : '<p class="text-sm text-vinnero-muted">Região vitivinícola de ' + UI.escapeHtml(region.name || w.city) + '.</p>') +
      '</article>';

    els.historyContainer.innerHTML = '<div class="space-y-4">' + wineryBlock + regionBlock + '</div>';
  }

  /* ==================== ABA 4: PARA RESTAURANTES (B2B) ==================== */
  function renderB2B() {
    if (!isPaid()) {
      els.b2bContainer.innerHTML = '';
      return;
    }

    var reps = state.representatives || [];
    var headerHtml =
      '<div class="mb-4">' +
        '<p class="text-[11px] uppercase tracking-[0.18em] text-vinnero-moss font-semibold">Canal Comercial On-Trade</p>' +
        '<h2 class="font-editorial text-xl font-semibold text-vinnero-wine mt-0.5">Para Restaurantes, Wine Bars e Lojas</h2>' +
        '<p class="text-xs sm:text-sm text-vinnero-muted mt-1">Fale diretamente com o representante comercial responsável pela sua região para condições B2B e inclusão na carta.</p>' +
      '</div>';

    if (reps.length === 0) {
      els.b2bContainer.innerHTML =
        headerHtml +
        '<div class="bg-vinnero-surface border border-vinnero-sand rounded-2xl p-6 text-sm text-vinnero-muted">' +
          'Nenhum representante comercial cadastrado ainda.' +
        '</div>';
      return;
    }

    var cardsHtml = reps
      .map(function (rep) {
        var msg =
          'Olá, ' + rep.name + '! Vim pela Vinnero (área Para Restaurantes B2B) e gostaria de conversar sobre os rótulos da ' +
          state.winery.name + '.';
        var waUrl = UI.buildWhatsAppUrl(rep.whatsapp, msg);

        return (
          '<article class="bg-vinnero-surface border border-vinnero-sand rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">' +
            '<div class="space-y-1 min-w-0">' +
              '<p class="text-[11px] font-semibold text-vinnero-moss uppercase tracking-wider">' +
                UI.escapeHtml(rep.region_covered) +
              '</p>' +
              '<h3 class="text-base font-semibold text-vinnero-ink">' +
                UI.escapeHtml(rep.name) +
              '</h3>' +
              (rep.email
                ? '<p class="text-xs text-vinnero-muted truncate">' + UI.escapeHtml(rep.email) + '</p>'
                : '') +
            '</div>' +
            (waUrl
              ? '<a href="' + UI.escapeHtml(waUrl) + '" target="_blank" rel="noopener noreferrer" class="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-vinnero-moss hover:bg-vinnero-mossDark text-white text-xs font-semibold shrink-0 transition">' +
                  '<svg class="w-4 h-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91S17.5 2 12.04 2Zm5.78 13.99c-.24.68-1.41 1.3-1.95 1.38-.5.07-1.14.1-1.84-.12-.43-.14-.98-.32-1.69-.63-2.97-1.28-4.91-4.27-5.06-4.47-.15-.2-1.21-1.61-1.21-3.07s.77-2.18 1.04-2.48c.27-.3.6-.37.8-.37.2 0 .4 0 .57.01.18.01.43-.07.67.51.24.59.84 2.04.91 2.19.07.15.12.32.02.52-.1.2-.15.32-.3.5-.15.17-.31.39-.45.52-.15.15-.3.31-.13.61.17.3.77 1.27 1.65 2.06 1.14 1.01 2.09 1.33 2.39 1.48.3.15.47.12.65-.07.17-.2.75-.87.95-1.17.2-.3.4-.25.67-.15.27.1 1.73.82 2.03.97.3.15.5.22.57.35.07.12.07.72-.17 1.4Z"/></svg>' +
                  '<span>Falar no WhatsApp</span>' +
                '</a>'
              : '') +
          '</article>'
        );
      })
      .join('');

    els.b2bContainer.innerHTML = headerHtml + '<div class="space-y-3">' + cardsHtml + '</div>';
  }

  /* ==================== CARREGAMENTO DOS DADOS ==================== */
  async function loadWineryPage() {
    state.slug = resolveSlugFromUrl();
    if (!state.slug) {
      els.loading.classList.add('hidden');
      els.notFound.classList.remove('hidden');
      return;
    }

    try {
      var supabase = window.VinneroSupabase.getClient();

      var wineryRes = await supabase
        .from('wineries')
        .select('*, wine_regions(id, name, state, history)')
        .eq('slug', state.slug)
        .eq('is_active', true)
        .maybeSingle();

      if (wineryRes.error) throw wineryRes.error;
      if (!wineryRes.data) {
        els.loading.classList.add('hidden');
        els.notFound.classList.remove('hidden');
        return;
      }

      state.winery = wineryRes.data;

      var winesPromise = supabase
        .from('winery_wines')
        .select('*')
        .eq('winery_id', state.winery.id)
        .order('in_stock', { ascending: false })
        .order('created_at', { ascending: true });

      var repsPromise = isPaid()
        ? supabase
            .from('winery_representatives')
            .select('*')
            .eq('winery_id', state.winery.id)
            .order('created_at', { ascending: true })
        : Promise.resolve({ data: [], error: null });

      var results = await Promise.all([winesPromise, repsPromise]);
      if (results[0].error) throw results[0].error;
      if (results[1].error) throw results[1].error;

      state.wines = Array.isArray(results[0].data) ? results[0].data : [];
      state.representatives = Array.isArray(results[1].data) ? results[1].data : [];

      loadCart();
      renderHeader();
      renderGrapesStrip();
      renderWineTypeFilters();

      // Garante abertura SEMPRE travada no Modo Lista ('list') e aba Vinhos
      setViewMode('list');
      setActiveTab('wines');
      renderTourism();
      renderHistory();
      renderB2B();
      renderFloatingCart();

      els.loading.classList.add('hidden');
      els.content.classList.remove('hidden');
    } catch (err) {
      els.loading.classList.add('hidden');
      els.notFoundTitle.textContent = 'Erro ao carregar a vinícola';
      els.notFoundDesc.textContent = err && err.message ? err.message : 'Tente novamente em instantes.';
      els.notFound.classList.remove('hidden');
    }
  }

  /* ==================== EVENTOS ==================== */
  function bindEvents() {
    var dirUrl = UI.getDirectoryUrl();
    if (els.backLink) els.backLink.href = dirUrl;
    if (els.headerBrandLink) els.headerBrandLink.href = dirUrl;
    if (els.notFoundBackLink) els.notFoundBackLink.href = dirUrl;

    Object.keys(els.tabBtns).forEach(function (key) {
      els.tabBtns[key].addEventListener('click', function () {
        setActiveTab(key);
      });
    });

    els.viewModeListBtn.addEventListener('click', function () {
      setViewMode('list');
    });
    els.viewModeCardBtn.addEventListener('click', function () {
      setViewMode('card');
    });

    els.wineTypeFilters.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-wine-type]');
      if (!btn) return;
      state.selectedType = btn.getAttribute('data-wine-type') || 'all';
      renderWineTypeFilters();
      renderWines();
    });

    function handleCartOrDetailClick(e) {
      var incBtn = e.target.closest('[data-cart-inc]');
      if (incBtn) {
        e.stopPropagation();
        updateCartItem(incBtn.getAttribute('data-cart-inc'), 1);
        return;
      }
      var decBtn = e.target.closest('[data-cart-dec]');
      if (decBtn) {
        e.stopPropagation();
        updateCartItem(decBtn.getAttribute('data-cart-dec'), -1);
        return;
      }
      var openBtn = e.target.closest('[data-open-wine]');
      if (openBtn) {
        openWineDetail(openBtn.getAttribute('data-open-wine'));
      }
    }

    els.winesContainer.addEventListener('click', handleCartOrDetailClick);
    els.cartItemsList.addEventListener('click', handleCartOrDetailClick);
    els.wineDetailBody.addEventListener('click', function (e) {
      var incBtn = e.target.closest('[data-cart-inc]');
      if (incBtn) {
        var id = incBtn.getAttribute('data-cart-inc');
        updateCartItem(id, 1);
        openWineDetail(id);
        return;
      }
      var decBtn = e.target.closest('[data-cart-dec]');
      if (decBtn) {
        var decId = decBtn.getAttribute('data-cart-dec');
        updateCartItem(decId, -1);
        openWineDetail(decId);
      }
    });

    els.openCartDrawerBtn.addEventListener('click', openCartDrawer);
    els.closeCartDrawerBtn.addEventListener('click', closeCartDrawer);
    els.cartDrawerBackdrop.addEventListener('click', closeCartDrawer);
    els.clearCartBtn.addEventListener('click', clearCart);
    els.sendWhatsAppOrderBtn.addEventListener('click', sendWhatsAppOrder);
    els.wineDetailBackdrop.addEventListener('click', closeWineDetail);

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        if (!els.cartDrawer.classList.contains('hidden')) closeCartDrawer();
        if (!els.wineDetailModal.classList.contains('hidden')) closeWineDetail();
      }
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    cacheElements();
    bindEvents();
    loadWineryPage();
  });
})();
