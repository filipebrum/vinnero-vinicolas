/* ==========================================================================
   Vinnero Vinícolas — Lógica do Diretório Público (/vinicolas)
   ========================================================================== */

(function () {
  var UI = window.VinneroUI;
  var state = {
    wineries: [],
    search: '',
    locationFilter: '', // "state::RS" ou "region::RS::Vale dos Vinhedos"
    onlyVisits: false
  };

  var els = {};

  function cacheElements() {
    els.searchInput = document.getElementById('searchInput');
    els.regionSelect = document.getElementById('regionSelect');
    els.visitsToggle = document.getElementById('visitsToggle');
    els.resultsCount = document.getElementById('resultsCount');
    els.clearFiltersBtn = document.getElementById('clearFiltersBtn');
    els.skeleton = document.getElementById('directorySkeleton');
    els.grid = document.getElementById('wineriesGrid');
    els.empty = document.getElementById('directoryEmpty');
    els.error = document.getElementById('directoryError');
    els.errorDetail = document.getElementById('directoryErrorDetail');
    els.retryLoadBtn = document.getElementById('retryLoadBtn');
    els.emptyResetBtn = document.getElementById('emptyResetBtn');
    els.brandHomeLink = document.getElementById('brandHomeLink');
    els.adminPortalLink = document.getElementById('adminPortalLink');
    els.footerAdminLink = document.getElementById('footerAdminLink');
  }

  function getRegionLabel(winery) {
    if (winery && winery.wine_regions && winery.wine_regions.name) {
      return winery.wine_regions.name;
    }
    return (winery && winery.region) || '';
  }

  function isWineryOpenForVisits(winery) {
    var exp = winery && winery.experience_details;
    if (exp && typeof exp.open_for_visits === 'boolean') {
      return exp.open_for_visits;
    }
    return Boolean(winery && winery.accepts_visits);
  }

  function extractUniqueGrapes(winery) {
    var fromWinery = UI.parseGrapes(winery && winery.grapes);
    var wines = Array.isArray(winery && winery.winery_wines) ? winery.winery_wines : [];
    var fromWines = wines.map(function (w) { return (w && w.grape) || ''; });
    return UI.parseGrapes(fromWinery.concat(fromWines));
  }

  function planPriority(plan) {
    if (plan === 'ecossistema') return 0;
    if (plan === 'vitrine') return 1;
    return 2;
  }

  function populateLocationFilter(wineries) {
    var byState = {};
    wineries.forEach(function (w) {
      var st = (w.state || '').trim().toUpperCase();
      var reg = getRegionLabel(w).trim();
      if (!st) return;
      if (!byState[st]) byState[st] = {};
      if (reg) byState[st][reg] = true;
    });

    var states = Object.keys(byState).sort();
    var html = '<option value="">Todos os Estados e Regiões</option>';

    states.forEach(function (st) {
      var regions = Object.keys(byState[st]).sort();
      html += '<optgroup label="Estado: ' + UI.escapeHtml(st) + '">';
      html += '<option value="state::' + UI.escapeHtml(st) + '">Todo o estado (' + UI.escapeHtml(st) + ')</option>';
      regions.forEach(function (reg) {
        html +=
          '<option value="region::' +
          UI.escapeHtml(st) +
          '::' +
          UI.escapeHtml(reg) +
          '">' +
          UI.escapeHtml(reg) +
          ' (' +
          UI.escapeHtml(st) +
          ')</option>';
      });
      html += '</optgroup>';
    });

    els.regionSelect.innerHTML = html;
  }

  function filterWineries() {
    var q = UI.normalizeText(state.search);
    return state.wineries.filter(function (w) {
      if (state.onlyVisits && !isWineryOpenForVisits(w)) return false;

      var regionName = getRegionLabel(w);
      if (state.locationFilter) {
        var parts = state.locationFilter.split('::');
        if (parts[0] === 'state' && (w.state || '').toUpperCase() !== parts[1]) {
          return false;
        }
        if (
          parts[0] === 'region' &&
          ((w.state || '').toUpperCase() !== parts[1] || regionName !== parts[2])
        ) {
          return false;
        }
      }

      if (q) {
        var grapes = extractUniqueGrapes(w).join(' ');
        var haystack = UI.normalizeText(
          [w.name, w.city, regionName, w.state, w.profile_type, grapes].join(' ')
        );
        if (haystack.indexOf(q) === -1) return false;
      }

      return true;
    });
  }

  function renderWineryCard(w) {
    var isPaid = UI.isPaidPlan(w.plan);
    var isEcosystem = w.plan === 'ecossistema';
    var openVisits = isWineryOpenForVisits(w);
    var regionName = getRegionLabel(w);
    var url = UI.getWineryUrl(w.slug);
    var cover = UI.isValidHttpUrl(w.cover_url) ? w.cover_url : UI.getFallbackCoverSvg(w.name);
    var logo = UI.isValidHttpUrl(w.logo_url) ? w.logo_url : UI.getFallbackLogoSvg(w.name);
    var grapes = extractUniqueGrapes(w);
    var visibleGrapes = grapes.slice(0, 3);
    var extraGrapes = grapes.length > 3 ? grapes.length - 3 : 0;

    var cardClasses = isEcosystem
      ? 'v-card-ecossistema bg-vinnero-surface border rounded-2xl'
      : 'bg-vinnero-surface border border-vinnero-sand hover:border-vinnero-sandDark rounded-2xl shadow-sm hover:shadow-md';

    var badges = [];
    if (isEcosystem) {
      badges.push(
        '<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold tracking-wide bg-vinnero-terracotta text-white">Destaque</span>'
      );
    }
    if (isPaid) {
      badges.push(
        '<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-vinnero-wineSoft text-vinnero-wine border border-vinnero-wine/15">Venda direta</span>'
      );
    }
    if (openVisits) {
      badges.push(
        '<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-vinnero-mossSoft text-vinnero-moss">Visitação</span>'
      );
    }

    var founderTag = w.is_founder
      ? '<span class="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-vinnero-terracotta">• Vinícola Fundadora</span>'
      : '';

    var profileLine = w.profile_type
      ? '<p class="text-[11px] text-vinnero-muted/90 mt-1">' + UI.escapeHtml(w.profile_type) + '</p>'
      : '';

    var grapesHtml = '';
    if (visibleGrapes.length > 0) {
      grapesHtml =
        '<div class="mt-3 pt-3 border-t border-vinnero-sand/60 flex flex-wrap items-center gap-1.5">' +
        visibleGrapes
          .map(function (g) {
            return (
              '<span class="text-[11px] px-2 py-0.5 rounded-md bg-vinnero-alabaster text-vinnero-muted border border-vinnero-sand/80">' +
              UI.escapeHtml(g) +
              '</span>'
            );
          })
          .join('') +
        (extraGrapes > 0
          ? '<span class="text-[11px] text-vinnero-muted/80 pl-0.5">+' + extraGrapes + '</span>'
          : '') +
        '</div>';
    }

    return (
      '<a href="' +
      UI.escapeHtml(url) +
      '" data-winery-slug="' +
      UI.escapeHtml(w.slug) +
      '" class="group cursor-pointer flex flex-col overflow-hidden transition-all duration-200 ' +
      cardClasses +
      '">' +
        '<div class="relative h-44 bg-vinnero-sandLight overflow-hidden">' +
          '<img src="' +
          UI.escapeHtml(cover) +
          '" alt="' +
          UI.escapeHtml(w.name) +
          '" loading="lazy" class="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500">' +
          '<div class="absolute inset-0 bg-gradient-to-t from-black/45 via-black/5 to-transparent"></div>' +
          '<div class="absolute top-3 left-3 right-3 flex flex-wrap items-center gap-1.5">' +
            badges.join('') +
          '</div>' +
          '<div class="absolute bottom-3 left-3 w-11 h-11 rounded-xl bg-vinnero-surface/95 border border-vinnero-sand p-1 shadow-sm overflow-hidden flex items-center justify-center">' +
            '<img src="' +
            UI.escapeHtml(logo) +
            '" alt="Logo ' +
            UI.escapeHtml(w.name) +
            '" loading="lazy" class="w-full h-full object-cover rounded-lg">' +
          '</div>' +
        '</div>' +
        '<div class="p-4 flex-1 flex flex-col justify-between">' +
          '<div>' +
            '<div class="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-vinnero-moss font-medium">' +
              '<span>' +
              UI.escapeHtml(regionName) +
              '</span>' +
              founderTag +
            '</div>' +
            '<h2 class="font-editorial text-lg font-semibold text-vinnero-wine mt-1 leading-snug group-hover:text-vinnero-wineDark transition">' +
              UI.escapeHtml(w.name) +
            '</h2>' +
            '<p class="text-xs text-vinnero-muted mt-0.5 flex items-center gap-1">' +
              '<svg class="w-3.5 h-3.5 shrink-0 text-vinnero-muted/80" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>' +
              '<span>' +
              UI.escapeHtml(w.city) +
              ', ' +
              UI.escapeHtml(w.state) +
              '</span>' +
            '</p>' +
            profileLine +
          '</div>' +
          grapesHtml +
        '</div>' +
      '</a>'
    );
  }

  function render() {
    var filtered = filterWineries();
    var hasFilters = Boolean(state.search.trim() || state.locationFilter || state.onlyVisits);

    els.clearFiltersBtn.classList.toggle('hidden', !hasFilters);

    var count = filtered.length;
    els.resultsCount.textContent =
      count === 1 ? '1 vinícola encontrada' : count + ' vinícolas encontradas';

    if (count === 0) {
      els.grid.classList.add('hidden');
      els.empty.classList.remove('hidden');
      return;
    }

    els.empty.classList.add('hidden');
    els.grid.classList.remove('hidden');
    els.grid.innerHTML = filtered.map(renderWineryCard).join('');
  }

  async function loadWineries() {
    els.error.classList.add('hidden');
    els.empty.classList.add('hidden');
    els.grid.classList.add('hidden');
    els.skeleton.classList.remove('hidden');
    els.resultsCount.textContent = 'Carregando vinícolas...';

    try {
      var supabase = window.VinneroSupabase.getClient();
      var res = await supabase
        .from('wineries')
        .select('id, slug, name, state, region, city, bio, logo_url, cover_url, plan, is_founder, accepts_visits, is_active, profile_type, grapes, experience_details, wine_regions(name, state), winery_wines(id, grape, type)')
        .eq('is_active', true)
        .order('name', { ascending: true });

      if (res.error) throw res.error;

      var list = Array.isArray(res.data) ? res.data : [];
      // Ordenação editorial: Ecossistema primeiro, depois Vitrine, depois Free, alfabético em cada grupo
      list.sort(function (a, b) {
        var diff = planPriority(a.plan) - planPriority(b.plan);
        if (diff !== 0) return diff;
        if (a.is_founder !== b.is_founder) return a.is_founder ? -1 : 1;
        return String(a.name || '').localeCompare(String(b.name || ''), 'pt-BR');
      });

      state.wineries = list;
      populateLocationFilter(list);
      els.skeleton.classList.add('hidden');
      render();
    } catch (err) {
      els.skeleton.classList.add('hidden');
      els.resultsCount.textContent = 'Erro ao carregar';
      els.errorDetail.textContent = err && err.message ? err.message : 'Verifique sua conexão e tente novamente.';
      els.error.classList.remove('hidden');
    }
  }

  function resetFilters() {
    state.search = '';
    state.locationFilter = '';
    state.onlyVisits = false;
    els.searchInput.value = '';
    els.regionSelect.value = '';
    els.visitsToggle.checked = false;
    render();
  }

  function bindEvents() {
    els.searchInput.addEventListener('input', function (e) {
      state.search = e.target.value || '';
      render();
    });
    els.regionSelect.addEventListener('change', function (e) {
      state.locationFilter = e.target.value || '';
      render();
    });
    els.visitsToggle.addEventListener('change', function (e) {
      state.onlyVisits = Boolean(e.target.checked);
      render();
    });
    els.clearFiltersBtn.addEventListener('click', resetFilters);
    els.emptyResetBtn.addEventListener('click', resetFilters);
    els.retryLoadBtn.addEventListener('click', loadWineries);

    // Garantia explícita de navegação ao clicar no card da vinícola
    els.grid.addEventListener('click', function (e) {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
      var card = e.target.closest('a[data-winery-slug]');
      if (!card) return;
      var slug = card.getAttribute('data-winery-slug');
      if (!slug) return;
      e.preventDefault();
      window.location.assign(UI.getWineryUrl(slug));
    });

    if (els.brandHomeLink) els.brandHomeLink.href = UI.getDirectoryUrl();
    if (els.adminPortalLink) els.adminPortalLink.href = UI.getAdminUrl();
    if (els.footerAdminLink) els.footerAdminLink.href = UI.getAdminUrl();
  }

  document.addEventListener('DOMContentLoaded', function () {
    cacheElements();
    bindEvents();
    loadWineries();
  });
})();
