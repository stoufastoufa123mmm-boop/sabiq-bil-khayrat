/* ============================================================
   سابق بالخيرات — دفتر شخصي فارغ
   الخانات الأساسية: مخارج الحروف • أصول قالون • الآداب الشرعية
   مع إمكانية إضافة خانات وأوراق فارغة أخرى بدون أي عناوين مفروضة
   ============================================================ */

(function () {
  'use strict';

  const STORAGE_KEY = 'sabiq_bil_khayrat_data_v2';
  const THEME_KEY = 'sabiq_bil_khayrat_theme_v1';
  const BANNER_DISMISSED_KEY = 'sabiq_bil_khayrat_banner_dismissed_v1';

  const uid = () =>
    'id_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7);

  const makeBlankEntry = () => ({
    id: uid(),
    title: '',
    body: ''
  });

  const makeSection = (name) => ({
    id: uid(),
    name,
    entries: [makeBlankEntry()]
  });

  function createDefaultData() {
    return {
      version: 2,
      sections: [
        makeSection('مخارج الحروف'),
        makeSection('أصول قالون'),
        makeSection('الآداب الشرعية')
      ]
    };
  }

  let data = loadData();
  let activeSectionId = data.sections[0]?.id || null;
  let searchQuery = '';
  let deferredInstallPrompt = null;
  let saveTimer = null;
  let sectionModalMode = null; // { type: 'add' | 'rename', id? }

  const el = {
    tabs: document.getElementById('section-tabs'),
    btnAddSectionTop: document.getElementById('btn-add-section-top'),
    sectionTitle: document.getElementById('active-section-title'),
    sectionCount: document.getElementById('active-section-count'),
    btnRenameSection: document.getElementById('btn-rename-section'),
    btnDeleteSection: document.getElementById('btn-delete-section'),
    searchWrap: document.getElementById('search-wrap'),
    searchInput: document.getElementById('search-input'),
    searchClear: document.getElementById('search-clear'),
    content: document.getElementById('content-area'),
    btnAddEntry: document.getElementById('btn-add-entry'),
    emptyState: document.getElementById('empty-state'),
    btnClearSearch: document.getElementById('btn-clear-search'),
    saveIndicator: document.getElementById('save-indicator'),
    saveLabel: document.querySelector('#save-indicator .save-label'),
    btnTheme: document.getElementById('btn-theme'),
    iconMoon: document.getElementById('icon-moon'),
    iconSun: document.getElementById('icon-sun'),
    btnBackup: document.getElementById('btn-backup'),
    btnBottomAddEntry: document.getElementById('btn-bottom-add-entry'),
    btnBottomAddSection: document.getElementById('btn-bottom-add-section'),
    btnBottomBackup: document.getElementById('btn-bottom-backup'),
    installBanner: document.getElementById('install-banner'),
    btnBannerInstall: document.getElementById('btn-banner-install'),
    btnBannerDismiss: document.getElementById('btn-banner-dismiss'),
    btnNativeInstall: document.getElementById('btn-native-install'),
    alreadyInstalledNote: document.getElementById('already-installed-note'),
    modalInstall: document.getElementById('modal-install'),
    modalBackup: document.getElementById('modal-backup'),
    modalSection: document.getElementById('modal-section'),
    modalSectionTitle: document.getElementById('modal-section-title'),
    formSection: document.getElementById('form-section'),
    sectionNameInput: document.getElementById('section-name-input'),
    btnExport: document.getElementById('btn-export'),
    btnImportTrigger: document.getElementById('btn-import-trigger'),
    inputImport: document.getElementById('input-import'),
    btnPrint: document.getElementById('btn-print'),
    btnClearAll: document.getElementById('btn-clear-all'),
    statSections: document.getElementById('stat-sections'),
    statEntries: document.getElementById('stat-entries'),
    statFilled: document.getElementById('stat-filled'),
    toast: document.getElementById('toast')
  };

  function loadData() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return createDefaultData();
      const parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.sections) || parsed.sections.length === 0) {
        return createDefaultData();
      }
      return parsed;
    } catch (_) {
      return createDefaultData();
    }
  }

  function scheduleSave() {
    el.saveIndicator.classList.add('saving');
    el.saveLabel.textContent = 'جاري الحفظ...';
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
        el.saveIndicator.classList.remove('saving');
        el.saveLabel.textContent = 'محفوظ';
      } catch (_) {
        el.saveLabel.textContent = 'تعذر الحفظ';
        showToast('تنبيه: مساحة التخزين ممتلئة.');
      }
    }, 220);
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function autoResize(textarea) {
    if (!textarea) return;
    textarea.style.height = 'auto';
    textarea.style.height = Math.max(132, textarea.scrollHeight) + 'px';
  }

  let toastTimer = null;
  function showToast(msg) {
    el.toast.textContent = msg;
    el.toast.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.toast.classList.add('hidden'), 2400);
  }

  function isStandaloneMode() {
    return (
      window.matchMedia('(display-mode: standalone)').matches ||
      window.navigator.standalone === true
    );
  }

  function getActiveSection() {
    let sec = data.sections.find((s) => s.id === activeSectionId);
    if (!sec && data.sections.length > 0) {
      sec = data.sections[0];
      activeSectionId = sec.id;
    }
    return sec || null;
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    const isDark = theme === 'dark';
    el.iconMoon.classList.toggle('hidden', isDark);
    el.iconSun.classList.toggle('hidden', !isDark);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute('content', isDark ? '#0E1714' : '#1E5947');
  }

  function initTheme() {
    applyTheme(localStorage.getItem(THEME_KEY) === 'dark' ? 'dark' : 'light');
  }

  function updateStats() {
    let totalEntries = 0;
    let filledEntries = 0;
    data.sections.forEach((sec) => {
      totalEntries += sec.entries.length;
      sec.entries.forEach((e) => {
        if ((e.title || '').trim() || (e.body || '').trim()) filledEntries++;
      });
    });
    el.statSections.textContent = data.sections.length;
    el.statEntries.textContent = totalEntries;
    el.statFilled.textContent = filledEntries;
  }

  function render() {
    const active = getActiveSection();

    // Render top section tabs
    el.tabs.innerHTML = data.sections
      .map(
        (sec) => `
        <button
          type="button"
          class="tab-btn ${active && sec.id === active.id ? 'active' : ''}"
          data-section-tab="${escapeHtml(sec.id)}"
        >${escapeHtml(sec.name)}</button>
      `
      )
      .join('');

    if (!active) {
      el.sectionTitle.textContent = '';
      el.sectionCount.textContent = '';
      el.content.innerHTML = '';
      return;
    }

    el.sectionTitle.textContent = active.name;
    const filledCount = active.entries.filter(
      (e) => (e.title || '').trim() || (e.body || '').trim()
    ).length;
    el.sectionCount.textContent =
      filledCount > 0 ? `${filledCount} / ${active.entries.length} مكتوبة` : `${active.entries.length} فارغة`;
    el.btnDeleteSection.classList.toggle('hidden', data.sections.length <= 1);

    // Filter entries by search
    const q = searchQuery.trim().toLowerCase();
    const visible = active.entries.filter((e) => {
      if (!q) return true;
      return `${e.title} ${e.body}`.toLowerCase().includes(q);
    });

    // Show search box once user has more than 1 entry or has typed something
    el.searchWrap.classList.toggle('hidden', active.entries.length <= 1 && !q);

    if (visible.length === 0 && q) {
      el.content.innerHTML = '';
      el.emptyState.classList.remove('hidden');
      el.btnAddEntry.classList.add('hidden');
      return;
    }

    el.emptyState.classList.add('hidden');
    el.btnAddEntry.classList.remove('hidden');

    el.content.innerHTML = visible
      .map((entry, idx) => {
        const realIndex = active.entries.indexOf(entry) + 1;
        return `
        <article class="blank-card" data-entry-id="${escapeHtml(entry.id)}">
          <input
            type="text"
            class="blank-title-input"
            data-field="title"
            value="${escapeHtml(entry.title)}"
            placeholder="العنوان (اختياري)..."
            aria-label="عنوان الورقة"
          />
          <textarea
            class="blank-body-input"
            data-field="body"
            placeholder="اكتب هنا..."
            aria-label="محتوى الورقة"
          >${escapeHtml(entry.body)}</textarea>
          <div class="blank-card-footer">
            <span class="card-index">ورقة ${realIndex}</span>
            ${
              active.entries.length > 1
                ? `<button type="button" class="mini-btn danger" data-action="delete-entry">حذف الورقة</button>`
                : ''
            }
          </div>
        </article>
      `;
      })
      .join('');

    el.content.querySelectorAll('textarea').forEach(autoResize);
  }

  function addBlankEntryToActive() {
    const active = getActiveSection();
    if (!active) return;
    const entry = makeBlankEntry();
    active.entries.push(entry);
    searchQuery = '';
    el.searchInput.value = '';
    el.searchClear.classList.add('hidden');
    scheduleSave();
    render();
    const card = el.content.querySelector(`[data-entry-id="${entry.id}"]`);
    if (card) {
      card.scrollIntoView({ behavior: 'smooth', block: 'center' });
      const titleInput = card.querySelector('.blank-title-input');
      if (titleInput) titleInput.focus();
    }
    showToast('تمت إضافة ورقة فارغة');
  }

  function openModal(modal) {
    modal.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
  }

  function closeAllModals() {
    document.querySelectorAll('.modal-overlay').forEach((m) => m.classList.add('hidden'));
    document.body.style.overflow = '';
    sectionModalMode = null;
  }

  function openAddSectionModal() {
    sectionModalMode = { type: 'add' };
    el.modalSectionTitle.textContent = 'إضافة خانة جديدة';
    el.sectionNameInput.value = '';
    openModal(el.modalSection);
    setTimeout(() => el.sectionNameInput.focus(), 70);
  }

  function openRenameSectionModal() {
    const active = getActiveSection();
    if (!active) return;
    sectionModalMode = { type: 'rename', id: active.id };
    el.modalSectionTitle.textContent = 'تغيير اسم الخانة';
    el.sectionNameInput.value = active.name;
    openModal(el.modalSection);
    setTimeout(() => el.sectionNameInput.focus(), 70);
  }

  function openInstallModal() {
    const standalone = isStandaloneMode();
    el.alreadyInstalledNote.classList.toggle('hidden', !standalone);
    el.btnNativeInstall.classList.toggle('hidden', standalone || !deferredInstallPrompt);
    openModal(el.modalInstall);
  }

  function openBackupModal() {
    updateStats();
    openModal(el.modalBackup);
  }

  function bindEvents() {
    // Switch section tab
    el.tabs.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-section-tab]');
      if (!btn) return;
      activeSectionId = btn.getAttribute('data-section-tab');
      searchQuery = '';
      el.searchInput.value = '';
      el.searchClear.classList.add('hidden');
      render();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    // Add / rename / delete section
    el.btnAddSectionTop.addEventListener('click', openAddSectionModal);
    el.btnBottomAddSection.addEventListener('click', openAddSectionModal);
    el.btnRenameSection.addEventListener('click', openRenameSectionModal);
    el.btnDeleteSection.addEventListener('click', () => {
      const active = getActiveSection();
      if (!active || data.sections.length <= 1) return;
      if (confirm(`هل أنت متأكد من حذف خانة "${active.name}" بكل ما فيها؟`)) {
        data.sections = data.sections.filter((s) => s.id !== active.id);
        activeSectionId = data.sections[0].id;
        scheduleSave();
        render();
        showToast('تم حذف الخانة');
      }
    });

    el.formSection.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = el.sectionNameInput.value.trim();
      if (!name || !sectionModalMode) return;
      if (sectionModalMode.type === 'add') {
        const sec = makeSection(name);
        data.sections.push(sec);
        activeSectionId = sec.id;
        showToast('تمت إضافة الخانة الجديدة');
      } else if (sectionModalMode.type === 'rename') {
        const sec = data.sections.find((s) => s.id === sectionModalMode.id);
        if (sec) sec.name = name;
        showToast('تم تحديث اسم الخانة');
      }
      scheduleSave();
      closeAllModals();
      render();
    });

    // Add blank entry
    el.btnAddEntry.addEventListener('click', addBlankEntryToActive);
    el.btnBottomAddEntry.addEventListener('click', addBlankEntryToActive);

    // Delete entry
    el.content.addEventListener('click', (e) => {
      const delBtn = e.target.closest('[data-action="delete-entry"]');
      if (!delBtn) return;
      const active = getActiveSection();
      const card = delBtn.closest('[data-entry-id]');
      if (!active || !card || active.entries.length <= 1) return;
      const entryId = card.getAttribute('data-entry-id');
      const entry = active.entries.find((x) => x.id === entryId);
      const hasText = entry && ((entry.title || '').trim() || (entry.body || '').trim());
      if (!hasText || confirm('هل تريد حذف هذه الورقة؟')) {
        active.entries = active.entries.filter((x) => x.id !== entryId);
        scheduleSave();
        render();
        showToast('تم حذف الورقة');
      }
    });

    // Auto-save on typing
    el.content.addEventListener('input', (e) => {
      const target = e.target;
      if (target.tagName === 'TEXTAREA') autoResize(target);
      const field = target.getAttribute('data-field');
      if (!field) return;
      const card = target.closest('[data-entry-id]');
      const active = getActiveSection();
      if (!card || !active) return;
      const entry = active.entries.find((x) => x.id === card.getAttribute('data-entry-id'));
      if (!entry) return;
      entry[field] = target.value;

      const filledCount = active.entries.filter(
        (item) => (item.title || '').trim() || (item.body || '').trim()
      ).length;
      el.sectionCount.textContent =
        filledCount > 0 ? `${filledCount} / ${active.entries.length} مكتوبة` : `${active.entries.length} فارغة`;
      scheduleSave();
    });

    // Search
    el.searchInput.addEventListener('input', () => {
      searchQuery = el.searchInput.value;
      el.searchClear.classList.toggle('hidden', !searchQuery);
      render();
    });
    el.searchClear.addEventListener('click', () => {
      searchQuery = '';
      el.searchInput.value = '';
      el.searchClear.classList.add('hidden');
      render();
    });
    el.btnClearSearch.addEventListener('click', () => {
      searchQuery = '';
      el.searchInput.value = '';
      el.searchClear.classList.add('hidden');
      render();
    });

    // Theme
    el.btnTheme.addEventListener('click', () => {
      const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      applyTheme(next);
      localStorage.setItem(THEME_KEY, next);
    });

    // Backup / Install modals
    el.btnBackup.addEventListener('click', openBackupModal);
    el.btnBottomBackup.addEventListener('click', openBackupModal);
    document.querySelectorAll('[data-action="open-install"]').forEach((b) =>
      b.addEventListener('click', openInstallModal)
    );
    document.querySelectorAll('[data-close-modal]').forEach((b) =>
      b.addEventListener('click', closeAllModals)
    );
    document.querySelectorAll('.modal-overlay').forEach((m) =>
      m.addEventListener('click', (e) => {
        if (e.target === m) closeAllModals();
      })
    );
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeAllModals();
    });

    // Banner install
    el.btnBannerInstall.addEventListener('click', async () => {
      if (deferredInstallPrompt) {
        deferredInstallPrompt.prompt();
        const choice = await deferredInstallPrompt.userChoice;
        if (choice.outcome === 'accepted') {
          el.installBanner.classList.add('hidden');
          showToast('تم تثبيت «سابق بالخيرات» على شاشة هاتفك');
        }
        deferredInstallPrompt = null;
      } else {
        openInstallModal();
      }
    });
    el.btnNativeInstall.addEventListener('click', async () => {
      if (!deferredInstallPrompt) return;
      deferredInstallPrompt.prompt();
      const choice = await deferredInstallPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        el.installBanner.classList.add('hidden');
        closeAllModals();
        showToast('تم تثبيت التطبيق بنجاح');
      }
      deferredInstallPrompt = null;
    });
    el.btnBannerDismiss.addEventListener('click', () => {
      el.installBanner.classList.add('hidden');
      localStorage.setItem(BANNER_DISMISSED_KEY, '1');
    });

    // Export / Import / Print / Clear
    el.btnExport.addEventListener('click', () => {
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `sabiq-bil-khayrat-backup-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showToast('تم حفظ النسخة الاحتياطية');
    });
    el.btnImportTrigger.addEventListener('click', () => el.inputImport.click());
    el.inputImport.addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result));
          if (!parsed || !Array.isArray(parsed.sections) || parsed.sections.length === 0) {
            throw new Error('bad');
          }
          data = parsed;
          activeSectionId = data.sections[0].id;
          scheduleSave();
          render();
          closeAllModals();
          showToast('تم استرجاع بياناتك بنجاح');
        } catch (_) {
          showToast('الملف غير صالح.');
        }
      };
      reader.readAsText(file, 'utf-8');
      el.inputImport.value = '';
    });
    el.btnPrint.addEventListener('click', () => {
      closeAllModals();
      setTimeout(() => window.print(), 100);
    });
    el.btnClearAll.addEventListener('click', () => {
      if (confirm('هل تريد تفريغ جميع الكتابات؟')) {
        data.sections.forEach((sec) => {
          sec.entries = [makeBlankEntry()];
        });
        scheduleSave();
        render();
        updateStats();
        closeAllModals();
        showToast('تم تفريغ جميع الخانات');
      }
    });
  }

  function initPWA() {
    if (isStandaloneMode() || localStorage.getItem(BANNER_DISMISSED_KEY) === '1') {
      el.installBanner.classList.add('hidden');
    }
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      deferredInstallPrompt = e;
      if (!isStandaloneMode()) {
        el.installBanner.classList.remove('hidden');
        el.btnBannerInstall.textContent = 'تثبيت الآن';
      }
    });
    window.addEventListener('appinstalled', () => {
      deferredInstallPrompt = null;
      el.installBanner.classList.add('hidden');
      showToast('أصبح «سابق بالخيرات» على شاشة هاتفك');
    });
    if ('serviceWorker' in navigator && window.location.protocol !== 'file:') {
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('./sw.js').catch(() => {});
      });
    }
  }

  initTheme();
  bindEvents();
  initPWA();
  render();
})();
