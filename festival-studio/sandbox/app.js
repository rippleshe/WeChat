import {
  BLESSING_PROMPTS,
  COURTYARD_SKINS,
  COURTYARD_SLOTS,
  CROSS_FESTIVAL_CATALOG,
  DEFAULT_REVEAL_AT_MS,
  DEMO_PREVIEW_LANTERNS,
  formatCountdownText,
  formatUnlockDateLabel,
  FORTUNE_SLIPS,
  getLanternById,
  getSkinById,
  LANTERN_ASSETS,
  PLAQUE_PRESETS,
  SandboxRepository,
  UNLOCK_TIME_PRESETS,
  VOUCHER_PRESETS,
} from './mock-gateway.js';

const repo = new SandboxRepository();

const ui = {
  page: 'courtyard', // 'courtyard' | 'keepsakes' | 'settings'
  courtyardPageIdx: 0,
  demoSkinId: COURTYARD_SKINS[0].id,
  demoPlaque: '灯火可亲',
  selectedDemoTip: '',
  setupOpen: false,
  setupDraft: { skinId: COURTYARD_SKINS[0].id, plaque: '灯火可亲', title: '我的新春灯院', unlockIdx: 0 },
  choiceSheet: null, // { mode: 'select'|'input', title, options, selectedValue, inputValue, presets, onSelect, onConfirm }
  composerOpen: false,
  composerStep: 1, // 1 = 选灯/手绘, 2 = 写祝福/约定卡
  composerSlot: -1,
  composerDraft: {
    category: 'festive',
    lanternId: 'lantern_lion',
    diyDataUrl: '',
    message: '',
    senderName: '',
    isAnonymous: false,
    voucherId: '',
    idempotencyKey: '',
  },
  handDrawOpen: false,
  handDrawState: { color: '#C8362B', width: 6, strokes: [] },
  revealOpen: false,
  revealId: '',
  fortuneOpen: false,
  fortuneIdx: 0,
  fortuneShaking: false,
  fortuneDrawn: false,
  posterOpen: false,
  shareCardOpen: false,
  keepsakeTab: 'letters', // 'letters' | 'vouchers' | 'archives'
};

const $ = (id) => document.getElementById(id);

function escapeHtml(str) {
  return String(str || '').replace(/[&<>"']/g, (m) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[m]);
}

let toastTimer = null;
function clearToast() {
  clearTimeout(toastTimer);
  const el = $('wxToast');
  if (el) el.hidden = true;
}

function showToast(msg) {
  const el = $('wxToast');
  el.textContent = msg;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, 2000);
}

function showWxModal({ title, desc = '', editable = false, placeholder = '', value = '', confirmText = '确定', onConfirm }) {
  const host = $('wxDialogHost');
  host.classList.add('is-open');
  host.innerHTML = `
    <div class="modal-mask">
      <div class="wx-modal-card">
        <div class="wx-modal-body">
          <div class="wx-modal-title">${escapeHtml(title)}</div>
          ${desc ? `<div class="wx-modal-desc">${escapeHtml(desc)}</div>` : ''}
          ${editable ? `<input id="wxModalInput" class="wx-modal-input" maxlength="14" value="${escapeHtml(value)}" placeholder="${escapeHtml(placeholder)}" />` : ''}
        </div>
        <div class="wx-modal-btns">
          <button class="wx-modal-btn" id="wxModalCancel">取消</button>
          <button class="wx-modal-btn" id="wxModalConfirm">${escapeHtml(confirmText)}</button>
        </div>
      </div>
    </div>
  `;
  $('wxModalCancel').onclick = () => { host.innerHTML = ''; host.classList.remove('is-open'); };
  $('wxModalConfirm').onclick = () => {
    const val = editable ? ($('wxModalInput').value || '').trim() : true;
    host.innerHTML = '';
    host.classList.remove('is-open');
    onConfirm?.(val);
  };
}

function renderCourtyardSlotsHtml(items, showHooks, isPreview) {
  return COURTYARD_SLOTS.map((slot) => {
    const c = items.find((x) => x.slotIndex === slot.slotIndex);
    if (c) {
      return `
        <div class="slot-item is-filled ${slot.isHero ? 'is-hero' : ''}" style="left:${slot.x}%; top:${slot.y}%; animation-delay:${slot.swayDelayMs}ms" data-lamp-id="${c.id}">
          <img class="cord-anchor" src="/design/source/ui/silk_cord.svg" style="height:${slot.cordH}px" alt="" />
          <div class="slot-lantern-box" style="--s:${slot.scale}">
            <div class="lantern-halo"></div>
            <img class="slot-lantern-img" src="${c.lanternImage}" alt="${escapeHtml(c.lanternLabel)}" />
            ${c.customDrawingPath ? `<img class="slot-diy-overlay" src="${c.customDrawingPath}" alt="" />` : ''}
            ${c.hasVoucher ? `<span class="voucher-pip">券</span>` : ''}
          </div>
          ${isPreview ? '' : `<span class="sender-plate">${escapeHtml(c.senderDisplay)}</span>`}
        </div>
      `;
    }
    if (showHooks) {
      return `
        <div class="slot-item is-empty ${slot.isHero ? 'is-hero' : ''}" style="left:${slot.x}%; top:${slot.y}%" data-empty-slot="${slot.slotIndex}">
          <img class="cord-anchor" src="/design/source/ui/silk_cord.svg" style="height:${Math.round(slot.cordH * 0.56)}px" alt="" />
          <div class="star-hook-box">
            <img src="/design/source/ui/hook_star.svg" alt="挂灯空位" />
          </div>
        </div>
      `;
    }
    return '';
  }).join('');
}

function renderNavBar(view) {
  const navLeft = $('navLeftSlot');
  if (ui.page === 'keepsakes') {
    navLeft.innerHTML = `
      <button class="nav-back-btn" id="btnNavBack" aria-label="返回"><img src="/design/source/icons/back_dark.svg" width="18" height="18" alt="" /></button>
      <span class="nav-page-title">我的收藏</span>
    `;
    $('btnNavBack').onclick = () => { ui.page = 'courtyard'; render(); };
    return;
  }
  if (ui.page === 'settings') {
    navLeft.innerHTML = `
      <button class="nav-back-btn" id="btnNavBack" aria-label="返回"><img src="/design/source/icons/back_dark.svg" width="18" height="18" alt="" /></button>
      <span class="nav-page-title">小院设置</span>
    `;
    $('btnNavBack').onclick = () => { ui.page = 'courtyard'; render(); };
    return;
  }

  // Main Unified Courtyard Page Navigation: Crisp dark-ink pills on top Cornice!
  if (!view) {
    navLeft.innerHTML = `
      <button class="nav-pill" id="btnTopKeepsake"><img src="/design/source/icons/keepsake.svg" alt="" />收藏</button>
      <button class="nav-pill" id="btnTopFortune"><img src="/design/source/icons/fortune.svg" alt="" />新年签</button>
    `;
    $('btnTopKeepsake').onclick = () => { ui.page = 'keepsakes'; render(); };
    $('btnTopFortune').onclick = openFortune;
    return;
  }

  const isOwner = view.viewerRole === 'owner';
  if (isOwner) {
    navLeft.innerHTML = `
      <button class="nav-pill" id="btnTopKeepsake"><img src="/design/source/icons/keepsake.svg" alt="" />收藏 ${view.count}</button>
      <button class="nav-pill" id="btnTopFortune"><img src="/design/source/icons/fortune.svg" alt="" />求签</button>
      <button class="nav-pill" id="btnTopSettings"><img src="/design/source/icons/settings.svg" alt="" />设置</button>
    `;
    $('btnTopKeepsake').onclick = () => { ui.page = 'keepsakes'; render(); };
    $('btnTopFortune').onclick = openFortune;
    $('btnTopSettings').onclick = () => { ui.page = 'settings'; render(); };
  } else {
    navLeft.innerHTML = `
      <button class="nav-pill" id="btnTopFortune"><img src="/design/source/icons/fortune.svg" alt="" />求新年签</button>
    `;
    $('btnTopFortune').onclick = openFortune;
  }
}

function renderCourtyardPage(view) {
  const vp = $('pageViewport');

  // Case 1: New User Onboarding (Clean unified entry, NOT a duplicate demo!)
  if (!view) {
    const activeSkin = getSkinById(ui.setupOpen ? ui.setupDraft.skinId : ui.demoSkinId);
    const activePlaque = ui.setupOpen ? ui.setupDraft.plaque : ui.demoPlaque;
    const countdown = formatCountdownText(DEFAULT_REVEAL_AT_MS);

    vp.innerHTML = `
      <div class="courtyard-screen">
        <div class="stage-area">
          <img class="stage-bg-img" src="${activeSkin.image}" alt="${escapeHtml(activeSkin.label)}" />
          <img class="stage-cornice-svg" src="/design/source/ui/courtyard_arch_frame.svg" alt="" />
          <div class="stage-warm-wash" style="opacity:0.34"></div>

          <div class="plaque-wrap">
            <img src="/design/source/ui/plaque_frame.svg" alt="" />
            <span class="plaque-label">${escapeHtml(activePlaque)}</span>
          </div>

          <div class="slots-layer" id="slotsLayer">
            ${renderCourtyardSlotsHtml(DEMO_PREVIEW_LANTERNS, false, true)}
          </div>

          ${ui.selectedDemoTip ? `<div class="demo-whisper" id="demoWhisper">${escapeHtml(ui.selectedDemoTip)}</div>` : ''}
        </div>

        <div class="ivory-dock">
          <div class="dock-head-strip">
            <div class="dock-scene-title">
              <span class="dock-title-txt">一院暖灯</span>
              <span class="dock-lamp-badge">${escapeHtml(countdown)}</span>
            </div>
          </div>
          <button class="btn-primary" id="btnStartSetup">布置我的新春灯院</button>
        </div>
      </div>
    `;

    $('btnStartSetup').onclick = () => {
      ui.setupOpen = true;
      ui.selectedDemoTip = '';
      render();
    };
    vp.querySelectorAll('[data-lamp-id]').forEach((el) => {
      el.onclick = () => {
        const d = DEMO_PREVIEW_LANTERNS.find((x) => x.id === el.dataset.lampId);
        if (!d) return;
        const asset = getLanternById(d.lanternId);
        ui.selectedDemoTip = `${asset.label} · ${asset.blessing}`;
        render();
      };
    });
    if ($('demoWhisper')) $('demoWhisper').onclick = () => { ui.selectedDemoTip = ''; render(); };
    return;
  }

  // Case 2: Revoked Invite
  if (view.inviteRevoked) {
    vp.innerHTML = `
      <div class="courtyard-screen" style="justify-content:center; align-items:center; padding:32px; text-align:center; gap:16px;">
        <img src="/design/source/ui/seal_frame_locked.svg" width="64" height="64" alt="" />
        <div style="font-size:19px; font-weight:700; color:#FFFDF8">这方小院已轻轻掩上门</div>
        <div style="font-size:14px; line-height:1.6; max-width:252px; color:var(--gold-soft)">院主已重置分享链接，不妨去布置一方属于自己的新春暖灯小院。</div>
        <button class="btn-primary" style="max-width:240px" id="btnCreateOwn">布置我的小院</button>
      </div>
    `;
    $('btnCreateOwn').onclick = () => {
      repo.updatePreferences({ mockViewerRole: 'owner' });
      ui.setupOpen = true;
      render();
    };
    return;
  }

  // Case 3: Active Courtyard (Owner OR Friend Visitor)
  const skin = getSkinById(view.scene.skinId);
  const pageItems = view.contributions.filter((c) => c.pageIndex === ui.courtyardPageIdx);
  const unlockLabel = formatUnlockDateLabel(view.scene.revealAt);
  const isOwner = view.viewerRole === 'owner';

  let dockWhisper = '';
  if (isOwner) {
    dockWhisper = view.count === 0
      ? '点上方金色星钩自己挂一盏，或邀好友点亮'
      : (view.isUnlocked ? `已收 ${view.count} 盏祝福 · 点击花灯拆信` : `已亮 ${view.count} 盏灯 · ${unlockLabel} 拆开祝福`);
  } else {
    dockWhisper = view.isUnlocked && view.scene.mode === 'group'
      ? `群灯院已解封 · 点花灯看大家的祝福`
      : `为「${view.scene.title}」点亮一盏花灯，${unlockLabel} 拆封`;
  }

  vp.innerHTML = `
    <div class="courtyard-screen">
      <div class="stage-area">
        <img class="stage-bg-img" src="${skin.image}" alt="${escapeHtml(skin.label)}" />
        <img class="stage-cornice-svg" src="/design/source/ui/courtyard_arch_frame.svg" alt="" />
        <div class="stage-warm-wash" style="opacity:${Math.min(0.62, 0.14 + view.count * 0.055)}"></div>

        <div class="plaque-wrap">
          <img src="/design/source/ui/plaque_frame.svg" alt="" />
          <span class="plaque-label">${escapeHtml(view.scene.plaque)}</span>
        </div>

        <div class="slots-layer">
          ${renderCourtyardSlotsHtml(pageItems, true, false)}
        </div>

        ${view.totalPages > 1 && ui.courtyardPageIdx > 0 ? `<button class="page-arrow is-left" id="btnPrevCourtyard">‹</button>` : ''}
        ${view.totalPages > 1 && ui.courtyardPageIdx < view.totalPages - 1 ? `<button class="page-arrow is-right" id="btnNextCourtyard">›</button>` : ''}
      </div>

      <div class="ivory-dock">
        <div class="dock-head-strip">
          <div class="dock-scene-title">
            <span class="dock-title-txt">${escapeHtml(view.scene.title)}</span>
            <span class="dock-lamp-badge">${view.count} 盏${view.totalPages > 1 ? ` · ${ui.courtyardPageIdx + 1}/${view.totalPages}进` : ''}</span>
          </div>
          <span class="dock-countdown-tag">${escapeHtml(view.isUnlocked ? '已解封' : unlockLabel.replace(' 20:00', '').replace(' 00:00', '') + ' 拆')}</span>
        </div>
        ${isOwner ? `
          <div class="cta-row">
            <button class="btn-secondary" id="btnHangSelf">自己挂一盏</button>
            <button class="btn-primary" id="btnInviteFriends">邀请好友来挂灯</button>
          </div>
          <div class="dock-visitor-footer">
            <button class="text-link" id="btnOpenPosterModal">生成年画海报</button>
            <span>·</span>
            <button class="text-link" id="btnEditCourtyard">换装点匾额</button>
          </div>
        ` : `
          <button class="btn-primary" id="btnVisitorHang">为 TA 挂一盏花灯</button>
          <div class="dock-visitor-footer">
            <button class="text-link" id="btnVisitorCreateOwn">我也要布置小院 ›</button>
          </div>
        `}
      </div>
    </div>
  `;

  vp.querySelectorAll('[data-lamp-id]').forEach((el) => {
    el.onclick = () => {
      ui.revealId = el.dataset.lampId;
      ui.revealOpen = true;
      render();
    };
  });
  vp.querySelectorAll('[data-empty-slot]').forEach((el) => {
    el.onclick = () => openComposer(Number(el.dataset.emptySlot));
  });
  if ($('btnPrevCourtyard')) $('btnPrevCourtyard').onclick = () => { ui.courtyardPageIdx -= 1; render(); };
  if ($('btnNextCourtyard')) $('btnNextCourtyard').onclick = () => { ui.courtyardPageIdx += 1; render(); };
  if ($('btnHangSelf')) $('btnHangSelf').onclick = () => openComposer(-1);
  if ($('btnVisitorHang')) $('btnVisitorHang').onclick = () => openComposer(-1);
  if ($('btnInviteFriends')) $('btnInviteFriends').onclick = () => { ui.shareCardOpen = true; render(); };
  if ($('btnOpenPosterModal')) $('btnOpenPosterModal').onclick = () => { ui.posterOpen = true; render(); };
  if ($('btnEditCourtyard')) $('btnEditCourtyard').onclick = () => {
    ui.setupDraft = {
      skinId: view.scene.skinId,
      plaque: view.scene.plaque,
      title: view.scene.title,
      unlockIdx: Math.max(0, UNLOCK_TIME_PRESETS.findIndex((u) => u.timestamp === view.scene.revealAt)),
    };
    ui.setupOpen = true;
    render();
  };
  if ($('btnVisitorCreateOwn')) $('btnVisitorCreateOwn').onclick = () => {
    repo.updatePreferences({ mockViewerRole: 'owner' });
    ui.setupOpen = true;
    render();
  };
}

function renderKeepsakesPage(view) {
  const vp = $('pageViewport');
  const myScenes = repo.getAllMyScenes();
  const letters = view ? view.contributions : [];
  const vouchers = letters.filter((c) => !c.isLocked && c.voucher);

  vp.innerHTML = `
    <div class="paper-page">
      <div class="seg-tabs">
        <button class="seg-tab ${ui.keepsakeTab === 'letters' ? 'is-active' : ''}" data-ktab="letters">灯签 ${letters.length}</button>
        <button class="seg-tab ${ui.keepsakeTab === 'vouchers' ? 'is-active' : ''}" data-ktab="vouchers">约定卡 ${vouchers.length}</button>
        <button class="seg-tab ${ui.keepsakeTab === 'archives' ? 'is-active' : ''}" data-ktab="archives">小院档案 ${myScenes.length}</button>
      </div>

      ${ui.keepsakeTab === 'letters' ? (
        letters.length === 0 ? `
          <div class="keepsake-card" style="text-align:center; padding:26px 18px; align-items:center;">
            <img src="/design/source/ui/empty_courtyard_illu.svg" width="176" height="128" alt="" />
            <div style="font-size:16px; font-weight:700">还没有收到灯签</div>
            <button class="btn-primary" style="margin-top:8px; max-width:200px" id="btnGoCourtyard">去我的小院</button>
          </div>
        ` : letters.map((c) => `
          <div class="keepsake-card" data-open-letter="${c.id}">
            <div class="keepsake-head">
              <div class="mini-lamp-box"><img src="${c.lanternImage}" alt="" /></div>
              <div style="flex:1">
                <div style="font-size:16px; font-weight:700">${escapeHtml(c.senderDisplay)}</div>
              </div>
              <div class="seal-stamp ${(c.isLocked || !c.isUnsealed) ? 'is-wax' : ''}">
                <img src="/design/source/ui/${(c.isLocked || !c.isUnsealed) ? 'seal_frame_locked.svg' : 'seal_frame_open.svg'}" alt="" />
                <span>${c.isLocked ? '待拆' : (c.isUnsealed ? '已拆' : '启封')}</span>
              </div>
            </div>
            <div style="font-size:14.5px; line-height:1.65; color:${c.isLocked ? 'var(--ink-3)' : 'var(--ink-1)'}">
              ${c.isLocked ? `${formatUnlockDateLabel(view.scene.revealAt)} 揭晓` : `“${escapeHtml(c.message)}”`}
            </div>
          </div>
        `).join('')
      ) : ''}

      ${ui.keepsakeTab === 'vouchers' ? (
        vouchers.length === 0 ? `
          <div class="keepsake-card" style="text-align:center; padding:26px 18px; align-items:center; color:var(--ink-2)">
            <img src="/design/source/ui/empty_courtyard_illu.svg" width="164" height="118" alt="" />
            <div style="font-size:15.5px; font-weight:700; color:var(--ink-1)">暂无约定卡</div>
          </div>
        ` : vouchers.map((c) => `
          <div class="ticket-box">
            <img src="/design/source/ui/${c.voucher.status === 'redeemed' ? 'voucher_ticket_redeemed_bg.svg' : 'voucher_ticket_bg.svg'}" alt="" />
            <div class="ticket-title">
              <div>${escapeHtml(c.voucher.title)}</div>
            </div>
            <div class="ticket-act">
              ${c.voucher.status === 'active'
                ? `<button class="tear-btn" data-tear-v="${c.id}">撕票核销</button>`
                : `<span class="redeemed-tag">已兑现</span>`}
            </div>
          </div>
        `).join('')
      ) : ''}

      ${ui.keepsakeTab === 'archives' ? `
        ${myScenes.map((s) => `
          <div class="archive-card ${s.id === view?.scene?.id ? 'is-current' : ''}">
            <div>
              <div style="font-size:15.5px; font-weight:700">${escapeHtml(s.title)} · ${escapeHtml(s.plaque)}</div>
              <div style="font-size:13px; color:var(--ink-3); margin-top:3px">${s.count} 盏花灯</div>
            </div>
            ${s.id === view?.scene?.id
              ? `<span style="color:var(--crimson); font-weight:600; font-size:13px">当前</span>`
              : `<button class="op-pill" data-switch-scene="${s.id}">进入</button>`}
          </div>
        `).join('')}
        <button class="btn-secondary" style="width:100%" id="btnNewArchiveScene">+ 新建小院</button>
      ` : ''}
    </div>
  `;

  vp.querySelectorAll('[data-ktab]').forEach((el) => {
    el.onclick = () => { ui.keepsakeTab = el.dataset.ktab; render(); };
  });
  vp.querySelectorAll('[data-open-letter]').forEach((el) => {
    el.onclick = () => {
      if (view && view.isUnlocked) repo.markContributionOpened(view.scene.id, el.dataset.openLetter);
      ui.revealId = el.dataset.openLetter;
      ui.revealOpen = true;
      render();
    };
  });
  vp.querySelectorAll('[data-tear-v]').forEach((el) => {
    el.onclick = () => {
      const r = repo.redeemVoucher(view.scene.id, el.dataset.tearV);
      showToast(r.ok ? '已撕下票根兑现' : r.error);
      render();
    };
  });
  vp.querySelectorAll('[data-switch-scene]').forEach((el) => {
    el.onclick = () => {
      repo.switchMyScene(el.dataset.switchScene);
      ui.courtyardPageIdx = 0;
      ui.page = 'courtyard';
      render();
    };
  });
  if ($('btnGoCourtyard')) $('btnGoCourtyard').onclick = () => { ui.page = 'courtyard'; render(); };
  if ($('btnNewArchiveScene')) $('btnNewArchiveScene').onclick = () => {
    ui.page = 'courtyard';
    ui.setupOpen = true;
    render();
  };
}

function renderSettingsPage(view) {
  const vp = $('pageViewport');
  if (!view) {
    vp.innerHTML = `<div class="paper-page"><div class="keepsake-card">暂无小院设置</div></div>`;
    return;
  }
  const s = view.scene;
  vp.innerHTML = `
    <div class="paper-page">
      <div class="setting-group">
        <div class="setting-group-label">小院定制</div>
        <div class="setting-card">
          <div class="setting-row" id="setEditTitle"><span>院落名称</span><span class="setting-row-val">${escapeHtml(s.title)} ›</span></div>
          <div class="setting-row" id="setCycleSkin"><span>庭院画卷</span><span class="setting-row-val">${escapeHtml(getSkinById(s.skinId).label)} ›</span></div>
          <div class="setting-row" id="setCyclePlaque"><span>门楣横批</span><span class="setting-row-val is-accent">${escapeHtml(s.plaque)} ›</span></div>
          <div class="setting-row" id="setCycleUnlock"><span>拆信时刻</span><span class="setting-row-val is-accent">${escapeHtml(formatUnlockDateLabel(s.revealAt))} ›</span></div>
        </div>
      </div>

      <div class="setting-group">
        <div class="setting-group-label">隐私与共创</div>
        <div class="setting-card">
          <div class="setting-row" id="setToggleGroup">
            <span>大家互看祝福（群灯院模式）</span>
            <span class="setting-row-val is-accent">${s.mode === 'group' ? '已开启' : '仅院主可看'} ›</span>
          </div>
          <div class="setting-row" id="setToggleAnon">
            <span>允许好友匿名挂灯</span>
            <span class="setting-row-val is-accent">${s.allowAnonymous ? '允许' : '须署名'} ›</span>
          </div>
          <div class="setting-row" id="setRevokeLink">
            <span style="color:var(--crimson)">重置分享链接（旧链接失效）</span>
            <span class="setting-row-val is-accent">重置 ›</span>
          </div>
        </div>
      </div>
    </div>
  `;

  $('setEditTitle').onclick = () => {
    ui.choiceSheet = {
      mode: 'input',
      title: '修改院落名称',
      inputValue: s.title,
      presets: ['我的新春灯院', '山海皆安小院', '岁岁长乐亭', '万家灯火处'],
      onConfirm: (val) => {
        if (val) { repo.updateSceneSettings(s.id, { title: val.slice(0, 14) }); showToast('已更新院名'); }
      },
    };
    render();
  };
  $('setCycleSkin').onclick = () => {
    ui.choiceSheet = {
      mode: 'select',
      title: '更换庭院画卷',
      options: COURTYARD_SKINS.map((sk) => ({ value: sk.id, label: sk.label, subtitle: sk.subtitle, thumb: sk.image })),
      selectedValue: s.skinId,
      onSelect: (val) => {
        repo.updateSceneSettings(s.id, { skinId: val });
        showToast(`已换为「${getSkinById(val).label}」`);
      },
    };
    render();
  };
  $('setCyclePlaque').onclick = () => {
    ui.choiceSheet = {
      mode: 'select',
      title: '拣选门楣横批',
      options: PLAQUE_PRESETS.map((p, idx) => ({ value: p, label: p, badge: idx === 0 ? '默认匾额' : '' })),
      selectedValue: s.plaque,
      onSelect: (val) => {
        repo.updateSceneSettings(s.id, { plaque: val });
        showToast(`门楣横批已换新`);
      },
    };
    render();
  };
  $('setCycleUnlock').onclick = () => {
    ui.choiceSheet = {
      mode: 'select',
      title: '择定拆灯签时刻',
      options: UNLOCK_TIME_PRESETS.map((u, idx) => ({ value: String(idx), label: u.label, badge: idx === 0 ? '推荐' : '' })),
      selectedValue: String(Math.max(0, UNLOCK_TIME_PRESETS.findIndex((u) => u.timestamp === s.revealAt))),
      onSelect: (val) => {
        const preset = UNLOCK_TIME_PRESETS[Number(val) || 0] || UNLOCK_TIME_PRESETS[0];
        repo.updateSceneSettings(s.id, { revealAt: preset.timestamp });
        showToast('拆签时刻已更新');
      },
    };
    render();
  };
  $('setToggleGroup').onclick = () => {
    const next = s.mode === 'group' ? 'personal' : 'group';
    repo.updateSceneSettings(s.id, { mode: next });
    showToast(next === 'group' ? '已开启群共创互看' : '已设为仅院主拆看');
    render();
  };
  $('setToggleAnon').onclick = () => {
    repo.updateSceneSettings(s.id, { allowAnonymous: !s.allowAnonymous });
    render();
  };
  $('setRevokeLink').onclick = () => showWxModal({
    title: '重置分享链接',
    desc: '旧的转发卡片将无法再进入挂灯，已收到的祝福不受影响。',
    confirmText: '确认重置',
    onConfirm: () => { repo.revokeInviteToken(s.id); showToast('已生成新分享凭证'); render(); },
  });
}

function renderSheetsAndModals(view) {
  const sheetHost = $('sheetHost');
  const modalHost = $('modalHost');

  // ---------- HALF SHEETS ----------
  if (ui.choiceSheet) {
    const cs = ui.choiceSheet;
    sheetHost.classList.add('is-open');
    sheetHost.innerHTML = `
      <div class="sheet-mask" id="xuanMask" style="z-index:75;">
        <div class="sheet-panel">
          <div class="sheet-handle"></div>
          <div class="sheet-head">
            <span class="sheet-title">${escapeHtml(cs.title)}</span>
            <button class="sheet-close" id="btnCloseXuan">取消</button>
          </div>
          ${cs.mode === 'input' ? `
            <div class="xuan-input-box">
              <input id="xuanInput" maxlength="14" value="${escapeHtml(cs.inputValue || '')}" placeholder="给小院起个雅致名字…" />
            </div>
            <div class="prompt-row">
              ${(cs.presets || []).map((p) => `<button class="prompt-chip" data-xpreset="${escapeHtml(p)}">${escapeHtml(p)}</button>`).join('')}
            </div>
            <button class="btn-primary" id="btnConfirmXuan">定下院名</button>
          ` : `
            <div class="xuan-option-list">
              ${(cs.options || []).map((opt) => `
                <button class="xuan-option-card ${cs.selectedValue === opt.value ? 'is-selected' : ''}" data-xopt="${escapeHtml(opt.value)}">
                  ${opt.thumb ? `<img class="xuan-option-thumb" src="${opt.thumb}" alt="" />` : ''}
                  <span class="xuan-option-copy">
                    <span class="xuan-option-label">${escapeHtml(opt.label)}</span>
                    ${opt.subtitle ? `<span class="xuan-option-sub">${escapeHtml(opt.subtitle)}</span>` : ''}
                  </span>
                  ${cs.selectedValue === opt.value ? `<span class="xuan-check-seal">选</span>` : (opt.badge ? `<span class="xuan-option-sub">${escapeHtml(opt.badge)}</span>` : '')}
                </button>
              `).join('')}
            </div>
          `}
        </div>
      </div>
    `;
    $('xuanMask').onclick = (e) => { if (e.target.id === 'xuanMask') { ui.choiceSheet = null; render(); } };
    $('btnCloseXuan').onclick = () => { ui.choiceSheet = null; render(); };
    if (cs.mode === 'input') {
      sheetHost.querySelectorAll('[data-xpreset]').forEach((el) => {
        el.onclick = () => { const inp = $('xuanInput'); if (inp) inp.value = el.dataset.xpreset; };
      });
      $('btnConfirmXuan').onclick = () => {
        const val = ($('xuanInput')?.value || '').trim();
        if (!val) { showToast('请先写个院名'); return; }
        const cb = cs.onConfirm;
        ui.choiceSheet = null;
        if (cb) cb(val);
        render();
      };
    } else {
      sheetHost.querySelectorAll('[data-xopt]').forEach((el) => {
        el.onclick = () => {
          const val = el.dataset.xopt;
          const cb = cs.onSelect;
          ui.choiceSheet = null;
          if (cb) cb(val);
          render();
        };
      });
    }
  } else if (ui.setupOpen) {
    sheetHost.classList.add('is-open');
    const editingExisting = Boolean(view);
    const unlockPreset = UNLOCK_TIME_PRESETS[ui.setupDraft.unlockIdx] || UNLOCK_TIME_PRESETS[0];

    sheetHost.innerHTML = `
      <div class="sheet-mask" id="setupMask">
        <div class="sheet-panel" id="setupPanel">
          <div class="sheet-handle"></div>
          <div class="sheet-head">
            <span class="sheet-title">${editingExisting ? '换装点缀小院' : '布置我的新春灯院'}</span>
            <button class="sheet-close" id="btnCloseSetup">收起</button>
          </div>

          <div class="skin-grid">
            ${COURTYARD_SKINS.map((sk) => `
              <div class="skin-card ${ui.setupDraft.skinId === sk.id ? 'is-active' : ''}" data-pick-skin="${sk.id}">
                <img src="${sk.image}" alt="${escapeHtml(sk.label)}" />
                <span>${escapeHtml(sk.label)}</span>
              </div>
            `).join('')}
          </div>

          <div class="plaque-strip">
            ${PLAQUE_PRESETS.slice(0, 6).map((p) => `
              <button class="plaque-chip ${ui.setupDraft.plaque === p ? 'is-active' : ''}" data-pick-plaque="${p}">${escapeHtml(p)}</button>
            `).join('')}
          </div>

          <div class="meta-row">
            <button class="meta-pill" id="btnDraftTitle"><span>${escapeHtml(ui.setupDraft.title)}</span><span>›</span></button>
            <button class="meta-pill is-accent" id="btnDraftUnlock"><span>${escapeHtml(unlockPreset.label)}</span><span>›</span></button>
          </div>

          <button class="btn-primary" id="btnConfirmSetup">${editingExisting ? '保存布置' : '点亮我的小院'}</button>
        </div>
      </div>
    `;

    $('setupMask').onclick = (e) => { if (e.target.id === 'setupMask') { ui.setupOpen = false; render(); } };
    $('btnCloseSetup').onclick = () => { ui.setupOpen = false; render(); };
    sheetHost.querySelectorAll('[data-pick-skin]').forEach((el) => {
      el.onclick = () => { ui.setupDraft.skinId = el.dataset.pickSkin; render(); };
    });
    sheetHost.querySelectorAll('[data-pick-plaque]').forEach((el) => {
      el.onclick = () => { ui.setupDraft.plaque = el.dataset.pickPlaque; render(); };
    });
    $('btnDraftTitle').onclick = () => {
      ui.choiceSheet = {
        mode: 'input',
        title: '给小院起个名字',
        inputValue: ui.setupDraft.title,
        presets: ['我的新春灯院', '山海皆安小院', '岁岁长乐亭', '万家灯火处'],
        onConfirm: (v) => { if (v) ui.setupDraft.title = v.slice(0, 14); },
      };
      render();
    };
    $('btnDraftUnlock').onclick = () => {
      ui.choiceSheet = {
        mode: 'select',
        title: '择定拆灯签时刻',
        options: UNLOCK_TIME_PRESETS.map((u, idx) => ({ value: String(idx), label: u.label, badge: idx === 0 ? '推荐' : '' })),
        selectedValue: String(ui.setupDraft.unlockIdx),
        onSelect: (val) => { ui.setupDraft.unlockIdx = Number(val) || 0; },
      };
      render();
    };
    $('btnConfirmSetup').onclick = () => {
      const preset = UNLOCK_TIME_PRESETS[ui.setupDraft.unlockIdx] || UNLOCK_TIME_PRESETS[0];
      if (editingExisting) {
        repo.updateSceneSettings(view.scene.id, {
          skinId: ui.setupDraft.skinId,
          plaque: ui.setupDraft.plaque,
          title: ui.setupDraft.title,
          revealAt: preset.timestamp,
        });
        showToast('小院布置已更新');
      } else {
        repo.createScene({
          title: ui.setupDraft.title,
          plaque: ui.setupDraft.plaque,
          skinId: ui.setupDraft.skinId,
          mode: 'personal',
          revealAt: preset.timestamp,
          withStarterDemo: true,
        });
        showToast('小院已点亮');
      }
      ui.setupOpen = false;
      render();
    };
  } else if (ui.composerOpen && view) {
    sheetHost.classList.add('is-open');
    const d = ui.composerDraft;
    const filtered = LANTERN_ASSETS.filter((l) => l.category === d.category);
    const activeLantern = getLanternById(d.lanternId);

    sheetHost.innerHTML = `
      <div class="sheet-mask" id="compMask">
        <div class="sheet-panel">
          <div class="sheet-handle"></div>
          <div class="sheet-head">
            <span class="sheet-title">${ui.composerStep === 1 ? '1 / 2 · 挑一盏花灯' : '2 / 2 · 写句心里话'}</span>
            <button class="sheet-close" id="btnCloseComp">关闭</button>
          </div>

          ${ui.composerStep === 1 ? `
            <div class="seg-tabs">
              <button class="seg-tab ${d.category === 'festive' ? 'is-active' : ''}" data-ccat="festive">传统瑞灯</button>
              <button class="seg-tab ${d.category === 'vibe' ? 'is-active' : ''}" data-ccat="vibe">趣味烟火</button>
              <button class="seg-tab ${d.category === 'diy' ? 'is-active' : ''}" data-ccat="diy">亲手绘灯</button>
            </div>

            ${d.category === 'diy' ? `
              <div class="diy-workshop-card">
                <div class="diy-preview-box">
                  <img class="base" src="/design/source/lanterns/lantern_diy.svg" alt="" />
                  ${d.diyDataUrl ? `<img class="stroke" src="${d.diyDataUrl}" alt="" />` : ''}
                </div>
                <div class="diy-copy-col">
                  <div class="diy-copy-title">素宣绘灯</div>
                  <div class="diy-copy-sub">提笔勾一盏手写花灯，落款挂入夜院</div>
                  <button class="btn-gold" id="btnOpenDrawCanvas">${d.diyDataUrl ? '重新绘制' : '打开素宣画板'}</button>
                </div>
              </div>
            ` : `
              <div class="lantern-grid">
                ${filtered.map((item) => `
                  <div class="lantern-pick-card ${d.lanternId === item.id ? 'is-active' : ''}" data-pick-lantern="${item.id}">
                    <img src="${item.image}" alt="${escapeHtml(item.label)}" />
                    <span>${escapeHtml(item.label)}</span>
                  </div>
                `).join('')}
              </div>
            `}

            <button class="btn-primary" id="btnCompNext">下一步</button>
          ` : `
            <div class="prompt-row">
              ${BLESSING_PROMPTS.map((p) => `<button class="prompt-chip ${d.message.includes(p.text) ? 'is-picked' : ''}" data-pick-prompt="${escapeHtml(p.text)}">${escapeHtml(p.short)}</button>`).join('')}
            </div>

            <div class="note-box">
              <textarea id="compTextarea" class="note-textarea" maxlength="120" placeholder="写下想对 TA 说的话…">${escapeHtml(d.message)}</textarea>
              <div class="note-meta">
                <div class="signer-wrap">
                  <span style="font-size:13.5px; color:var(--ink-3)">落款</span>
                  ${d.isAnonymous
                    ? `<span style="font-size:14px; color:var(--crimson); font-weight:600">神秘点灯人</span>`
                    : `<input id="compSender" class="signer-input" maxlength="12" value="${escapeHtml(d.senderName)}" placeholder="怎么称呼" />`}
                </div>
                ${view.scene.allowAnonymous
                  ? `<button class="anon-toggle ${d.isAnonymous ? 'is-on' : ''}" id="btnToggleCompAnon">匿名送灯</button>`
                  : ''}
              </div>
            </div>

            <div class="voucher-strip">
              <button class="voucher-chip ${!d.voucherId ? 'is-active' : ''}" data-pick-voucher="">不附约定卡</button>
              ${VOUCHER_PRESETS.map((v) => `
                <button class="voucher-chip ${d.voucherId === v.id ? 'is-active' : ''}" data-pick-voucher="${v.id}">${escapeHtml(v.shortTitle)}</button>
              `).join('')}
            </div>

            <div class="cta-row">
              <button class="btn-secondary" id="btnCompBack">重选花灯</button>
              <button class="btn-primary" style="flex:1" id="btnCompSubmit">点亮并挂上枝头</button>
            </div>
          `}
        </div>
      </div>
    `;

    $('compMask').onclick = (e) => { if (e.target.id === 'compMask') { ui.composerOpen = false; render(); } };
    $('btnCloseComp').onclick = () => { ui.composerOpen = false; render(); };

    if (ui.composerStep === 1) {
      sheetHost.querySelectorAll('[data-ccat]').forEach((el) => {
        el.onclick = () => {
          d.category = el.dataset.ccat;
          if (d.category === 'diy') d.lanternId = 'lantern_diy';
          else d.lanternId = LANTERN_ASSETS.find((l) => l.category === d.category).id;
          render();
        };
      });
      sheetHost.querySelectorAll('[data-pick-lantern]').forEach((el) => {
        el.onclick = () => { d.lanternId = el.dataset.pickLantern; render(); };
      });
      if ($('btnOpenDrawCanvas')) $('btnOpenDrawCanvas').onclick = () => { ui.handDrawOpen = true; render(); };
      $('btnCompNext').onclick = () => {
        if (d.category === 'diy' && !d.diyDataUrl) {
          ui.handDrawOpen = true;
          render();
          return;
        }
        ui.composerStep = 2;
        render();
      };
    } else {
      $('compTextarea').oninput = (e) => { d.message = e.target.value; };
      if ($('compSender')) $('compSender').oninput = (e) => { d.senderName = e.target.value; };
      if ($('btnToggleCompAnon')) $('btnToggleCompAnon').onclick = () => { d.isAnonymous = !d.isAnonymous; render(); };
      sheetHost.querySelectorAll('[data-pick-prompt]').forEach((el) => {
        el.onclick = () => {
          const cur = d.message.trim();
          d.message = cur ? `${cur}，${el.dataset.pickPrompt}`.slice(0, 120) : el.dataset.pickPrompt;
          render();
        };
      });
      sheetHost.querySelectorAll('[data-pick-voucher]').forEach((el) => {
        el.onclick = () => { d.voucherId = el.dataset.pickVoucher; render(); };
      });
      $('btnCompBack').onclick = () => { ui.composerStep = 1; render(); };
      $('btnCompSubmit').onclick = () => {
        const vPreset = VOUCHER_PRESETS.find((v) => v.id === d.voucherId);
        const res = repo.addContribution({
          sceneId: view.scene.id,
          lanternId: d.lanternId,
          message: d.message,
          senderName: d.senderName,
          isAnonymous: d.isAnonymous,
          preferredPageIndex: ui.courtyardPageIdx,
          preferredSlotIndex: ui.composerSlot,
          customDrawingPath: d.lanternId === 'lantern_diy' ? d.diyDataUrl : '',
          voucher: vPreset ? { title: vPreset.title, note: vPreset.note } : null,
          idempotencyKey: d.idempotencyKey,
        });
        if (!res.ok) {
          showToast(res.error);
          return;
        }
        ui.composerOpen = false;
        ui.courtyardPageIdx = res.data.pageIndex;
        showToast('灯亮啦，暖意已挂上枝头');
        render();
      };
    }
  } else {
    sheetHost.innerHTML = '';
    sheetHost.classList.remove('is-open');
  }

  // ---------- MODALS (Priority: HandDraw -> Fortune -> Reveal -> Poster -> Share) ----------
  if (ui.handDrawOpen) {
    modalHost.classList.add('is-open');
    modalHost.innerHTML = `
      <div class="modal-mask">
        <div class="modal-card">
          <div class="sheet-head">
            <span class="sheet-title">素宣画板</span>
            <button class="sheet-close" id="btnCloseDraw">关闭</button>
          </div>
          <div class="draw-canvas-wrap">
            <img class="draw-lantern-silhouette" src="/design/source/lanterns/lantern_diy.svg" alt="" />
            <span class="draw-guide-hint" id="drawGuideHint">在灯面落墨</span>
            <canvas id="diyDrawCanvas" width="320" height="264"></canvas>
          </div>
          <div class="draw-toolbar">
            <div class="ink-dots">
              ${['#C8362B', '#E8A849', '#2B1E1A'].map((hex) => `
                <button class="ink-dot ${ui.handDrawState.color === hex ? 'is-active' : ''}" data-ink="${hex}" style="background:${hex}"></button>
              `).join('')}
            </div>
            <div class="draw-ops">
              <button class="op-pill" id="btnDrawUndo">撤销</button>
              <button class="op-pill" id="btnDrawClear">清空</button>
            </div>
          </div>
          <button class="btn-primary" id="btnDrawDone">印上素宣灯面</button>
        </div>
      </div>
    `;
    setupHandDrawCanvas();
    return;
  }

  if (ui.fortuneOpen) {
    modalHost.classList.add('is-open');
    const slip = FORTUNE_SLIPS[ui.fortuneIdx];
    modalHost.innerHTML = `
      <div class="modal-mask" id="fortuneMask">
        <div class="modal-card">
          <div class="sheet-head">
            <span style="font-size:15px; font-weight:700; color:var(--crimson)">新年签</span>
            <button class="sheet-close" id="btnCloseFortune">关闭</button>
          </div>
          ${!ui.fortuneDrawn ? `
            <div class="fortune-shaker-stage">
              <img class="fortune-cylinder-img ${ui.fortuneShaking ? 'is-shaking' : ''}" src="/design/source/ui/fortune_cylinder.svg" alt="求签筒" />
              <div style="font-size:17px; font-weight:700; color:var(--ink-1)">诚心一摇 · 请支上签</div>
            </div>
            <button class="btn-primary" id="btnShakeCylinder">${ui.fortuneShaking ? '正在起签…' : '摇一摇求签'}</button>
          ` : `
            <div style="position:relative; border-radius:16px; min-height:298px; display:flex; align-items:center; justify-content:center;">
              <img src="/design/source/ui/fortune_slip_frame.svg" style="position:absolute; inset:0; width:100%; height:100%; object-fit:fill;" alt="" />
              <div style="position:relative; z-index:2; width:100%; max-width:228px; margin:0 auto; padding:36px 14px; text-align:center; display:flex; flex-direction:column; align-items:center; gap:9px; box-sizing:border-box;">
                <span style="padding:4px 14px; border-radius:999px; background:var(--crimson); color:var(--gold-soft); font-size:13px; font-weight:600">${slip.rank} · ${slip.numLabel}</span>
                <div style="font-size:25px; font-weight:700; letter-spacing:3px; color:var(--ink-1)">${slip.title}</div>
                <div style="font-size:15.5px; line-height:1.75; color:var(--ink-1); white-space:pre-line">${slip.poem}</div>
                <img src="/design/source/ui/cloud_divider.svg" style="width:144px; height:14px;" alt="" />
                <div style="font-size:12.5px; line-height:1.58; max-width:214px; color:var(--ink-2)">${slip.goodFor}</div>
              </div>
            </div>
            <div class="cta-row">
              <button class="btn-secondary" id="btnDrawAnotherSlip">再摇一支</button>
              <button class="btn-primary" style="flex:1" id="btnKeepSlip">收下这份好运</button>
            </div>
          `}
        </div>
      </div>
    `;
    $('fortuneMask').onclick = (e) => { if (e.target.id === 'fortuneMask') { ui.fortuneOpen = false; render(); } };
    $('btnCloseFortune').onclick = () => { ui.fortuneOpen = false; render(); };
    if ($('btnShakeCylinder')) $('btnShakeCylinder').onclick = () => {
      if (ui.fortuneShaking) return;
      ui.fortuneShaking = true;
      render();
      setTimeout(() => {
        ui.fortuneShaking = false;
        ui.fortuneDrawn = true;
        ui.fortuneIdx = Math.floor(Math.random() * FORTUNE_SLIPS.length);
        render();
      }, 440);
    };
    if ($('btnDrawAnotherSlip')) $('btnDrawAnotherSlip').onclick = () => {
      ui.fortuneDrawn = false;
      ui.fortuneShaking = true;
      render();
      setTimeout(() => {
        ui.fortuneShaking = false;
        ui.fortuneDrawn = true;
        ui.fortuneIdx = (ui.fortuneIdx + 1 + Math.floor(Math.random() * (FORTUNE_SLIPS.length - 1))) % FORTUNE_SLIPS.length;
        render();
      }, 420);
    };
    if ($('btnKeepSlip')) $('btnKeepSlip').onclick = () => { ui.fortuneOpen = false; showToast(`已收下「${slip.title}」`); render(); };
    return;
  }

  if (ui.revealOpen && view) {
    modalHost.classList.add('is-open');
    const list = view.contributions;
    const idx = Math.max(0, list.findIndex((c) => c.id === ui.revealId));
    const item = list[idx];
    if (!item) { ui.revealOpen = false; modalHost.innerHTML = ''; modalHost.classList.remove('is-open'); return; }
    const isOwner = view.viewerRole === 'owner';

    modalHost.innerHTML = `
      <div class="modal-mask" id="revealMask">
        <div class="modal-card">
          <div class="card-head">
            <div class="card-lantern-badge">
              <img class="base" src="${item.lanternImage}" alt="" />
              ${item.customDrawingPath ? `<img class="diy" src="${item.customDrawingPath}" alt="" />` : ''}
            </div>
            <div class="card-head-meta">
              <div class="card-sender">${escapeHtml(item.senderDisplay)}</div>
            </div>
            <div class="seal-stamp ${(item.isLocked || !item.isUnsealed) ? 'is-wax' : ''}">
              <img src="/design/source/ui/${(item.isLocked || !item.isUnsealed) ? 'seal_frame_locked.svg' : 'seal_frame_open.svg'}" alt="" />
              <span>${item.isLocked ? '封缄' : (item.isUnsealed ? '吉印' : '启封')}</span>
            </div>
          </div>

          <img class="cloud-divider" src="/design/source/ui/cloud_divider.svg" alt="" />

          ${item.isLocked ? `
            <div class="locked-box" style="padding:14px;">
              <img src="/design/source/ui/envelope_sealed.svg" style="width:154px; height:116px;" alt="" />
              <div class="lock-title">${escapeHtml(formatUnlockDateLabel(view.scene.revealAt))} 揭晓</div>
            </div>
          ` : (!item.isUnsealed ? `
            <div class="locked-box" style="padding:16px; border-color:var(--crimson); background:#FFF9EC;">
              <img src="/design/source/ui/envelope_sealed.svg" style="width:160px; height:120px; filter:drop-shadow(0 6px 14px rgba(180,45,38,0.22)); cursor:pointer;" id="imgWaxEnvelopeTap" alt="点击启封火漆信" />
              <div class="lock-title">除夕夜已至 · 轻点火漆拆封</div>
            </div>
          ` : `
            <div class="quote-box">“${escapeHtml(item.message)}”</div>
            ${item.voucher ? `
              <div class="ticket-box">
                <img src="/design/source/ui/${item.voucher.status === 'redeemed' ? 'voucher_ticket_redeemed_bg.svg' : 'voucher_ticket_bg.svg'}" alt="" />
                <div class="ticket-title">${escapeHtml(item.voucher.title)}</div>
                <div class="ticket-act">
                  ${item.voucher.status === 'active'
                    ? `<button class="tear-btn" id="btnRevealTear">撕票核销</button>`
                    : `<span class="redeemed-tag">已兑现</span>`}
                </div>
              </div>
            ` : ''}
          `)}

          ${list.length > 1 ? `
            <div class="pager-row">
              <button class="pager-nav ${idx <= 0 ? 'is-disabled' : ''}" id="btnRevealPrev">‹ 上一盏</button>
              <span>第 ${idx + 1} / ${list.length} 盏</span>
              <button class="pager-nav ${idx >= list.length - 1 ? 'is-disabled' : ''}" id="btnRevealNext">下一盏 ›</button>
            </div>
          ` : ''}

          ${!item.isLocked && !item.isUnsealed
            ? `<button class="btn-primary" id="btnUnsealWax">轻点朱砂火漆 · 拆看心意</button>`
            : `<button class="btn-primary" id="btnRevealClose">${item.isLocked ? '静候拆信' : '收进收藏'}</button>`}

          <div class="gov-row">
            ${(isOwner || item.isOwnVisitorItem) ? `<button class="gov-danger" id="btnRevealDel">收起这盏灯</button>` : ''}
            <button id="btnRevealReport">内容反馈</button>
          </div>
        </div>
      </div>
    `;

    $('revealMask').onclick = (e) => { if (e.target.id === 'revealMask') { ui.revealOpen = false; render(); } };
    if ($('btnRevealClose')) $('btnRevealClose').onclick = () => { ui.revealOpen = false; render(); };
    const handleUnseal = () => {
      repo.markContributionOpened(view.scene.id, item.id);
      showToast('吉印已启 · 展开暖心长信');
      render();
    };
    if ($('btnUnsealWax')) $('btnUnsealWax').onclick = handleUnseal;
    if ($('imgWaxEnvelopeTap')) $('imgWaxEnvelopeTap').onclick = handleUnseal;
    if ($('btnRevealPrev')) $('btnRevealPrev').onclick = () => { ui.revealId = list[idx - 1].id; render(); };
    if ($('btnRevealNext')) $('btnRevealNext').onclick = () => { ui.revealId = list[idx + 1].id; render(); };
    if ($('btnRevealTear')) $('btnRevealTear').onclick = () => {
      const r = repo.redeemVoucher(view.scene.id, item.id);
      showToast(r.ok ? '已撕下票根兑现' : r.error);
      render();
    };
    if ($('btnRevealDel')) $('btnRevealDel').onclick = () => showWxModal({
      title: '收起这盏灯', desc: '收起后将不再展示于小院中，确定吗？', confirmText: '收起',
      onConfirm: () => { repo.deleteContribution(view.scene.id, item.id); ui.revealOpen = false; showToast('已收起'); render(); },
    });
    if ($('btnRevealReport')) $('btnRevealReport').onclick = () => showToast('已收到内容反馈，感谢维护小院');
    return;
  }

  if (ui.posterOpen && view) {
    modalHost.classList.add('is-open');
    modalHost.innerHTML = `
      <div class="modal-mask" id="posterMask">
        <div class="modal-card">
          <div class="sheet-head">
            <span class="sheet-title">新春年画纪念页</span>
            <button class="sheet-close" id="btnClosePoster">关闭</button>
          </div>
          <div style="background:#240D12; border-radius:14px; padding:10px; display:flex; justify-content:center;">
            <canvas id="posterCanvas" width="290" height="435" style="width:272px; height:408px; border-radius:10px; background:#F7EFDF;"></canvas>
          </div>
          <button class="btn-primary" id="btnSavePoster">保存高清年画到本地</button>
        </div>
      </div>
    `;
    $('posterMask').onclick = (e) => { if (e.target.id === 'posterMask') { ui.posterOpen = false; render(); } };
    $('btnClosePoster').onclick = () => { ui.posterOpen = false; render(); };
    $('btnSavePoster').onclick = () => { ui.posterOpen = false; showToast('年画海报已存入相册'); render(); };
    drawPosterCanvas(view);
    return;
  }

  if (ui.shareCardOpen && view) {
    modalHost.classList.add('is-open');
    modalHost.innerHTML = `
      <div class="modal-mask" id="shareMask">
        <div class="modal-card">
          <div class="sheet-head">
            <span class="sheet-title">微信分享卡片预览 (5:4)</span>
            <button class="sheet-close" id="btnCloseShare">关闭</button>
          </div>
          <div style="border-radius:14px; overflow:hidden; border:1px solid var(--border); background:var(--paper);">
            <img src="/miniprogram/assets/share/share_cover.jpg" style="width:100%; height:180px; object-fit:cover; display:block;" alt="" />
            <div style="padding:12px;">
              <div style="font-size:15px; font-weight:700">快来帮「${escapeHtml(view.scene.title)}」挂一盏新春花灯</div>
              <div style="font-size:12px; color:var(--ink-3); margin-top:4px">微信小程序 · 一院暖灯</div>
            </div>
          </div>
          <button class="btn-primary" id="btnSimFriendEnter">模拟好友点开这张卡片 ›</button>
        </div>
      </div>
    `;
    $('shareMask').onclick = (e) => { if (e.target.id === 'shareMask') { ui.shareCardOpen = false; render(); } };
    $('btnCloseShare').onclick = () => { ui.shareCardOpen = false; render(); };
    $('btnSimFriendEnter').onclick = () => {
      ui.shareCardOpen = false;
      repo.updatePreferences({ mockViewerRole: 'visitor', mockVisitorInviteToken: view.scene.inviteToken });
      showToast('已切换为好友点开分享卡片的视角');
      render();
    };
    return;
  }

  modalHost.innerHTML = '';
  modalHost.classList.remove('is-open');
}

function openComposer(slotIdx) {
  clearToast();
  ui.composerOpen = true;
  ui.composerStep = 1;
  ui.composerSlot = slotIdx;
  ui.composerDraft.message = '';
  ui.composerDraft.idempotencyKey = `idem_${Date.now()}_${Math.floor(Math.random() * 9999)}`;
  render();
}

function openFortune() {
  clearToast();
  ui.fortuneOpen = true;
  ui.fortuneDrawn = false;
  ui.fortuneShaking = false;
  render();
}

function setupHandDrawCanvas() {
  const canvas = $('diyDrawCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const redraw = () => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const hint = $('drawGuideHint');
    if (hint) hint.style.display = ui.handDrawState.strokes.length > 0 ? 'none' : 'block';
    for (const s of ui.handDrawState.strokes) {
      if (!s.pts.length) continue;
      ctx.strokeStyle = s.color;
      ctx.lineWidth = s.width;
      ctx.beginPath();
      ctx.moveTo(s.pts[0].x, s.pts[0].y);
      for (let i = 1; i < s.pts.length - 1; i++) {
        const xc = (s.pts[i].x + s.pts[i + 1].x) / 2;
        const yc = (s.pts[i].y + s.pts[i + 1].y) / 2;
        ctx.quadraticCurveTo(s.pts[i].x, s.pts[i].y, xc, yc);
      }
      const last = s.pts[s.pts.length - 1];
      ctx.lineTo(last.x, last.y);
      ctx.stroke();
    }
  };
  redraw();

  let active = null;
  const getPt = (e) => {
    const r = canvas.getBoundingClientRect();
    const t = e.touches && e.touches[0] ? e.touches[0] : e;
    return { x: ((t.clientX - r.left) / r.width) * canvas.width, y: ((t.clientY - r.top) / r.height) * canvas.height };
  };
  const startStroke = (e) => {
    if (active) return;
    active = { color: ui.handDrawState.color, width: ui.handDrawState.width, pts: [getPt(e)] };
    ui.handDrawState.strokes.push(active);
    redraw();
  };
  const moveStroke = (e) => {
    if (!active) return;
    active.pts.push(getPt(e));
    redraw();
  };
  const endStroke = () => { active = null; };

  canvas.onpointerdown = (e) => { try { canvas.setPointerCapture(e.pointerId); } catch {} startStroke(e); };
  canvas.onpointermove = moveStroke;
  canvas.onpointerup = endStroke;
  canvas.onmousedown = startStroke;
  canvas.onmousemove = moveStroke;
  canvas.onmouseup = endStroke;
  canvas.ontouchstart = (e) => { e.preventDefault(); startStroke(e); };
  canvas.ontouchmove = (e) => { e.preventDefault(); moveStroke(e); };
  canvas.ontouchend = endStroke;

  $('btnCloseDraw').onclick = () => { ui.handDrawOpen = false; render(); };
  $('btnDrawUndo').onclick = () => { ui.handDrawState.strokes.pop(); redraw(); };
  $('btnDrawClear').onclick = () => { ui.handDrawState.strokes = []; redraw(); };
  document.querySelectorAll('[data-ink]').forEach((el) => {
    el.onclick = () => { ui.handDrawState.color = el.dataset.ink; render(); };
  });
  $('btnDrawDone').onclick = () => {
    if (ui.handDrawState.strokes.length === 0) {
      showToast('先在素宣灯面上画几笔吧');
      return;
    }
    // Crop tightly around the cream rice-paper writing panel (centered inside 320x264 canvas)
    const crop = document.createElement('canvas');
    crop.width = 180;
    crop.height = 172;
    const cctx = crop.getContext('2d');
    cctx.drawImage(canvas, 100, 72, 120, 114, 0, 0, 180, 172);
    ui.composerDraft.diyDataUrl = crop.toDataURL('image/png');
    ui.composerDraft.lanternId = 'lantern_diy';
    ui.handDrawOpen = false;
    ui.composerStep = 2;
    showToast('已印上素宣灯面');
    render();
  };
}

function loadCanvasImg(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

async function drawPosterCanvas(view) {
  const canvas = $('posterCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;

  // 1. Museum Xuan-paper scroll backing
  const paperGrad = ctx.createLinearGradient(0, 0, 0, h);
  paperGrad.addColorStop(0, '#FBF6EA');
  paperGrad.addColorStop(1, '#EFE2C9');
  ctx.fillStyle = paperGrad;
  ctx.fillRect(0, 0, w, h);

  // Subtle double gilt + crimson frame
  ctx.strokeStyle = '#C99038';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(8, 8, w - 16, h - 16);
  ctx.strokeStyle = 'rgba(180, 45, 38, 0.55)';
  ctx.lineWidth = 0.9;
  ctx.strokeRect(12, 12, w - 24, h - 24);

  // Geometric corner huiwen filigree
  ctx.strokeStyle = '#B42D26';
  ctx.lineWidth = 1.3;
  [[15, 15, 1, 1], [w - 15, 15, -1, 1], [15, h - 15, 1, -1], [w - 15, h - 15, -1, -1]].forEach(([cx, cy, dx, dy]) => {
    ctx.beginPath();
    ctx.moveTo(cx, cy + dy * 14);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx + dx * 14, cy);
    ctx.stroke();
  });

  // Load courtyard skin + live lanterns on active page
  const pageItems = view.contributions.filter((c) => c.pageIndex === ui.courtyardPageIdx);
  const [skinImg, ...lanternImgs] = await Promise.all([
    loadCanvasImg(getSkinById(view.scene.skinId).image),
    ...pageItems.map((it) => loadCanvasImg(it.lanternImage)),
  ]);
  const customImgs = await Promise.all(
    pageItems.map((it) => (it.customDrawingPath ? loadCanvasImg(it.customDrawingPath) : Promise.resolve(null))),
  );

  // 2. Crisp Rounded Scroll Courtyard Window (seamlessly uses artwork's own Moon Gate arch!)
  const gateX = 22;
  const gateY = 30;
  const gateW = w - 44;
  const gateH = 314;

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(gateX, gateY, gateW, gateH, 14);
  ctx.closePath();
  ctx.clip();

  if (skinImg) {
    ctx.drawImage(skinImg, gateX, gateY, gateW, gateH);
  } else {
    ctx.fillStyle = '#240D12';
    ctx.fillRect(gateX, gateY, gateW, gateH);
  }

  // Warm ambient overlay
  const glow = ctx.createRadialGradient(gateX + gateW / 2, gateY + gateH * 0.48, 12, gateX + gateW / 2, gateY + gateH * 0.48, gateW * 0.72);
  glow.addColorStop(0, 'rgba(255, 206, 118, 0.22)');
  glow.addColorStop(1, 'rgba(28, 10, 12, 0.14)');
  ctx.fillStyle = glow;
  ctx.fillRect(gateX, gateY, gateW, gateH);

  // Composite each hung lantern cleanly inside the artwork's Moon Gate window (scaled slightly inward so all tassels stay above arch floor)
  pageItems.forEach((item, i) => {
    const slot = COURTYARD_SLOTS.find((s) => s.slotIndex === item.slotIndex);
    const lImg = lanternImgs[i];
    if (!slot || !lImg) return;
    const lx = gateX + (slot.x / 100) * gateW;
    const ly = gateY + ((slot.y - 4) / 100) * gateH;
    const lw = 35 * slot.scale;
    const lh = 57 * slot.scale;

    ctx.strokeStyle = 'rgba(232, 186, 108, 0.85)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(lx, ly - 12);
    ctx.lineTo(lx, ly);
    ctx.stroke();

    const halo = ctx.createRadialGradient(lx, ly + lh * 0.42, 2, lx, ly + lh * 0.42, lw * 0.68);
    halo.addColorStop(0, 'rgba(255, 224, 150, 0.46)');
    halo.addColorStop(1, 'rgba(255, 224, 150, 0)');
    ctx.fillStyle = halo;
    ctx.fillRect(lx - lw, ly - 8, lw * 2, lh + 16);

    ctx.drawImage(lImg, lx - lw / 2, ly, lw, lh);
    if (customImgs[i]) {
      ctx.drawImage(customImgs[i], lx - lw * 0.21, ly + lh * 0.28, lw * 0.42, lh * 0.34);
    }
  });
  ctx.restore();

  // Gilt-rimmed frame around courtyard window
  ctx.beginPath();
  ctx.roundRect(gateX, gateY, gateW, gateH, 14);
  ctx.closePath();
  ctx.strokeStyle = '#C99038';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // 3. Plaque Crest at Top Frame Edge
  const pw = 104;
  const ph = 26;
  const px = (w - pw) / 2;
  const py = 17;
  ctx.fillStyle = '#9D1D17';
  ctx.strokeStyle = '#E5B55C';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.roundRect(px, py, pw, ph, 6);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#FCE8B6';
  ctx.font = 'bold 13px "Noto Serif SC", "STZhongsong", "华文中宋", "STSong", "FangSong", "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(view.scene.plaque || '灯火可亲', w / 2, py + 17.5);

  // 4. Bottom Colophon & Vermilion Square Seal Chop
  ctx.textAlign = 'left';
  ctx.fillStyle = '#332520';
  ctx.font = 'bold 16px "Noto Serif SC", "STZhongsong", "华文中宋", "STSong", "FangSong", "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillText((view.scene.title || '我的新春灯院').slice(0, 12), 24, 372);

  ctx.fillStyle = '#B42D26';
  ctx.font = '600 11.5px "Noto Serif SC", "STZhongsong", "华文中宋", "STSong", "FangSong", "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillText(`2027 丁未新春 · 共挂 ${view.count} 盏暖灯`, 24, 391);

  ctx.fillStyle = '#6E5950';
  ctx.font = '10.5px "Noto Serif SC", "STZhongsong", "华文中宋", "STSong", "FangSong", "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillText(`${formatUnlockDateLabel(view.scene.revealAt)} 同启 · 微信小程序「一院暖灯」`, 24, 408);

  // Square Zhuwen Seal Chop (bottom right)
  const sx = w - 62;
  const sy = 360;
  ctx.fillStyle = '#B42D26';
  ctx.beginPath();
  ctx.roundRect(sx, sy, 40, 40, 5);
  ctx.fill();
  ctx.strokeStyle = '#F7EFDF';
  ctx.lineWidth = 1.2;
  ctx.strokeRect(sx + 3.5, sy + 3.5, 33, 33);
  ctx.fillStyle = '#FFF7DF';
  ctx.font = 'bold 10.5px "Noto Serif SC", "STZhongsong", "华文中宋", "STSong", "FangSong", "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('丁未', sx + 20, sy + 16.5);
  ctx.fillText('暖灯', sx + 20, sy + 31);
  ctx.textAlign = 'left';
}

function syncInspector(view) {
  $('inspStateLog').textContent = JSON.stringify({
    page: ui.page,
    courtyardPageIdx: ui.courtyardPageIdx,
    hasScene: Boolean(view && !view.inviteRevoked),
    sceneId: view?.scene?.id || null,
    viewerRole: repo.state.preferences.mockViewerRole,
    mockForceUnlocked: repo.state.preferences.mockForceUnlocked,
    lanternCount: view?.count ?? 0,
    totalPages: view?.totalPages ?? 1,
    totalSavedScenes: repo.getAllMyScenes().length,
  }, null, 2);
}

function render() {
  const myId = repo.getMySceneId();
  const prefs = repo.state.preferences;
  const view = myId ? repo.getSceneView(myId, prefs.mockViewerRole) : null;
  $('wxStatusBar')?.classList.toggle('is-light-ink', Boolean(ui.page === 'courtyard' && view && view.inviteRevoked));

  renderNavBar(view);
  if (ui.page === 'keepsakes') renderKeepsakesPage(view);
  else if (ui.page === 'settings') renderSettingsPage(view);
  else renderCourtyardPage(view);

  renderSheetsAndModals(view);
  syncInspector(view);
}

// Bind Simulator Inspector Controls (Strictly outside mobile viewport)
document.querySelectorAll('[data-set-device]').forEach((btn) => {
  btn.onclick = () => {
    document.querySelectorAll('[data-set-device]').forEach((b) => b.classList.remove('is-active'));
    btn.classList.add('is-active');
    $('deviceFrame').dataset.device = btn.dataset.setDevice;
  };
});

$('btnShareTrigger').onclick = () => {
  const myId = repo.getMySceneId();
  if (!myId) return showToast('先布置小院再转发给好友吧');
  ui.shareCardOpen = true;
  render();
};
$('btnCapsuleHome').onclick = () => { ui.page = 'courtyard'; ui.setupOpen = false; ui.composerOpen = false; ui.revealOpen = false; ui.fortuneOpen = false; render(); };

$('btnSimVisitor').onclick = () => {
  const myId = repo.getMySceneId();
  const s = myId ? repo.state.scenes[myId] : null;
  repo.updatePreferences({
    mockViewerRole: 'visitor',
    mockVisitorInviteToken: s ? s.inviteToken : '',
  });
  ui.page = 'courtyard';
  render();
  showToast('已切至好友视角');
};
$('btnSimOwner').onclick = () => { repo.updatePreferences({ mockViewerRole: 'owner' }); ui.page = 'courtyard'; render(); showToast('已切回院主视角'); };
$('btnSimLock').onclick = () => { repo.updatePreferences({ mockForceUnlocked: false }); render(); showToast('时间锁：封缄态'); };
$('btnSimUnlock').onclick = () => { repo.updatePreferences({ mockForceUnlocked: true }); render(); showToast('时间锁：除夕解封态'); };
$('btnSimFill9').onclick = () => {
  const id = repo.getMySceneId();
  if (!id) return showToast('请先点「布置我的新春灯院」');
  repo.bulkFillLanterns(id, 9);
  render();
  showToast('已加挂 9 盏灯，可左右翻看第 2 进');
};
$('btnSimEmpty').onclick = () => {
  const id = repo.getMySceneId();
  if (!id) return showToast('请先布置小院');
  repo.clearContributions(id);
  ui.courtyardPageIdx = 0;
  render();
  showToast('已清空灯盏（空院测试态）');
};
$('btnSimRevoke').onclick = () => {
  const id = repo.getMySceneId();
  if (!id) return showToast('请先布置小院');
  repo.revokeInviteToken(id);
  showToast('已重置分享凭证');
  render();
};
$('btnSimReset').onclick = () => {
  repo.resetAll();
  ui.page = 'courtyard';
  ui.courtyardPageIdx = 0;
  ui.setupOpen = false;
  ui.composerOpen = false;
  ui.revealOpen = false;
  ui.fortuneOpen = false;
  render();
  showToast('已回到首次新用户状态');
};

render();
