/* ==========================================================================
   Vinnero Vinícolas — Lógica do Painel Administrativo (/admin/vinicola)
   Suporta:
     * Login via Supabase Auth (e-mail e senha)
     * Modo Dono da Vinícola (auth.uid() = owner_id)
     * Modo Super Admin Vinnero ("chave na mão" via is_vinnero_super_admin)
     * Dashboard com plano atual, link copiável e atalhos
     * Perfil & Enoturismo com upload de logo/capa no bucket `winery-media`
     * Gestão de Rótulos com toggle rápido de in_stock e trava de 3 rótulos no plano free
     * CRUD de Representantes Comerciais (B2B)
   ========================================================================== */

(function () {
  var UI = window.VinneroUI;
  var FREE_PLAN_WINE_LIMIT = 3;

  var state = {
    user: null,
    isSuperAdmin: false,
    wineries: [],
    regions: [],
    currentWinery: null,
    wines: [],
    representatives: [],
    activeTab: 'dashboard',
    pendingDeleteAction: null
  };

  var els = {};

  function cacheElements() {
    els.adminBrandLink = document.getElementById('adminBrandLink');
    els.headerDirectoryLink = document.getElementById('headerDirectoryLink');
    els.signOutBtn = document.getElementById('signOutBtn');

    els.authCheckingView = document.getElementById('authCheckingView');
    els.loginView = document.getElementById('loginView');
    els.noWineryView = document.getElementById('noWineryView');
    els.noWineryEmail = document.getElementById('noWineryEmail');
    els.noWineryUid = document.getElementById('noWineryUid');
    els.adminAppView = document.getElementById('adminAppView');

    els.authHeading = document.getElementById('authHeading');
    els.authSubtitle = document.getElementById('authSubtitle');
    els.authTabLogin = document.getElementById('authTabLogin');
    els.authTabSignup = document.getElementById('authTabSignup');

    els.loginForm = document.getElementById('loginForm');
    els.loginEmail = document.getElementById('loginEmail');
    els.loginPassword = document.getElementById('loginPassword');
    els.loginErrorMsg = document.getElementById('loginErrorMsg');
    els.loginSubmitBtn = document.getElementById('loginSubmitBtn');

    els.signupForm = document.getElementById('signupForm');
    els.signupEmail = document.getElementById('signupEmail');
    els.signupPassword = document.getElementById('signupPassword');
    els.signupPasswordConfirm = document.getElementById('signupPasswordConfirm');
    els.signupErrorMsg = document.getElementById('signupErrorMsg');
    els.signupSuccessMsg = document.getElementById('signupSuccessMsg');
    els.signupSubmitBtn = document.getElementById('signupSubmitBtn');

    els.superAdminBar = document.getElementById('superAdminBar');
    els.superAdminWinerySelect = document.getElementById('superAdminWinerySelect');
    els.openNewWineryModalBtn = document.getElementById('openNewWineryModalBtn');

    els.tabBtns = {
      dashboard: document.getElementById('adminTabBtn_dashboard'),
      wines: document.getElementById('adminTabBtn_wines'),
      profile: document.getElementById('adminTabBtn_profile'),
      reps: document.getElementById('adminTabBtn_reps')
    };
    els.tabPanels = {
      dashboard: document.getElementById('adminPanel_dashboard'),
      wines: document.getElementById('adminPanel_wines'),
      profile: document.getElementById('adminPanel_profile'),
      reps: document.getElementById('adminPanel_reps')
    };

    // Dashboard
    els.dashLogoImg = document.getElementById('dashLogoImg');
    els.dashPlanBadge = document.getElementById('dashPlanBadge');
    els.dashFounderBadge = document.getElementById('dashFounderBadge');
    els.dashInactiveBadge = document.getElementById('dashInactiveBadge');
    els.dashWineryName = document.getElementById('dashWineryName');
    els.dashWineryLocation = document.getElementById('dashWineryLocation');
    els.dashOpenPublicBtn = document.getElementById('dashOpenPublicBtn');
    els.dashPublicUrlText = document.getElementById('dashPublicUrlText');
    els.copyPublicUrlBtn = document.getElementById('copyPublicUrlBtn');
    els.statTotalWines = document.getElementById('statTotalWines');
    els.statWinesQuotaHint = document.getElementById('statWinesQuotaHint');
    els.statInStockWines = document.getElementById('statInStockWines');
    els.statOutOfStockHint = document.getElementById('statOutOfStockHint');
    els.statTourismStatus = document.getElementById('statTourismStatus');
    els.statTourismHint = document.getElementById('statTourismHint');
    els.statRepsCount = document.getElementById('statRepsCount');
    els.statRepsHint = document.getElementById('statRepsHint');

    // Rótulos
    els.winesPanelSubtitle = document.getElementById('winesPanelSubtitle');
    els.openNewWineModalBtn = document.getElementById('openNewWineModalBtn');
    els.freeWineLimitBanner = document.getElementById('freeWineLimitBanner');
    els.adminWinesList = document.getElementById('adminWinesList');
    els.adminWinesEmpty = document.getElementById('adminWinesEmpty');

    // Perfil & Enoturismo
    els.profileForm = document.getElementById('profileForm');
    els.profileLogoPreview = document.getElementById('profileLogoPreview');
    els.profileLogoFile = document.getElementById('profileLogoFile');
    els.logoUploadStatus = document.getElementById('logoUploadStatus');
    els.profileLogoUrl = document.getElementById('profileLogoUrl');
    els.profileCoverPreview = document.getElementById('profileCoverPreview');
    els.profileCoverFile = document.getElementById('profileCoverFile');
    els.coverUploadStatus = document.getElementById('coverUploadStatus');
    els.profileCoverUrl = document.getElementById('profileCoverUrl');
    els.profileName = document.getElementById('profileName');
    els.profileSlug = document.getElementById('profileSlug');
    els.profileProfileType = document.getElementById('profileProfileType');
    els.profileState = document.getElementById('profileState');
    els.profileRegionId = document.getElementById('profileRegionId');
    els.openNewRegionModalBtn = document.getElementById('openNewRegionModalBtn');
    els.profileRegion = document.getElementById('profileRegion');
    els.selectedRegionHistoryPreview = document.getElementById('selectedRegionHistoryPreview');
    els.profileCity = document.getElementById('profileCity');
    els.profileWhatsappSales = document.getElementById('profileWhatsappSales');
    els.profileGrapes = document.getElementById('profileGrapes');
    els.profileNearestCity = document.getElementById('profileNearestCity');
    els.profileBio = document.getElementById('profileBio');
    els.profileLocationNotes = document.getElementById('profileLocationNotes');

    // Checklist Enoturismo (experience_details)
    els.expOpenForVisits = document.getElementById('expOpenForVisits');
    els.expRequiresReservation = document.getElementById('expRequiresReservation');
    els.expHasTasting = document.getElementById('expHasTasting');
    els.expHasRestaurantLunch = document.getElementById('expHasRestaurantLunch');
    els.expDirectSalesOnsite = document.getElementById('expDirectSalesOnsite');
    els.expHasPhysicalStore = document.getElementById('expHasPhysicalStore');
    els.expHasSouvenirs = document.getElementById('expHasSouvenirs');
    els.expHasOwnHotel = document.getElementById('expHasOwnHotel');
    els.expRecommendedStays = document.getElementById('expRecommendedStays');

    els.freeTourismNote = document.getElementById('freeTourismNote');
    els.profileWhatsappTourism = document.getElementById('profileWhatsappTourism');
    els.profileMapsUrl = document.getElementById('profileMapsUrl');
    els.profileTourismHours = document.getElementById('profileTourismHours');

    // Integração Ecossistema Vinnero
    els.profileCustomDomain = document.getElementById('profileCustomDomain');
    els.profileOwnRestaurantUrl = document.getElementById('profileOwnRestaurantUrl');

    els.superAdminProfileSection = document.getElementById('superAdminProfileSection');
    els.profilePlan = document.getElementById('profilePlan');
    els.profileOwnerId = document.getElementById('profileOwnerId');
    els.profileIsFounder = document.getElementById('profileIsFounder');
    els.profileIsActive = document.getElementById('profileIsActive');
    els.saveProfileBtn = document.getElementById('saveProfileBtn');

    // Representantes
    els.openNewRepModalBtn = document.getElementById('openNewRepModalBtn');
    els.freeRepsNote = document.getElementById('freeRepsNote');
    els.adminRepsList = document.getElementById('adminRepsList');
    els.adminRepsEmpty = document.getElementById('adminRepsEmpty');

    // Modal Rótulo
    els.wineModal = document.getElementById('wineModal');
    els.wineModalBackdrop = document.getElementById('wineModalBackdrop');
    els.wineModalTitle = document.getElementById('wineModalTitle');
    els.closeWineModalBtn = document.getElementById('closeWineModalBtn');
    els.cancelWineModalBtn = document.getElementById('cancelWineModalBtn');
    els.wineForm = document.getElementById('wineForm');
    els.wineIdInput = document.getElementById('wineIdInput');
    els.wineNameInput = document.getElementById('wineNameInput');
    els.wineTypeInput = document.getElementById('wineTypeInput');
    els.wineVintageInput = document.getElementById('wineVintageInput');
    els.wineGrapeInput = document.getElementById('wineGrapeInput');
    els.winePriceInput = document.getElementById('winePriceInput');
    els.wineNotesInput = document.getElementById('wineNotesInput');
    els.wineImagePreview = document.getElementById('wineImagePreview');
    els.wineImageFile = document.getElementById('wineImageFile');
    els.wineUploadStatus = document.getElementById('wineUploadStatus');
    els.wineImageUrlInput = document.getElementById('wineImageUrlInput');
    els.wineInStockInput = document.getElementById('wineInStockInput');
    els.saveWineBtn = document.getElementById('saveWineBtn');

    // Modal Representante
    els.repModal = document.getElementById('repModal');
    els.repModalBackdrop = document.getElementById('repModalBackdrop');
    els.repModalTitle = document.getElementById('repModalTitle');
    els.closeRepModalBtn = document.getElementById('closeRepModalBtn');
    els.cancelRepModalBtn = document.getElementById('cancelRepModalBtn');
    els.repForm = document.getElementById('repForm');
    els.repIdInput = document.getElementById('repIdInput');
    els.repNameInput = document.getElementById('repNameInput');
    els.repRegionInput = document.getElementById('repRegionInput');
    els.repWhatsappInput = document.getElementById('repWhatsappInput');
    els.repEmailInput = document.getElementById('repEmailInput');
    els.saveRepBtn = document.getElementById('saveRepBtn');

    // Modal Nova Vinícola (Super Admin)
    els.newWineryModal = document.getElementById('newWineryModal');
    els.newWineryBackdrop = document.getElementById('newWineryBackdrop');
    els.closeNewWineryBtn = document.getElementById('closeNewWineryBtn');
    els.cancelNewWineryBtn = document.getElementById('cancelNewWineryBtn');
    els.newWineryForm = document.getElementById('newWineryForm');
    els.newWineryName = document.getElementById('newWineryName');
    els.newWinerySlug = document.getElementById('newWinerySlug');
    els.newWineryState = document.getElementById('newWineryState');
    els.newWineryRegion = document.getElementById('newWineryRegion');
    els.newWineryCity = document.getElementById('newWineryCity');
    els.newWineryPlan = document.getElementById('newWineryPlan');
    els.newWineryFounder = document.getElementById('newWineryFounder');
    els.createWinerySubmitBtn = document.getElementById('createWinerySubmitBtn');

    // Modal Nova Região (wine_regions)
    els.newRegionModal = document.getElementById('newRegionModal');
    els.newRegionBackdrop = document.getElementById('newRegionBackdrop');
    els.closeNewRegionBtn = document.getElementById('closeNewRegionBtn');
    els.cancelNewRegionBtn = document.getElementById('cancelNewRegionBtn');
    els.newRegionForm = document.getElementById('newRegionForm');
    els.newRegionName = document.getElementById('newRegionName');
    els.newRegionState = document.getElementById('newRegionState');
    els.newRegionHistory = document.getElementById('newRegionHistory');
    els.createRegionSubmitBtn = document.getElementById('createRegionSubmitBtn');

    // Modal Confirmar Exclusão
    els.confirmDeleteModal = document.getElementById('confirmDeleteModal');
    els.confirmDeleteBackdrop = document.getElementById('confirmDeleteBackdrop');
    els.confirmDeleteTitle = document.getElementById('confirmDeleteTitle');
    els.confirmDeleteMessage = document.getElementById('confirmDeleteMessage');
    els.cancelDeleteBtn = document.getElementById('cancelDeleteBtn');
    els.confirmDeleteBtn = document.getElementById('confirmDeleteBtn');
  }

  function showScreen(screen) {
    els.authCheckingView.classList.toggle('hidden', screen !== 'checking');
    els.loginView.classList.toggle('hidden', screen !== 'login');
    els.noWineryView.classList.toggle('hidden', screen !== 'no_winery');
    els.adminAppView.classList.toggle('hidden', screen !== 'app');
    els.signOutBtn.classList.toggle('hidden', screen === 'login' || screen === 'checking');
  }

  function slugify(value) {
    return String(value || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }

  function isFreePlan() {
    return !state.currentWinery || state.currentWinery.plan === 'free';
  }

  function isFreeLimitReached() {
    return isFreePlan() && state.wines.length >= FREE_PLAN_WINE_LIMIT;
  }

  /* ==================== UPLOAD DE IMAGEM NO SUPABASE STORAGE ==================== */
  function optimizeImageToBlob(file, maxWidth, maxHeight, quality) {
    return new Promise(function (resolve, reject) {
      if (file.type === 'image/svg+xml') {
        resolve({ blob: file, ext: 'svg', contentType: 'image/svg+xml' });
        return;
      }

      var img = new Image();
      var objectUrl = URL.createObjectURL(file);
      img.onload = function () {
        URL.revokeObjectURL(objectUrl);
        var w = img.width;
        var h = img.height;

        if (w > maxWidth || h > maxHeight) {
          var ratio = Math.min(maxWidth / w, maxHeight / h);
          w = Math.round(w * ratio);
          h = Math.round(h * ratio);
        }

        var canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        var ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);

        canvas.toBlob(
          function (blob) {
            if (!blob) {
              reject(new Error('Falha ao processar imagem.'));
              return;
            }
            resolve({ blob: blob, ext: 'jpg', contentType: 'image/jpeg' });
          },
          'image/jpeg',
          quality
        );
      };
      img.onerror = function () {
        URL.revokeObjectURL(objectUrl);
        reject(new Error('Arquivo de imagem inválido.'));
      };
      img.src = objectUrl;
    });
  }

  async function uploadToWineryStorage(file, subPath, maxWidth, maxHeight) {
    if (!state.currentWinery) throw new Error('Nenhuma vinícola selecionada.');
    var optimized = await optimizeImageToBlob(file, maxWidth, maxHeight, 0.82);
    var filePath = state.currentWinery.id + '/' + subPath + '-' + Date.now() + '.' + optimized.ext;
    var supabase = window.VinneroSupabase.getClient();
    var bucket = window.VinneroSupabase.STORAGE_BUCKET;

    var uploadRes = await supabase.storage.from(bucket).upload(filePath, optimized.blob, {
      contentType: optimized.contentType,
      upsert: true
    });
    if (uploadRes.error) throw uploadRes.error;

    var publicUrlRes = supabase.storage.from(bucket).getPublicUrl(filePath);
    if (!publicUrlRes || !publicUrlRes.data || !publicUrlRes.data.publicUrl) {
      throw new Error('Não foi possível obter a URL pública da imagem.');
    }
    return publicUrlRes.data.publicUrl;
  }

  /* ==================== AUTENTICAÇÃO & CARREGAMENTO ==================== */
  async function initSession() {
    showScreen('checking');
    try {
      var supabase = window.VinneroSupabase.getClient();
      var sessionRes = await supabase.auth.getSession();
      var session = sessionRes && sessionRes.data ? sessionRes.data.session : null;

      if (!session || !session.user) {
        state.user = null;
        showScreen('login');
        return;
      }

      state.user = session.user;
      await bootstrapAdminWorkspace();
    } catch (err) {
      showScreen('login');
      UI.showToast('Erro ao verificar sessão.');
    }
  }

  async function loadWineRegions() {
    var supabase = window.VinneroSupabase.getClient();
    var res = await supabase
      .from('wine_regions')
      .select('id, name, state, history')
      .order('name', { ascending: true });
    if (!res.error && Array.isArray(res.data)) {
      state.regions = res.data;
    }
  }

  function renderRegionsSelect(selectedId) {
    var html = '<option value="">Selecione uma região cadastrada...</option>';
    state.regions.forEach(function (r) {
      var label = r.name + (r.state ? ' (' + r.state + ')' : '');
      var sel = selectedId && r.id === selectedId ? ' selected' : '';
      html += '<option value="' + UI.escapeHtml(r.id) + '"' + sel + '>' + UI.escapeHtml(label) + '</option>';
    });
    els.profileRegionId.innerHTML = html;
    updateRegionHistoryPreview();
  }

  function updateRegionHistoryPreview() {
    var regionId = els.profileRegionId.value;
    var found = state.regions.find(function (r) { return r.id === regionId; });
    if (found && found.history && found.history.trim()) {
      els.selectedRegionHistoryPreview.textContent = found.history.trim();
      els.selectedRegionHistoryPreview.classList.remove('hidden');
    } else {
      els.selectedRegionHistoryPreview.textContent = '';
      els.selectedRegionHistoryPreview.classList.add('hidden');
    }
  }

  async function bootstrapAdminWorkspace(preferredWineryId) {
    var supabase = window.VinneroSupabase.getClient();

    // Verifica se o usuário é Super Admin Vinnero e carrega regiões em paralelo
    var initialResults = await Promise.all([
      supabase.rpc('is_vinnero_super_admin'),
      loadWineRegions()
    ]);
    var superRes = initialResults[0];
    state.isSuperAdmin = Boolean(!superRes.error && superRes.data === true);

    var query = supabase.from('wineries').select('*').order('name', { ascending: true });
    if (!state.isSuperAdmin) {
      query = query.eq('owner_id', state.user.id);
    }

    var wineriesRes = await query;
    if (wineriesRes.error) {
      UI.showToast('Erro ao carregar vinícolas: ' + wineriesRes.error.message);
      showScreen('login');
      return;
    }

    state.wineries = Array.isArray(wineriesRes.data) ? wineriesRes.data : [];

    if (state.wineries.length === 0) {
      if (state.isSuperAdmin) {
        // Super Admin sem nenhuma vinícola ainda: abre painel com barra para criar
        state.currentWinery = null;
        renderSuperAdminBar();
        showScreen('app');
        openNewWineryModal();
        return;
      }
      els.noWineryEmail.textContent = state.user.email || '';
      els.noWineryUid.textContent = state.user.id || '';
      showScreen('no_winery');
      return;
    }

    var target =
      (preferredWineryId &&
        state.wineries.find(function (w) { return w.id === preferredWineryId; })) ||
      state.wineries[0];

    renderSuperAdminBar();
    await selectWinery(target.id);
    showScreen('app');
  }

  function renderSuperAdminBar() {
    els.superAdminBar.classList.toggle('hidden', !state.isSuperAdmin);
    els.superAdminProfileSection.classList.toggle('hidden', !state.isSuperAdmin);
    if (!state.isSuperAdmin) return;

    els.superAdminWinerySelect.innerHTML = state.wineries
      .map(function (w) {
        var selected = state.currentWinery && state.currentWinery.id === w.id ? ' selected' : '';
        return (
          '<option value="' + UI.escapeHtml(w.id) + '" class="text-vinnero-ink"' + selected + '>' +
          UI.escapeHtml(w.name) + ' (' + UI.escapeHtml(w.plan) + ')' +
          '</option>'
        );
      })
      .join('');
  }

  async function selectWinery(wineryId) {
    var winery = state.wineries.find(function (w) { return w.id === wineryId; });
    if (!winery) return;
    state.currentWinery = winery;

    if (state.isSuperAdmin) {
      els.superAdminWinerySelect.value = winery.id;
    }

    var supabase = window.VinneroSupabase.getClient();
    var results = await Promise.all([
      supabase
        .from('winery_wines')
        .select('*')
        .eq('winery_id', winery.id)
        .order('created_at', { ascending: true }),
      supabase
        .from('winery_representatives')
        .select('*')
        .eq('winery_id', winery.id)
        .order('created_at', { ascending: true })
    ]);

    state.wines = Array.isArray(results[0].data) ? results[0].data : [];
    state.representatives = Array.isArray(results[1].data) ? results[1].data : [];

    renderDashboard();
    renderWinesList();
    populateProfileForm();
    renderRepsList();
  }

  /* ==================== NAVEGAÇÃO DE ABAS ==================== */
  function setAdminTab(tab) {
    state.activeTab = tab;
    ['dashboard', 'wines', 'profile', 'reps'].forEach(function (key) {
      var active = key === tab;
      els.tabBtns[key].className = active
        ? 'px-4 py-3 text-xs sm:text-sm font-semibold border-b-2 border-vinnero-wine text-vinnero-wine whitespace-nowrap transition'
        : 'px-4 py-3 text-xs sm:text-sm font-medium border-b-2 border-transparent text-vinnero-muted hover:text-vinnero-ink whitespace-nowrap transition';
      els.tabPanels[key].classList.toggle('hidden', !active);
    });
  }

  /* ==================== RENDERIZAÇÃO: DASHBOARD ==================== */
  function renderDashboard() {
    var w = state.currentWinery;
    if (!w) return;

    var paid = UI.isPaidPlan(w.plan);
    var logo = UI.isValidHttpUrl(w.logo_url) ? w.logo_url : UI.getFallbackLogoSvg(w.name);
    els.dashLogoImg.src = logo;
    els.dashLogoImg.alt = w.name;

    els.dashWineryName.textContent = w.name;
    els.dashWineryLocation.textContent = w.region + ' • ' + w.city + ', ' + w.state;

    // Badge do plano
    els.dashPlanBadge.textContent = UI.planLabel(w.plan);
    if (w.plan === 'ecossistema') {
      els.dashPlanBadge.className =
        'inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-vinnero-terracotta text-white';
    } else if (w.plan === 'vitrine') {
      els.dashPlanBadge.className =
        'inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-vinnero-wineSoft text-vinnero-wine border border-vinnero-wine/20';
    } else {
      els.dashPlanBadge.className =
        'inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-vinnero-sandLight text-vinnero-muted border border-vinnero-sand';
    }

    els.dashFounderBadge.classList.toggle('hidden', !w.is_founder);
    els.dashInactiveBadge.classList.toggle('hidden', w.is_active !== false);

    // Link público
    var publicUrl = UI.getAbsoluteWineryUrl(w.slug);
    var navUrl = UI.getWineryUrl(w.slug);
    els.dashPublicUrlText.textContent = publicUrl;
    els.dashOpenPublicBtn.href = navUrl;

    // Métricas
    var totalWines = state.wines.length;
    var inStockCount = state.wines.filter(function (x) { return x.in_stock; }).length;
    var outOfStockCount = totalWines - inStockCount;

    els.statTotalWines.textContent = String(totalWines);
    els.statWinesQuotaHint.textContent = paid
      ? 'Catálogo ilimitado ativo'
      : totalWines + ' de ' + FREE_PLAN_WINE_LIMIT + ' no Plano Presença';

    els.statInStockWines.textContent = String(inStockCount);
    els.statOutOfStockHint.textContent =
      outOfStockCount === 0
        ? 'Todos disponíveis'
        : outOfStockCount + (outOfStockCount === 1 ? ' esgotado' : ' esgotados');

    var expDash = w.experience_details && typeof w.experience_details === 'object' ? w.experience_details : {};
    var isOpenVisits =
      typeof expDash.open_for_visits === 'boolean' ? expDash.open_for_visits : Boolean(w.accepts_visits);

    els.statTourismStatus.textContent = isOpenVisits ? 'Aberta' : 'Fechada';
    els.statTourismHint.textContent = paid
      ? (isOpenVisits ? 'Agendamento WhatsApp ativo' : 'Ative em Perfil & Enoturismo')
      : 'Exibindo selos básicos';

    els.statRepsCount.textContent = String(state.representatives.length);
    els.statRepsHint.textContent = paid
      ? 'Aba Para Restaurantes ativa'
      : 'Oculta no Plano Presença';
  }

  /* ==================== RENDERIZAÇÃO: GESTÃO DE RÓTULOS ==================== */
  function renderWinesList() {
    var free = isFreePlan();
    var limitReached = isFreeLimitReached();

    els.winesPanelSubtitle.textContent = free
      ? state.wines.length + ' de ' + FREE_PLAN_WINE_LIMIT + ' rótulos cadastrados (Plano Presença)'
      : state.wines.length + (state.wines.length === 1 ? ' rótulo cadastrado' : ' rótulos cadastrados');

    // Bloqueio obrigatório ao atingir 3 rótulos no plano free
    els.freeWineLimitBanner.classList.toggle('hidden', !limitReached);
    els.openNewWineModalBtn.disabled = limitReached;

    if (state.wines.length === 0) {
      els.adminWinesList.innerHTML = '';
      els.adminWinesEmpty.classList.remove('hidden');
      return;
    }

    els.adminWinesEmpty.classList.add('hidden');
    els.adminWinesList.innerHTML = state.wines
      .map(function (wine) {
        var thumb = UI.isValidHttpUrl(wine.image_url)
          ? wine.image_url
          : UI.getFallbackWineSvg(wine.type);
        var priceText =
          wine.price !== null && wine.price !== undefined
            ? UI.formatBRL(wine.price)
            : 'Sem preço';
        var stockBtnClass = wine.in_stock
          ? 'bg-vinnero-mossSoft text-vinnero-moss border-vinnero-moss/25'
          : 'bg-vinnero-sandLight text-vinnero-muted border-vinnero-sand';
        var stockLabel = wine.in_stock ? 'Em estoque' : 'Esgotado';

        return (
          '<article class="bg-vinnero-surface border border-vinnero-sand rounded-2xl p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm">' +
            '<div class="flex items-center gap-3 min-w-0 flex-1">' +
              '<img src="' + UI.escapeHtml(thumb) + '" alt="' + UI.escapeHtml(wine.name) + '" class="w-12 h-14 rounded-xl object-cover bg-vinnero-sandLight border border-vinnero-sand shrink-0">' +
              '<div class="min-w-0 flex-1">' +
                '<div class="flex items-center gap-1.5 text-[11px] text-vinnero-muted">' +
                  '<span class="w-2 h-2 rounded-full ' + UI.wineTypeDotClass(wine.type) + '"></span>' +
                  '<span class="font-medium text-vinnero-moss">' + UI.escapeHtml(wine.type) + '</span>' +
                  '<span>•</span>' +
                  '<span class="truncate">' + UI.escapeHtml(wine.grape) + '</span>' +
                '</div>' +
                '<h3 class="text-sm font-semibold text-vinnero-ink truncate mt-0.5">' +
                  UI.escapeHtml(wine.name) +
                  (wine.vintage ? ' <span class="font-normal text-vinnero-muted">' + UI.escapeHtml(wine.vintage) + '</span>' : '') +
                '</h3>' +
                '<p class="text-xs font-semibold text-vinnero-wine mt-0.5">' + UI.escapeHtml(priceText) + '</p>' +
              '</div>' +
            '</div>' +
            '<div class="flex items-center justify-between sm:justify-end gap-2 pt-2 sm:pt-0 border-t sm:border-t-0 border-vinnero-sand/60 shrink-0">' +
              '<button type="button" data-toggle-stock="' + UI.escapeHtml(wine.id) + '" class="px-3 py-1.5 rounded-full text-[11px] font-semibold border transition ' + stockBtnClass + '" title="Alternar disponibilidade">' +
                stockLabel +
              '</button>' +
              '<div class="flex items-center gap-1.5">' +
                '<button type="button" data-edit-wine="' + UI.escapeHtml(wine.id) + '" class="px-3 py-1.5 rounded-xl border border-vinnero-sand bg-vinnero-alabaster hover:border-vinnero-moss text-xs font-medium text-vinnero-ink transition">Editar</button>' +
                '<button type="button" data-delete-wine="' + UI.escapeHtml(wine.id) + '" class="px-2.5 py-1.5 rounded-xl border border-vinnero-sand text-xs font-medium text-vinnero-muted hover:text-vinnero-wine hover:border-vinnero-wine/30 transition">Excluir</button>' +
              '</div>' +
            '</div>' +
          '</article>'
        );
      })
      .join('');
  }

  async function toggleWineStock(wineId) {
    var wine = state.wines.find(function (w) { return w.id === wineId; });
    if (!wine) return;
    var nextStock = !wine.in_stock;

    var supabase = window.VinneroSupabase.getClient();
    var res = await supabase
      .from('winery_wines')
      .update({ in_stock: nextStock })
      .eq('id', wineId)
      .select()
      .single();

    if (res.error) {
      UI.showToast('Erro ao atualizar estoque: ' + res.error.message);
      return;
    }

    wine.in_stock = res.data.in_stock;
    renderWinesList();
    renderDashboard();
    UI.showToast(wine.name + (nextStock ? ' marcado como Em estoque' : ' marcado como Esgotado'));
  }

  function openWineModal(wineId) {
    if (!wineId && isFreeLimitReached()) {
      UI.showToast('Limite de 3 rótulos atingido no Plano Presença. Faça upgrade.');
      return;
    }

    els.wineImageFile.value = '';
    els.wineUploadStatus.textContent = '';

    if (wineId) {
      var wine = state.wines.find(function (w) { return w.id === wineId; });
      if (!wine) return;
      els.wineModalTitle.textContent = 'Editar Rótulo';
      els.wineIdInput.value = wine.id;
      els.wineNameInput.value = wine.name || '';
      els.wineTypeInput.value = wine.type || 'Tinto';
      els.wineVintageInput.value = wine.vintage || '';
      els.wineGrapeInput.value = wine.grape || '';
      els.winePriceInput.value = wine.price !== null && wine.price !== undefined ? wine.price : '';
      els.wineNotesInput.value = wine.tasting_notes || '';
      els.wineImageUrlInput.value = wine.image_url || '';
      els.wineInStockInput.checked = wine.in_stock !== false;
      els.wineImagePreview.src = UI.isValidHttpUrl(wine.image_url)
        ? wine.image_url
        : UI.getFallbackWineSvg(wine.type);
    } else {
      els.wineModalTitle.textContent = 'Novo Rótulo';
      els.wineIdInput.value = '';
      els.wineForm.reset();
      els.wineTypeInput.value = 'Tinto';
      els.wineInStockInput.checked = true;
      els.wineImagePreview.src = UI.getFallbackWineSvg('Tinto');
    }

    els.wineModal.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
  }

  function closeWineModal() {
    els.wineModal.classList.add('hidden');
    document.body.style.overflow = '';
  }

  async function saveWineForm(e) {
    e.preventDefault();
    if (!state.currentWinery) return;

    var editingId = els.wineIdInput.value.trim();
    if (!editingId && isFreeLimitReached()) {
      UI.showToast('Plano Presença permite no máximo 3 rótulos.');
      return;
    }

    var rawPrice = els.winePriceInput.value.trim();
    var parsedPrice = rawPrice === '' ? null : Number(rawPrice);
    if (parsedPrice !== null && (!Number.isFinite(parsedPrice) || parsedPrice < 0)) {
      UI.showToast('Informe um preço válido.');
      return;
    }

    var payload = {
      winery_id: state.currentWinery.id,
      name: els.wineNameInput.value.trim(),
      type: els.wineTypeInput.value,
      grape: els.wineGrapeInput.value.trim(),
      vintage: els.wineVintageInput.value.trim() || null,
      price: parsedPrice,
      tasting_notes: els.wineNotesInput.value.trim() || null,
      image_url: els.wineImageUrlInput.value.trim() || null,
      in_stock: els.wineInStockInput.checked
    };

    if (!payload.name || !payload.grape) {
      UI.showToast('Preencha o nome e a uva do rótulo.');
      return;
    }

    els.saveWineBtn.disabled = true;
    els.saveWineBtn.textContent = 'Salvando...';

    try {
      var supabase = window.VinneroSupabase.getClient();
      var res;
      if (editingId) {
        res = await supabase
          .from('winery_wines')
          .update(payload)
          .eq('id', editingId)
          .select()
          .single();
      } else {
        res = await supabase.from('winery_wines').insert([payload]).select().single();
      }

      if (res.error) throw res.error;

      if (editingId) {
        state.wines = state.wines.map(function (w) {
          return w.id === editingId ? res.data : w;
        });
        UI.showToast('Rótulo atualizado!');
      } else {
        state.wines.push(res.data);
        UI.showToast('Rótulo cadastrado!');
      }

      closeWineModal();
      renderWinesList();
      renderDashboard();
    } catch (err) {
      UI.showToast(err && err.message ? err.message : 'Erro ao salvar rótulo.');
    } finally {
      els.saveWineBtn.disabled = false;
      els.saveWineBtn.textContent = 'Salvar rótulo';
    }
  }

  function requestDeleteWine(wineId) {
    var wine = state.wines.find(function (w) { return w.id === wineId; });
    if (!wine) return;
    openConfirmDelete(
      'Excluir rótulo',
      'Deseja excluir "' + wine.name + '" permanentemente do catálogo?',
      async function () {
        var supabase = window.VinneroSupabase.getClient();
        var res = await supabase.from('winery_wines').delete().eq('id', wineId);
        if (res.error) {
          UI.showToast('Erro ao excluir: ' + res.error.message);
          return;
        }
        state.wines = state.wines.filter(function (w) { return w.id !== wineId; });
        renderWinesList();
        renderDashboard();
        UI.showToast('Rótulo excluído.');
      }
    );
  }

  /* ==================== PERFIL & ENOTURISMO ==================== */
  function populateProfileForm() {
    var w = state.currentWinery;
    if (!w) return;

    els.profileLogoFile.value = '';
    els.profileCoverFile.value = '';
    els.logoUploadStatus.textContent = '';
    els.coverUploadStatus.textContent = '';

    els.profileLogoUrl.value = w.logo_url || '';
    els.profileLogoPreview.src = UI.isValidHttpUrl(w.logo_url) ? w.logo_url : UI.getFallbackLogoSvg(w.name);
    els.profileCoverUrl.value = w.cover_url || '';
    els.profileCoverPreview.src = UI.isValidHttpUrl(w.cover_url) ? w.cover_url : UI.getFallbackCoverSvg(w.name);

    els.profileName.value = w.name || '';
    els.profileSlug.value = w.slug || '';
    els.profileProfileType.value = w.profile_type || '';
    els.profileState.value = w.state || '';
    els.profileRegion.value = w.region || '';
    els.profileCity.value = w.city || '';
    els.profileWhatsappSales.value = w.whatsapp_sales || '';

    var grapesList = UI.parseGrapes(w.grapes);
    els.profileGrapes.value = grapesList.join(', ');
    els.profileNearestCity.value = w.nearest_city || '';
    els.profileBio.value = w.bio || '';
    els.profileLocationNotes.value = w.location_notes || '';

    // Seletor de Região (wine_regions)
    renderRegionsSelect(w.region_id || '');

    // Checklist Enoturismo (experience_details)
    var exp = w.experience_details && typeof w.experience_details === 'object' ? w.experience_details : {};
    var openVisits =
      typeof exp.open_for_visits === 'boolean' ? exp.open_for_visits : Boolean(w.accepts_visits);

    els.expOpenForVisits.checked = openVisits;
    els.expRequiresReservation.checked = Boolean(exp.requires_reservation);
    els.expHasTasting.checked = Boolean(exp.has_tasting);
    els.expHasRestaurantLunch.checked = Boolean(exp.has_restaurant_lunch);
    els.expDirectSalesOnsite.checked = Boolean(exp.direct_sales_onsite);
    els.expHasPhysicalStore.checked = Boolean(exp.has_physical_store);
    els.expHasSouvenirs.checked = Boolean(exp.has_souvenirs);
    els.expHasOwnHotel.checked = Boolean(exp.has_own_hotel);
    els.expRecommendedStays.value = typeof exp.recommended_stays === 'string' ? exp.recommended_stays : '';

    els.profileWhatsappTourism.value = w.whatsapp_tourism || '';
    els.profileMapsUrl.value = w.maps_url || '';
    els.profileTourismHours.value = w.tourism_hours || '';

    // Ecossistema Vinnero
    els.profileCustomDomain.value = w.custom_domain || '';
    els.profileOwnRestaurantUrl.value = w.own_restaurant_url || '';

    els.freeTourismNote.classList.toggle('hidden', UI.isPaidPlan(w.plan));

    if (state.isSuperAdmin) {
      els.profilePlan.value = w.plan || 'free';
      els.profileOwnerId.value = w.owner_id || '';
      els.profileIsFounder.checked = Boolean(w.is_founder);
      els.profileIsActive.checked = w.is_active !== false;
    }
  }

  async function saveProfileForm(e) {
    e.preventDefault();
    if (!state.currentWinery) return;

    var cleanSlug = slugify(els.profileSlug.value);
    if (!cleanSlug) {
      UI.showToast('Informe um slug válido (ex.: casa-altavista).');
      return;
    }
    els.profileSlug.value = cleanSlug;

    var selectedRegionId = els.profileRegionId.value.trim() || null;
    var regionName = els.profileRegion.value.trim();
    if (!regionName && selectedRegionId) {
      var foundReg = state.regions.find(function (r) { return r.id === selectedRegionId; });
      if (foundReg) regionName = foundReg.name;
    }
    if (!regionName) {
      UI.showToast('Selecione ou informe o nome da região vitivinícola.');
      return;
    }

    var openForVisits = els.expOpenForVisits.checked;
    var experienceDetails = {
      open_for_visits: openForVisits,
      requires_reservation: els.expRequiresReservation.checked,
      has_tasting: els.expHasTasting.checked,
      has_restaurant_lunch: els.expHasRestaurantLunch.checked,
      direct_sales_onsite: els.expDirectSalesOnsite.checked,
      has_physical_store: els.expHasPhysicalStore.checked,
      has_souvenirs: els.expHasSouvenirs.checked,
      has_own_hotel: els.expHasOwnHotel.checked,
      recommended_stays: els.expRecommendedStays.value.trim()
    };

    var payload = {
      name: els.profileName.value.trim(),
      slug: cleanSlug,
      profile_type: els.profileProfileType.value.trim() || null,
      state: els.profileState.value.trim().toUpperCase(),
      region_id: selectedRegionId,
      region: regionName,
      city: els.profileCity.value.trim(),
      grapes: UI.parseGrapes(els.profileGrapes.value),
      nearest_city: els.profileNearestCity.value.trim() || null,
      bio: els.profileBio.value.trim() || null,
      location_notes: els.profileLocationNotes.value.trim() || null,
      logo_url: els.profileLogoUrl.value.trim() || null,
      cover_url: els.profileCoverUrl.value.trim() || null,
      whatsapp_sales: els.profileWhatsappSales.value.trim() || null,
      accepts_visits: openForVisits,
      experience_details: experienceDetails,
      whatsapp_tourism: els.profileWhatsappTourism.value.trim() || null,
      tourism_hours: els.profileTourismHours.value.trim() || null,
      maps_url: els.profileMapsUrl.value.trim() || null,
      custom_domain: els.profileCustomDomain.value.trim() || null,
      own_restaurant_url: els.profileOwnRestaurantUrl.value.trim() || null
    };

    if (state.isSuperAdmin) {
      payload.plan = els.profilePlan.value;
      payload.is_founder = els.profileIsFounder.checked;
      payload.is_active = els.profileIsActive.checked;
      var rawOwner = els.profileOwnerId.value.trim();
      payload.owner_id = rawOwner || null;
    }

    els.saveProfileBtn.disabled = true;
    els.saveProfileBtn.textContent = 'Salvando...';

    try {
      var supabase = window.VinneroSupabase.getClient();
      var res = await supabase
        .from('wineries')
        .update(payload)
        .eq('id', state.currentWinery.id)
        .select()
        .single();

      if (res.error) throw res.error;

      state.currentWinery = res.data;
      state.wineries = state.wineries.map(function (w) {
        return w.id === res.data.id ? res.data : w;
      });

      renderSuperAdminBar();
      renderDashboard();
      renderWinesList();
      populateProfileForm();
      renderRepsList();
      UI.showToast('Perfil da vinícola salvo!');
    } catch (err) {
      UI.showToast(err && err.message ? err.message : 'Erro ao salvar perfil.');
    } finally {
      els.saveProfileBtn.disabled = false;
      els.saveProfileBtn.textContent = 'Salvar alterações';
    }
  }

  /* ==================== CADASTRAR NOVA REGIÃO (wine_regions) ==================== */
  function openNewRegionModal() {
    els.newRegionForm.reset();
    if (els.profileState.value.trim()) {
      els.newRegionState.value = els.profileState.value.trim().toUpperCase();
    }
    els.newRegionModal.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
  }

  function closeNewRegionModal() {
    els.newRegionModal.classList.add('hidden');
    document.body.style.overflow = '';
  }

  async function createNewRegion(e) {
    e.preventDefault();
    var name = els.newRegionName.value.trim();
    var uf = els.newRegionState.value.trim().toUpperCase();
    var history = els.newRegionHistory.value.trim() || null;

    if (!name || !uf) {
      UI.showToast('Informe o nome da região e o estado (UF).');
      return;
    }

    els.createRegionSubmitBtn.disabled = true;
    els.createRegionSubmitBtn.textContent = 'Salvando...';

    try {
      var supabase = window.VinneroSupabase.getClient();
      var res = await supabase
        .from('wine_regions')
        .insert([{ name: name, state: uf, history: history }])
        .select()
        .single();

      if (res.error) throw res.error;

      await loadWineRegions();
      renderRegionsSelect(res.data.id);
      els.profileRegion.value = res.data.name;
      if (!els.profileState.value.trim() && res.data.state) {
        els.profileState.value = res.data.state;
      }
      closeNewRegionModal();
      UI.showToast('Região "' + res.data.name + '" cadastrada! Clique em Salvar alterações.');
    } catch (err) {
      UI.showToast(err && err.message ? err.message : 'Erro ao cadastrar região.');
    } finally {
      els.createRegionSubmitBtn.disabled = false;
      els.createRegionSubmitBtn.textContent = 'Cadastrar região';
    }
  }

  /* ==================== REPRESENTANTES B2B ==================== */
  function renderRepsList() {
    els.freeRepsNote.classList.toggle('hidden', !isFreePlan());

    if (state.representatives.length === 0) {
      els.adminRepsList.innerHTML = '';
      els.adminRepsEmpty.classList.remove('hidden');
      return;
    }

    els.adminRepsEmpty.classList.add('hidden');
    els.adminRepsList.innerHTML = state.representatives
      .map(function (rep) {
        return (
          '<article class="bg-vinnero-surface border border-vinnero-sand rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm">' +
            '<div class="min-w-0 space-y-0.5">' +
              '<p class="text-[11px] font-semibold uppercase tracking-wider text-vinnero-moss">' +
                UI.escapeHtml(rep.region_covered) +
              '</p>' +
              '<h3 class="text-sm font-semibold text-vinnero-ink">' + UI.escapeHtml(rep.name) + '</h3>' +
              '<p class="text-xs text-vinnero-muted">' +
                'WhatsApp: ' + UI.escapeHtml(rep.whatsapp) +
                (rep.email ? ' • ' + UI.escapeHtml(rep.email) : '') +
              '</p>' +
            '</div>' +
            '<div class="flex items-center gap-1.5 shrink-0">' +
              '<button type="button" data-edit-rep="' + UI.escapeHtml(rep.id) + '" class="px-3 py-1.5 rounded-xl border border-vinnero-sand bg-vinnero-alabaster hover:border-vinnero-moss text-xs font-medium text-vinnero-ink transition">Editar</button>' +
              '<button type="button" data-delete-rep="' + UI.escapeHtml(rep.id) + '" class="px-2.5 py-1.5 rounded-xl border border-vinnero-sand text-xs font-medium text-vinnero-muted hover:text-vinnero-wine hover:border-vinnero-wine/30 transition">Excluir</button>' +
            '</div>' +
          '</article>'
        );
      })
      .join('');
  }

  function openRepModal(repId) {
    if (repId) {
      var rep = state.representatives.find(function (r) { return r.id === repId; });
      if (!rep) return;
      els.repModalTitle.textContent = 'Editar Representante';
      els.repIdInput.value = rep.id;
      els.repNameInput.value = rep.name || '';
      els.repRegionInput.value = rep.region_covered || '';
      els.repWhatsappInput.value = rep.whatsapp || '';
      els.repEmailInput.value = rep.email || '';
    } else {
      els.repModalTitle.textContent = 'Novo Representante';
      els.repIdInput.value = '';
      els.repForm.reset();
    }
    els.repModal.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
  }

  function closeRepModal() {
    els.repModal.classList.add('hidden');
    document.body.style.overflow = '';
  }

  async function saveRepForm(e) {
    e.preventDefault();
    if (!state.currentWinery) return;

    var editingId = els.repIdInput.value.trim();
    var payload = {
      winery_id: state.currentWinery.id,
      name: els.repNameInput.value.trim(),
      region_covered: els.repRegionInput.value.trim(),
      whatsapp: els.repWhatsappInput.value.trim(),
      email: els.repEmailInput.value.trim() || null
    };

    if (!payload.name || !payload.region_covered || !payload.whatsapp) {
      UI.showToast('Preencha nome, região atendida e WhatsApp.');
      return;
    }

    els.saveRepBtn.disabled = true;
    els.saveRepBtn.textContent = 'Salvando...';

    try {
      var supabase = window.VinneroSupabase.getClient();
      var res;
      if (editingId) {
        res = await supabase
          .from('winery_representatives')
          .update(payload)
          .eq('id', editingId)
          .select()
          .single();
      } else {
        res = await supabase.from('winery_representatives').insert([payload]).select().single();
      }
      if (res.error) throw res.error;

      if (editingId) {
        state.representatives = state.representatives.map(function (r) {
          return r.id === editingId ? res.data : r;
        });
        UI.showToast('Representante atualizado!');
      } else {
        state.representatives.push(res.data);
        UI.showToast('Representante cadastrado!');
      }

      closeRepModal();
      renderRepsList();
      renderDashboard();
    } catch (err) {
      UI.showToast(err && err.message ? err.message : 'Erro ao salvar representante.');
    } finally {
      els.saveRepBtn.disabled = false;
      els.saveRepBtn.textContent = 'Salvar representante';
    }
  }

  function requestDeleteRep(repId) {
    var rep = state.representatives.find(function (r) { return r.id === repId; });
    if (!rep) return;
    openConfirmDelete(
      'Excluir representante',
      'Deseja remover "' + rep.name + '" da lista comercial B2B?',
      async function () {
        var supabase = window.VinneroSupabase.getClient();
        var res = await supabase.from('winery_representatives').delete().eq('id', repId);
        if (res.error) {
          UI.showToast('Erro ao excluir: ' + res.error.message);
          return;
        }
        state.representatives = state.representatives.filter(function (r) { return r.id !== repId; });
        renderRepsList();
        renderDashboard();
        UI.showToast('Representante removido.');
      }
    );
  }

  /* ==================== SUPER ADMIN: NOVA VINÍCOLA ==================== */
  function openNewWineryModal() {
    if (!state.isSuperAdmin) return;
    els.newWineryForm.reset();
    els.newWineryModal.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
  }

  function closeNewWineryModal() {
    els.newWineryModal.classList.add('hidden');
    document.body.style.overflow = '';
  }

  async function createNewWinery(e) {
    e.preventDefault();
    if (!state.isSuperAdmin) return;

    var cleanSlug = slugify(els.newWinerySlug.value || els.newWineryName.value);
    if (!cleanSlug) {
      UI.showToast('Informe um slug válido.');
      return;
    }

    var payload = {
      name: els.newWineryName.value.trim(),
      slug: cleanSlug,
      state: els.newWineryState.value.trim().toUpperCase(),
      region: els.newWineryRegion.value.trim(),
      city: els.newWineryCity.value.trim(),
      plan: els.newWineryPlan.value,
      is_founder: els.newWineryFounder.checked,
      is_active: true
    };

    els.createWinerySubmitBtn.disabled = true;
    els.createWinerySubmitBtn.textContent = 'Criando...';

    try {
      var supabase = window.VinneroSupabase.getClient();
      var res = await supabase.from('wineries').insert([payload]).select().single();
      if (res.error) throw res.error;

      closeNewWineryModal();
      UI.showToast('Vinícola criada com sucesso!');
      await bootstrapAdminWorkspace(res.data.id);
      setAdminTab('profile');
    } catch (err) {
      UI.showToast(err && err.message ? err.message : 'Erro ao criar vinícola.');
    } finally {
      els.createWinerySubmitBtn.disabled = false;
      els.createWinerySubmitBtn.textContent = 'Criar vinícola';
    }
  }

  /* ==================== CONFIRMAÇÃO DE EXCLUSÃO ==================== */
  function openConfirmDelete(title, message, onConfirm) {
    els.confirmDeleteTitle.textContent = title;
    els.confirmDeleteMessage.textContent = message;
    state.pendingDeleteAction = onConfirm;
    els.confirmDeleteModal.classList.remove('hidden');
  }

  function closeConfirmDelete() {
    els.confirmDeleteModal.classList.add('hidden');
    state.pendingDeleteAction = null;
  }

  /* ==================== EVENTOS ==================== */
  function bindEvents() {
    var dirUrl = UI.getDirectoryUrl();
    if (els.adminBrandLink) els.adminBrandLink.href = dirUrl;
    if (els.headerDirectoryLink) els.headerDirectoryLink.href = dirUrl;

    // Alternador Entrar / Criar conta
    function setAuthTab(mode) {
      var isSignup = mode === 'signup';
      els.loginForm.classList.toggle('hidden', isSignup);
      els.signupForm.classList.toggle('hidden', !isSignup);
      els.loginErrorMsg.classList.add('hidden');
      els.signupErrorMsg.classList.add('hidden');
      els.signupSuccessMsg.classList.add('hidden');

      els.authTabLogin.setAttribute('aria-selected', String(!isSignup));
      els.authTabSignup.setAttribute('aria-selected', String(isSignup));
      els.authTabLogin.className = !isSignup
        ? 'py-2 rounded-xl text-xs font-semibold bg-vinnero-surface text-vinnero-wine shadow-sm transition'
        : 'py-2 rounded-xl text-xs font-medium text-vinnero-muted hover:text-vinnero-ink transition';
      els.authTabSignup.className = isSignup
        ? 'py-2 rounded-xl text-xs font-semibold bg-vinnero-surface text-vinnero-wine shadow-sm transition'
        : 'py-2 rounded-xl text-xs font-medium text-vinnero-muted hover:text-vinnero-ink transition';

      if (els.authHeading) {
        els.authHeading.textContent = isSignup ? 'Criar Conta' : 'Acesso da Vinícola';
      }
      if (els.authSubtitle) {
        els.authSubtitle.textContent = isSignup
          ? 'Crie seu login com e-mail e senha para acessar o painel administrativo da Vinnero.'
          : 'Entre com seu e-mail e senha cadastrados na Vinnero para gerenciar seus rótulos, enoturismo e representantes B2B.';
      }
    }

    if (els.authTabLogin) {
      els.authTabLogin.addEventListener('click', function () { setAuthTab('login'); });
    }
    if (els.authTabSignup) {
      els.authTabSignup.addEventListener('click', function () { setAuthTab('signup'); });
    }

    // Login
    els.loginForm.addEventListener('submit', async function (e) {
      e.preventDefault();
      els.loginErrorMsg.classList.add('hidden');
      els.loginSubmitBtn.disabled = true;
      els.loginSubmitBtn.textContent = 'Entrando...';

      try {
        var supabase = window.VinneroSupabase.getClient();
        var res = await supabase.auth.signInWithPassword({
          email: els.loginEmail.value.trim(),
          password: els.loginPassword.value
        });
        if (res.error) throw res.error;
        state.user = res.data.user;
        await bootstrapAdminWorkspace();
      } catch (err) {
        els.loginErrorMsg.textContent =
          err && err.message ? err.message : 'E-mail ou senha inválidos.';
        els.loginErrorMsg.classList.remove('hidden');
      } finally {
        els.loginSubmitBtn.disabled = false;
        els.loginSubmitBtn.textContent = 'Entrar no painel';
      }
    });

    // Criar conta (Supabase Auth signUp)
    els.signupForm.addEventListener('submit', async function (e) {
      e.preventDefault();
      els.signupErrorMsg.classList.add('hidden');
      els.signupSuccessMsg.classList.add('hidden');

      var email = els.signupEmail.value.trim();
      var password = els.signupPassword.value;
      var confirm = els.signupPasswordConfirm.value;

      if (password.length < 6) {
        els.signupErrorMsg.textContent = 'A senha deve ter pelo menos 6 caracteres.';
        els.signupErrorMsg.classList.remove('hidden');
        return;
      }
      if (password !== confirm) {
        els.signupErrorMsg.textContent = 'As senhas não coincidem.';
        els.signupErrorMsg.classList.remove('hidden');
        return;
      }

      els.signupSubmitBtn.disabled = true;
      els.signupSubmitBtn.textContent = 'Criando conta...';

      try {
        var supabase = window.VinneroSupabase.getClient();
        var res = await supabase.auth.signUp({
          email: email,
          password: password,
          options: {
            emailRedirectTo: window.location.origin + '/admin/vinicola'
          }
        });
        if (res.error) throw res.error;

        if (res.data && res.data.session && res.data.user) {
          // Confirmação de e-mail desligada: já entra automaticamente
          state.user = res.data.user;
          UI.showToast('Conta criada com sucesso!');
          await bootstrapAdminWorkspace();
        } else {
          // Confirmação de e-mail ativada no Supabase
          els.signupSuccessMsg.textContent =
            'Conta criada! Verifique sua caixa de entrada (' +
            email +
            ') para confirmar o e-mail e depois faça login na aba Entrar.';
          els.signupSuccessMsg.classList.remove('hidden');
          els.signupForm.reset();
        }
      } catch (err) {
        els.signupErrorMsg.textContent =
          err && err.message ? err.message : 'Não foi possível criar a conta.';
        els.signupErrorMsg.classList.remove('hidden');
      } finally {
        els.signupSubmitBtn.disabled = false;
        els.signupSubmitBtn.textContent = 'Criar conta';
      }
    });

    // Logout
    els.signOutBtn.addEventListener('click', async function () {
      var supabase = window.VinneroSupabase.getClient();
      await supabase.auth.signOut();
      state.user = null;
      state.isSuperAdmin = false;
      state.wineries = [];
      state.currentWinery = null;
      els.loginPassword.value = '';
      showScreen('login');
      UI.showToast('Sessão encerrada.');
    });

    // Seletor Super Admin
    els.superAdminWinerySelect.addEventListener('change', function (e) {
      selectWinery(e.target.value);
    });
    els.openNewWineryModalBtn.addEventListener('click', openNewWineryModal);
    els.closeNewWineryBtn.addEventListener('click', closeNewWineryModal);
    els.cancelNewWineryBtn.addEventListener('click', closeNewWineryModal);
    els.newWineryBackdrop.addEventListener('click', closeNewWineryModal);
    els.newWineryForm.addEventListener('submit', createNewWinery);
    els.newWineryName.addEventListener('input', function () {
      els.newWinerySlug.value = slugify(els.newWineryName.value);
    });

    // Abas
    Object.keys(els.tabBtns).forEach(function (key) {
      els.tabBtns[key].addEventListener('click', function () {
        setAdminTab(key);
      });
    });

    // Atalhos do Dashboard
    document.querySelectorAll('[data-goto-tab]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        setAdminTab(btn.getAttribute('data-goto-tab'));
      });
    });

    // Copiar URL pública
    els.copyPublicUrlBtn.addEventListener('click', async function () {
      if (!state.currentWinery) return;
      var url = UI.getAbsoluteWineryUrl(state.currentWinery.slug);
      try {
        await navigator.clipboard.writeText(url);
        UI.showToast('Link copiado!');
      } catch (e) {
        UI.showToast('Copie o endereço exibido acima.');
      }
    });

    // Uploads no Supabase Storage (Logo, Capa e Foto do Rótulo)
    els.profileLogoFile.addEventListener('change', async function (e) {
      var file = e.target.files && e.target.files[0];
      if (!file) return;
      els.logoUploadStatus.textContent = 'Enviando...';
      try {
        var url = await uploadToWineryStorage(file, 'logo', 600, 600);
        els.profileLogoUrl.value = url;
        els.profileLogoPreview.src = url;
        els.logoUploadStatus.textContent = 'Logo enviada!';
        UI.showToast('Logo enviada para o Storage. Clique em Salvar alterações.');
      } catch (err) {
        els.logoUploadStatus.textContent = 'Erro no upload';
        UI.showToast(err && err.message ? err.message : 'Erro ao enviar logo.');
      }
    });

    els.profileCoverFile.addEventListener('change', async function (e) {
      var file = e.target.files && e.target.files[0];
      if (!file) return;
      els.coverUploadStatus.textContent = 'Enviando...';
      try {
        var url = await uploadToWineryStorage(file, 'cover', 1600, 1000);
        els.profileCoverUrl.value = url;
        els.profileCoverPreview.src = url;
        els.coverUploadStatus.textContent = 'Capa enviada!';
        UI.showToast('Capa enviada para o Storage. Clique em Salvar alterações.');
      } catch (err) {
        els.coverUploadStatus.textContent = 'Erro no upload';
        UI.showToast(err && err.message ? err.message : 'Erro ao enviar capa.');
      }
    });

    els.profileLogoUrl.addEventListener('change', function () {
      var val = els.profileLogoUrl.value.trim();
      els.profileLogoPreview.src = UI.isValidHttpUrl(val)
        ? val
        : UI.getFallbackLogoSvg(state.currentWinery ? state.currentWinery.name : 'V');
    });
    els.profileCoverUrl.addEventListener('change', function () {
      var val = els.profileCoverUrl.value.trim();
      els.profileCoverPreview.src = UI.isValidHttpUrl(val)
        ? val
        : UI.getFallbackCoverSvg(state.currentWinery ? state.currentWinery.name : 'V');
    });

    els.profileRegionId.addEventListener('change', function () {
      var selected = state.regions.find(function (r) { return r.id === els.profileRegionId.value; });
      if (selected) {
        els.profileRegion.value = selected.name;
        if (!els.profileState.value.trim() && selected.state) {
          els.profileState.value = selected.state;
        }
      }
      updateRegionHistoryPreview();
    });

    els.openNewRegionModalBtn.addEventListener('click', openNewRegionModal);
    els.closeNewRegionBtn.addEventListener('click', closeNewRegionModal);
    els.cancelNewRegionBtn.addEventListener('click', closeNewRegionModal);
    els.newRegionBackdrop.addEventListener('click', closeNewRegionModal);
    els.newRegionForm.addEventListener('submit', createNewRegion);

    els.profileForm.addEventListener('submit', saveProfileForm);

    // Rótulos
    els.openNewWineModalBtn.addEventListener('click', function () { openWineModal(null); });
    els.closeWineModalBtn.addEventListener('click', closeWineModal);
    els.cancelWineModalBtn.addEventListener('click', closeWineModal);
    els.wineModalBackdrop.addEventListener('click', closeWineModal);
    els.wineForm.addEventListener('submit', saveWineForm);

    els.wineImageFile.addEventListener('change', async function (e) {
      var file = e.target.files && e.target.files[0];
      if (!file) return;
      els.wineUploadStatus.textContent = 'Enviando...';
      try {
        var url = await uploadToWineryStorage(file, 'wines/rotulo', 900, 1200);
        els.wineImageUrlInput.value = url;
        els.wineImagePreview.src = url;
        els.wineUploadStatus.textContent = 'Foto enviada!';
      } catch (err) {
        els.wineUploadStatus.textContent = 'Erro no upload';
        UI.showToast(err && err.message ? err.message : 'Erro ao enviar foto.');
      }
    });

    els.wineImageUrlInput.addEventListener('change', function () {
      var val = els.wineImageUrlInput.value.trim();
      els.wineImagePreview.src = UI.isValidHttpUrl(val)
        ? val
        : UI.getFallbackWineSvg(els.wineTypeInput.value);
    });

    els.adminWinesList.addEventListener('click', function (e) {
      var stockBtn = e.target.closest('[data-toggle-stock]');
      if (stockBtn) {
        toggleWineStock(stockBtn.getAttribute('data-toggle-stock'));
        return;
      }
      var editBtn = e.target.closest('[data-edit-wine]');
      if (editBtn) {
        openWineModal(editBtn.getAttribute('data-edit-wine'));
        return;
      }
      var delBtn = e.target.closest('[data-delete-wine]');
      if (delBtn) {
        requestDeleteWine(delBtn.getAttribute('data-delete-wine'));
      }
    });

    // Representantes
    els.openNewRepModalBtn.addEventListener('click', function () { openRepModal(null); });
    els.closeRepModalBtn.addEventListener('click', closeRepModal);
    els.cancelRepModalBtn.addEventListener('click', closeRepModal);
    els.repModalBackdrop.addEventListener('click', closeRepModal);
    els.repForm.addEventListener('submit', saveRepForm);

    els.adminRepsList.addEventListener('click', function (e) {
      var editBtn = e.target.closest('[data-edit-rep]');
      if (editBtn) {
        openRepModal(editBtn.getAttribute('data-edit-rep'));
        return;
      }
      var delBtn = e.target.closest('[data-delete-rep]');
      if (delBtn) {
        requestDeleteRep(delBtn.getAttribute('data-delete-rep'));
      }
    });

    // Confirmação de exclusão
    els.cancelDeleteBtn.addEventListener('click', closeConfirmDelete);
    els.confirmDeleteBackdrop.addEventListener('click', closeConfirmDelete);
    els.confirmDeleteBtn.addEventListener('click', async function () {
      var fn = state.pendingDeleteAction;
      closeConfirmDelete();
      if (typeof fn === 'function') await fn();
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        if (!els.wineModal.classList.contains('hidden')) closeWineModal();
        if (!els.repModal.classList.contains('hidden')) closeRepModal();
        if (!els.newWineryModal.classList.contains('hidden')) closeNewWineryModal();
        if (!els.newRegionModal.classList.contains('hidden')) closeNewRegionModal();
        if (!els.confirmDeleteModal.classList.contains('hidden')) closeConfirmDelete();
      }
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    cacheElements();
    bindEvents();
    initSession();
  });
})();
