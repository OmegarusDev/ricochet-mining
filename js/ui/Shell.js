import {
  SECTORS,
  UPGRADE_DEFS,
  groupedUpgrades,
  isUnlocked,
  requirementList,
  requirementText,
  sectorUnlockNeed,
  TAB_META,
  upgradeCost
} from './Upgrades.js';
import { formatCredits, formatDuration } from '../engine/GameEngine.js';
import { StorageManager } from '../engine/StorageManager.js';
import { isStandaloneDisplay } from '../pwa.js';
import { ASTEROID_TIERS } from '../content/Rocks.js';
import { companyRank, MILESTONES } from '../content/Campaign.js';

const HOLD_MS = 2200;

const LOOP_BUYS = new Set([
  'laser_power',
  'faster_shots',
  'more_rocks',
  'rocks_sooner',
  'bigger_field',
  'harder_hits',
  'drone_license',
  'more_haulers',
  'faster_haulers',
  'faster_dump'
]);

function isIdleRead(value) {
  const raw = String(value ?? '')
    .replace(/−/g, '-')
    .replace(/,/g, '')
    .trim();
  if (!raw) {
    return true;
  }
  const s = raw.toLowerCase();
  if (s === 'off') {
    return true;
  }
  if (s.startsWith('×') || s.startsWith('x')) {
    const n = Number(s.slice(1));
    return Number.isFinite(n) && Math.abs(n - 1) < 0.005;
  }
  const n = parseFloat(s.replace(/^[+$]/, ''));
  return Number.isFinite(n) && Math.abs(n) < 0.005;
}

function readoutState(view) {
  const idle = !view.maxed && isIdleRead(view.now);
  const same = !view.maxed && String(view.now) === String(view.next);
  return {
    hideNow: idle,
    hideStep: view.maxed || same,
    hideArr: idle
  };
}

export class Shell {
  constructor(engine) {
    this.engine = engine;
    this.activeTab = 'tap';
    this._desktopMq = window.matchMedia('(min-width: 900px)');
    this.sheetOpen = this._desktopMq.matches;
    this.jobsOpen = false;
    this.holdTimer = 0;
    this.holding = false;
    this.installEvent = null;
    this._jobsSig = '';
    this._toastSig = '';
    this._treesBuilt = false;
    this._sectorSig = '';
    this.tabButtons = [...document.querySelectorAll('.tab')];
    this.tabsEl = document.getElementById('tabs');
    this.els = {
      credits: document.getElementById('stat-credits'),
      rate: document.getElementById('stat-rate'),
      cargo: document.getElementById('stat-cargo'),
      rank: document.getElementById('stat-rank'),
      miles: document.getElementById('stat-milestones'),
      sectorBadge: document.getElementById('sector-badge'),
      deploy: document.getElementById('btn-deploy'),
      canvasWrap: document.getElementById('canvas-wrap'),
      playfield: document.getElementById('playfield'),
      canvas: document.getElementById('game-canvas'),
      app: document.getElementById('app'),
      hud: document.getElementById('hud'),
      shop: document.getElementById('shop'),
      handle: document.getElementById('sheet-handle'),
      sheetLabel: document.getElementById('sheet-label'),
      nextBuy: document.getElementById('btn-next-buy'),
      nextBuyLabel: document.getElementById('next-buy-label'),
      deployHint: document.getElementById('deploy-hint'),
      deployLabel: document.getElementById('deploy-label'),
      jobBtn: document.getElementById('btn-jobs'),
      jobPip: document.getElementById('job-pip'),
      jobsBlind: document.getElementById('jobs-blind'),
      jobsPanel: document.getElementById('jobs-panel'),
      jobsClose: document.getElementById('jobs-close'),
      jobsScrim: document.getElementById('jobs-scrim'),
      jobsHandle: document.getElementById('jobs-handle'),
      tap: document.getElementById('tab-tap'),
      fleet: document.getElementById('tab-fleet'),
      haul: document.getElementById('tab-haul'),
      sector: document.getElementById('tab-sector'),
      scan: document.getElementById('tab-scan'),
      jobs: document.getElementById('jobs-board'),
      sheetBody: document.getElementById('sheet-body'),
      volume: document.getElementById('sfx-volume'),
      volumeValue: document.getElementById('sfx-volume-value'),
      speed: document.getElementById('game-speed'),
      haptics: document.getElementById('set-haptics'),
      numbers: document.getElementById('set-numbers'),
      motion: document.getElementById('set-motion'),
      ledger: document.getElementById('stat-ledger'),
      tapFill: document.getElementById('tap-meter-fill'),
      offlineModal: document.getElementById('offline-modal'),
      offlineSummary: document.getElementById('offline-summary'),
      offlineDismiss: document.getElementById('offline-dismiss'),
      dangerModal: document.getElementById('danger-modal'),
      resetModal: document.getElementById('reset-modal'),
      expandModal: document.getElementById('expand-modal'),
      saveModal: document.getElementById('save-modal'),
      saveArea: document.getElementById('save-area'),
      holdFill: document.getElementById('hold-fill'),
      holdBtn: document.getElementById('btn-hold-reset'),
      eventBanner: document.getElementById('event-banner'),
      toastStack: document.getElementById('toast-stack'),
      coach: document.getElementById('coach-mark'),
      coachTitle: document.getElementById('coach-title'),
      coachBody: document.getElementById('coach-body'),
      coachNext: document.getElementById('coach-next'),
      install: document.getElementById('btn-install'),
      installHelp: document.getElementById('install-help'),
      installHelpClose: document.getElementById('install-help-close'),
      settingsBtn: document.getElementById('btn-settings'),
      settingsModal: document.getElementById('settings-modal'),
      settingsClose: document.getElementById('settings-close'),
      speedHud: document.getElementById('btn-speed'),
      clock: document.getElementById('stat-clock'),
      warpLab: document.getElementById('warp-lab'),
      warpFill: document.getElementById('warp-fill'),
      sparkLine: document.getElementById('rate-spark-line'),
      rocks: document.getElementById('stat-rocks'),
      fleetHud: document.getElementById('stat-fleet'),
      loose: document.getElementById('stat-loose'),
      laserState: document.getElementById('laser-state'),
      comboChip: document.getElementById('combo-chip'),
      combo: document.getElementById('stat-combo'),
      windTrack: document.getElementById('wind-track'),
      windFill: document.getElementById('wind-fill'),
      deployFill: document.getElementById('deploy-fill'),
      buyFill: document.getElementById('buy-fill'),
      bayLine: document.getElementById('bay-line'),
      bayReady: document.getElementById('bay-ready'),
      tapMeter: document.getElementById('tap-meter')
    };
    this._bind();
    if (typeof this._desktopMq.addEventListener === 'function') {
      this._desktopMq.addEventListener('change', (event) => {
        if (event.matches) {
          this.sheetOpen = true;
        }
        this._applySheet();
      });
    }
    this.renderUpgrades(true);
    this.renderSectors();
    this.syncSettings();
    this._applySheet();
    this._applyJobs();
    this.observeCanvas();
    this.update();
  }

  observeCanvas() {
    const observer = new ResizeObserver(() => this.fitCanvas());
    observer.observe(this.els.playfield || this.els.canvasWrap);
    window.addEventListener('resize', () => {
      this.fitCanvas();
      this._fitHud();
    });
    window.visualViewport?.addEventListener('resize', () => {
      this.fitCanvas();
      this._fitHud();
    });
    this.fitCanvas();
  }

  fitCanvas() {
    const el = this.els.playfield || this.els.canvasWrap;
    const width = el.clientWidth;
    const height = el.clientHeight;
    if (width < 32 || height < 32) {
      return;
    }
    const reset = this.engine.fitNeeded === true;
    this.engine.fitNeeded = false;
    this.engine.resizeCanvas(width, height, { reset });
  }

  _fitHud() {
    const hud = this.els.hud;
    if (!hud) {
      return;
    }
    hud.style.removeProperty('--hud-fs');
    const base = Number.parseFloat(getComputedStyle(hud).getPropertyValue('--hud-fs')) || 16;
    let size = base;
    while (hud.scrollWidth > hud.clientWidth + 1 && size > 11) {
      size -= 0.5;
      hud.style.setProperty('--hud-fs', String(size));
    }
  }

  _bind() {
    this.els.deploy.addEventListener('click', () => {
      this.engine.sound.unlock();
      this.engine.deployDrone(false);
      this.update();
    });

    const canvas = this.els.canvas;
    this._bindFieldCamera(canvas);
    canvas.style.touchAction = 'none';

    this._bindSheetHandle();

    this.els.nextBuy.addEventListener('click', (event) => this._onBuy(event));

    this.tabButtons.forEach((tab) => {
      tab.addEventListener('click', () => this.setTab(tab.dataset.tab));
    });

    this.els.tap.addEventListener('click', (event) => this._onUpgradePanel(event));
    this.els.fleet.addEventListener('click', (event) => this._onUpgradePanel(event));
    this.els.haul.addEventListener('click', (event) => this._onUpgradePanel(event));
    this.els.scan.addEventListener('click', (event) => this._onUpgradePanel(event));
    this.els.sector.addEventListener('click', (event) => this._onUpgradePanel(event) || this._onExpand(event));
    this.els.jobs.addEventListener('click', (event) => this._onClaim(event));

    this.els.jobBtn.addEventListener('click', () => {
      this._setJobsOpen(!this.jobsOpen);
      this.els.jobBtn.blur();
    });
    this.els.jobsClose?.addEventListener('click', () => this._setJobsOpen(false));
    this.els.jobsScrim?.addEventListener('click', () => this._setJobsOpen(false));
    this._bindJobsHandle();

    this.els.hud?.addEventListener(
      'pointerup',
      () => {
        const active = document.activeElement;
        if (active && this.els.hud.contains(active) && typeof active.blur === 'function') {
          active.blur();
        }
        window.scrollTo(0, 0);
      },
      { passive: true }
    );

    this.els.volume.addEventListener('input', () => {
      const value = Number(this.els.volume.value);
      this.engine.state.settings.sfxVolume = value;
      this.engine.sound.setVolume(value);
      this.els.volumeValue.textContent = `${Math.round(value * 100)}%`;
      this.engine.markDirty();
    });
    this.els.speed.addEventListener('change', () => {
      this.engine.state.settings.gameSpeed = Number(this.els.speed.value);
      this._syncSpeedButton();
      this.engine.markDirty();
    });
    this.els.speedHud.addEventListener('click', () => {
      const current = Number(this.engine.state.settings.gameSpeed) || 1;
      const next = current >= 2 ? 1 : 2;
      this.engine.state.settings.gameSpeed = next;
      this.els.speed.value = String(next);
      this._syncSpeedButton();
      this.engine.markDirty();
    });
    this.els.haptics.addEventListener('change', () => {
      this.engine.state.settings.haptics = this.els.haptics.checked;
      this.engine.markDirty();
    });
    this.els.numbers.addEventListener('change', () => {
      this.engine.state.settings.damageNumbers = this.els.numbers.checked;
      this.engine.markDirty();
    });
    this.els.motion.addEventListener('change', () => {
      this.engine.state.settings.reducedMotion = this.els.motion.checked;
      this.els.app.dataset.reduced = this.els.motion.checked ? '1' : '0';
      this.engine.markDirty();
    });

    const replay = document.getElementById('btn-replay-tips');
    if (replay) {
      replay.addEventListener('click', () => {
        this.engine.replayTutorial();
        this._hide(this.els.settingsModal);
        this.update();
      });
    }

    this.els.settingsBtn.addEventListener('click', () => {
      this._setJobsOpen(false);
      this._updateLedger(this.engine.hudSnapshot());
      this._show(this.els.settingsModal);
    });
    this.els.settingsClose.addEventListener('click', () => this._hide(this.els.settingsModal));
    this.els.settingsModal.addEventListener('click', (event) => {
      if (event.target !== this.els.settingsModal) {
        return;
      }
      const nestedOpen = [this.els.dangerModal, this.els.resetModal, this.els.saveModal].some(
        (modal) => !modal.classList.contains('hidden')
      );
      if (nestedOpen) {
        return;
      }
      this._hide(this.els.settingsModal);
    });
    window.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape') {
        return;
      }
      if (this.jobsOpen) {
        this._setJobsOpen(false);
        return;
      }
      if (!this.els.resetModal.classList.contains('hidden')) {
        this._resetHold();
        this._hide(this.els.resetModal);
        return;
      }
      if (!this.els.dangerModal.classList.contains('hidden')) {
        this._hide(this.els.dangerModal);
        return;
      }
      if (!this.els.saveModal.classList.contains('hidden')) {
        this._hide(this.els.saveModal);
        return;
      }
      if (!this.els.expandModal.classList.contains('hidden')) {
        this._hide(this.els.expandModal);
        return;
      }
      if (!this.els.offlineModal.classList.contains('hidden')) {
        this._hide(this.els.offlineModal);
        return;
      }
      if (this.els.installHelp && !this.els.installHelp.classList.contains('hidden')) {
        this._hide(this.els.installHelp);
        return;
      }
      if (!this.els.settingsModal.classList.contains('hidden')) {
        this._hide(this.els.settingsModal);
      }
    });

    this.els.offlineDismiss.addEventListener('click', () => this._hide(this.els.offlineModal));
    document.getElementById('btn-danger').addEventListener('click', () => this._show(this.els.dangerModal));
    document.getElementById('danger-cancel').addEventListener('click', () => this._hide(this.els.dangerModal));
    document.getElementById('danger-continue').addEventListener('click', () => {
      this._hide(this.els.dangerModal);
      this._show(this.els.resetModal);
      this._resetHold();
    });
    document.getElementById('reset-cancel').addEventListener('click', () => {
      this._resetHold();
      this._hide(this.els.resetModal);
    });
    document.getElementById('expand-cancel').addEventListener('click', () => this._hide(this.els.expandModal));
    document.getElementById('expand-confirm').addEventListener('click', () => {
      if (this.engine.expandSector()) {
        this.renderUpgrades(true);
        this.renderSectors();
        this.fitCanvas();
        this.update();
      }
      this._hide(this.els.expandModal);
    });
    document.getElementById('coach-skip').addEventListener('click', () => {
      this.engine.skipTutorial();
      this.update();
    });
    this.els.coachNext?.addEventListener('click', () => {
      this.engine.advanceTutorial();
      this.update();
    });
    document.getElementById('btn-export').addEventListener('click', () => {
      this.els.saveArea.value = StorageManager.exportPayload(this.engine.state);
      this._show(this.els.saveModal);
      this.els.saveArea.focus();
      this.els.saveArea.select();
    });
    document.getElementById('btn-import').addEventListener('click', () => {
      this.els.saveArea.value = '';
      this._show(this.els.saveModal);
      this.els.saveArea.focus();
    });
    document.getElementById('save-cancel').addEventListener('click', () => this._hide(this.els.saveModal));
    document.getElementById('save-apply').addEventListener('click', () => {
      try {
        StorageManager.importPayload(this.els.saveArea.value);
        window.location.reload();
      } catch (err) {
        this.engine.pushToast('Save file unreadable');
      }
    });
    document.getElementById('save-copy').addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(this.els.saveArea.value);
        this.engine.pushToast('Save copied');
      } catch (err) {
        this.els.saveArea.select();
      }
    });

    this._syncInstallButton();
    window.addEventListener('beforeinstallprompt', (event) => {
      event.preventDefault();
      this.installEvent = event;
      this._syncInstallButton();
    });
    window.addEventListener('appinstalled', () => {
      this.installEvent = null;
      if (this.els.installHelp) {
        this._hide(this.els.installHelp);
      }
      this._syncInstallButton();
    });
    this.els.install.addEventListener('click', async () => {
      if (isStandaloneDisplay()) {
        this.engine.pushToast('Already installed');
        return;
      }
      if (this.installEvent) {
        try {
          this.installEvent.prompt();
          await this.installEvent.userChoice;
        } catch (err) {
          /* dismissed */
        }
        this.installEvent = null;
        this._syncInstallButton();
        return;
      }
      if (this.els.installHelp) {
        this._show(this.els.installHelp);
      }
    });
    if (this.els.installHelpClose) {
      this.els.installHelpClose.addEventListener('click', () => this._hide(this.els.installHelp));
    }
    if (this.els.installHelp) {
      this.els.installHelp.addEventListener('click', (event) => {
        if (event.target === this.els.installHelp) {
          this._hide(this.els.installHelp);
        }
      });
    }

    const holdBtn = this.els.holdBtn;
    const startHold = (event) => {
      if (event.cancelable) {
        event.preventDefault();
      }
      this.holding = true;
      this.holdTimer = performance.now();
      try {
        holdBtn.setPointerCapture(event.pointerId);
      } catch (err) {
        /* older WebViews */
      }
    };
    const endHold = () => {
      if (this.holding && performance.now() - this.holdTimer >= HOLD_MS) {
        this.holding = false;
        StorageManager.clear();
        window.location.reload();
        return;
      }
      this.holding = false;
      this._resetHold();
    };
    holdBtn.addEventListener('pointerdown', startHold);
    holdBtn.addEventListener('pointerup', endHold);
    holdBtn.addEventListener('pointercancel', endHold);
    holdBtn.addEventListener('lostpointercapture', endHold);
    holdBtn.addEventListener('contextmenu', (event) => event.preventDefault());
  }

  _cssPoint(event, canvas) {
    const rect = canvas.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  }

  _bindFieldCamera(canvas) {
    const pointers = new Map();
    const TAP_PX = 24;
    const DOUBLE_MS = 320;
    const DOUBLE_PX = 36;
    let mode = 'none';
    let lastX = 0;
    let lastY = 0;
    let pinchDist = 0;
    let pinchMid = { x: 0, y: 0 };
    let lastTapAt = 0;
    let lastTapX = 0;
    let lastTapY = 0;

    const pinchStats = () => {
      const pts = [...pointers.values()];
      if (pts.length < 2) {
        return null;
      }
      const mid = { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 };
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      return { mid, dist: Math.max(1, dist) };
    };

    canvas.addEventListener('pointerdown', (event) => {
      if (event.cancelable) {
        event.preventDefault();
      }
      this.engine.sound.unlock();
      try {
        canvas.setPointerCapture(event.pointerId);
      } catch (err) {
        /* older WebViews */
      }
      pointers.set(event.pointerId, this._cssPoint(event, canvas));
      if (pointers.size >= 2) {
        mode = 'pinch';
        const pinch = pinchStats();
        pinchDist = pinch.dist;
        pinchMid = pinch.mid;
        return;
      }
      mode = 'pending';
      lastX = event.clientX;
      lastY = event.clientY;
    });

    canvas.addEventListener('pointermove', (event) => {
      if (!pointers.has(event.pointerId)) {
        return;
      }
      if (event.cancelable) {
        event.preventDefault();
      }
      pointers.set(event.pointerId, this._cssPoint(event, canvas));
      if (mode === 'pinch') {
        const pinch = pinchStats();
        if (!pinch) {
          return;
        }
        this.engine.zoomView(pinch.mid.x, pinch.mid.y, pinch.dist / pinchDist);
        this.engine.panView(pinch.mid.x - pinchMid.x, pinch.mid.y - pinchMid.y);
        this.engine.noteViewAction('zoom');
        pinchDist = pinch.dist;
        pinchMid = pinch.mid;
        return;
      }
      const dx = event.clientX - lastX;
      const dy = event.clientY - lastY;
      if (mode === 'pending' && dx * dx + dy * dy > TAP_PX * TAP_PX) {
        mode = 'pan';
      }
      if (mode === 'pan') {
        this.engine.panView(dx, dy);
        this.engine.noteViewAction('pan');
        lastX = event.clientX;
        lastY = event.clientY;
      }
    });

    const endPointer = (event) => {
      if (!pointers.has(event.pointerId)) {
        return;
      }
      if (mode === 'pending' && pointers.size === 1) {
        const now = performance.now();
        const dist = Math.hypot(event.clientX - lastTapX, event.clientY - lastTapY);
        if (now - lastTapAt < DOUBLE_MS && dist < DOUBLE_PX) {
          this.engine.resetView();
          this.engine.noteViewAction('recenter');
          lastTapAt = 0;
        } else {
          lastTapAt = now;
          lastTapX = event.clientX;
          lastTapY = event.clientY;
          this.engine.tryTap(this.engine.eventToLogical(event));
        }
      }
      pointers.delete(event.pointerId);
      if (pointers.size >= 2) {
        mode = 'pinch';
        const pinch = pinchStats();
        pinchDist = pinch.dist;
        pinchMid = pinch.mid;
      } else if (pointers.size === 1) {
        mode = 'pan';
        const remain = [...pointers.values()][0];
        const rect = canvas.getBoundingClientRect();
        lastX = remain.x + rect.left;
        lastY = remain.y + rect.top;
      } else {
        mode = 'none';
      }
    };

    canvas.addEventListener('pointerup', endPointer);
    canvas.addEventListener('pointercancel', endPointer);
    canvas.addEventListener(
      'wheel',
      (event) => {
        event.preventDefault();
        const point = this._cssPoint(event, canvas);
        const steps = Math.max(-4, Math.min(4, -event.deltaY / 80));
        const factor = Math.pow(1.12, steps || (event.deltaY < 0 ? 1 : -1));
        this.engine.zoomView(point.x, point.y, factor);
        this.engine.noteViewAction('zoom');
      },
      { passive: false }
    );
    canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  }

  _bindSheetHandle() {
    const handle = this.els.handle;
    let startY = 0;
    let dragging = false;
    handle.addEventListener('pointerdown', (event) => {
      startY = event.clientY;
      dragging = true;
      try {
        handle.setPointerCapture(event.pointerId);
      } catch (err) {
        /* older WebViews */
      }
    });
    const endDrag = (event) => {
      if (!dragging) {
        return;
      }
      dragging = false;
      const dy = event.clientY - startY;
      if (dy < -24) {
        this.sheetOpen = true;
      } else if (dy > 24) {
        this.sheetOpen = false;
      } else {
        this.sheetOpen = !this.sheetOpen;
      }
      this._applySheet();
    };
    handle.addEventListener('pointerup', endDrag);
    handle.addEventListener('pointercancel', endDrag);
  }

  _bindJobsHandle() {
    const handle = this.els.jobsHandle;
    if (!handle) {
      return;
    }
    let startY = 0;
    let dragging = false;
    handle.addEventListener('pointerdown', (event) => {
      startY = event.clientY;
      dragging = true;
      try {
        handle.setPointerCapture(event.pointerId);
      } catch (err) {
        /* older WebViews */
      }
    });
    const endDrag = (event) => {
      if (!dragging) {
        return;
      }
      dragging = false;
      const dy = event.clientY - startY;
      if (dy < -20) {
        this._setJobsOpen(false);
        return;
      }
      if (Math.abs(dy) < 12) {
        this._setJobsOpen(false);
      }
    };
    handle.addEventListener('pointerup', endDrag);
    handle.addEventListener('pointercancel', endDrag);
  }

  _setJobsOpen(open) {
    const next = Boolean(open);
    if (next === this.jobsOpen) {
      return;
    }
    this.jobsOpen = next;
    if (next && (this.engine.state.flags.tutorialStep || 0) === 1) {
      this.engine.advanceTutorial();
    }
    this._applyJobs();
    this.update();
  }

  _applyJobs() {
    const open = this.jobsOpen;
    this.els.app.dataset.jobs = open ? '1' : '0';
    if (this.els.jobsBlind) {
      this.els.jobsBlind.dataset.open = open ? '1' : '0';
      this.els.jobsBlind.setAttribute('aria-hidden', open ? 'false' : 'true');
      this.els.jobsBlind.toggleAttribute('inert', !open);
    }
    this.els.jobBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (this.els.jobsPanel) {
      this.els.jobsPanel.toggleAttribute('inert', !open);
    }
  }

  _applySheet() {
    this.els.app.dataset.sheet = this.sheetOpen ? '1' : '0';
    this.els.shop.dataset.open = this.sheetOpen ? '1' : '0';
    this.els.handle.setAttribute('aria-expanded', this.sheetOpen ? 'true' : 'false');
    if (this.els.sheetLabel) {
      this.els.sheetLabel.textContent = 'Shop';
    }
    const drawer = document.getElementById('sheet-drawer');
    if (drawer) {
      const show = this.sheetOpen || this._desktopMq.matches;
      drawer.toggleAttribute('inert', !show);
    }
    if (this.sheetOpen) {
      const snap = this.engine.hudSnapshot();
      this._updateTabs(snap);
      this._updateUpgradeButtons(snap);
    }
    this._refitFieldForSheet();
  }

  _refitFieldForSheet() {
    const run = () => {
      this.engine.fitNeeded = true;
      this.fitCanvas();
    };
    run();
    requestAnimationFrame(() => {
      run();
      requestAnimationFrame(run);
    });
  }

  revealedTabs(snap) {
    const tabs = new Set(['tap']);
    if (snap.stats.asteroidsBroken > 0 || snap.tutorialStep > 0 || (snap.tutorialIndex || 0) >= 1) {
      tabs.add('haul');
      tabs.add('scan');
    }
    if (snap.stats.deposits > 0 || snap.tutorialStep > 1) {
      tabs.add('sector');
    }
    if (snap.maxDrones > 0 || snap.stats.launches > 0 || (snap.tutorialIndex || 0) >= 5) {
      tabs.add('fleet');
    }
    return tabs;
  }

  _show(el) {
    el.hidden = false;
    el.removeAttribute('hidden');
    el.removeAttribute('inert');
    el.classList.remove('hidden');
    el.setAttribute('aria-hidden', 'false');
  }

  _hide(el) {
    el.classList.add('hidden');
    el.hidden = true;
    el.setAttribute('hidden', '');
    el.setAttribute('inert', '');
    el.setAttribute('aria-hidden', 'true');
  }

  _resetHold() {
    this.holding = false;
    this.els.holdFill.style.width = '0%';
  }

  _syncInstallButton() {
    const btn = this.els.install;
    if (!btn) {
      return;
    }
    if (isStandaloneDisplay()) {
      btn.classList.add('hidden');
      return;
    }
    btn.classList.remove('hidden');
    btn.textContent = this.installEvent ? 'Install' : 'Install';
  }

  pollHold() {
    if (!this.holding) {
      return;
    }
    const pct = Math.min(1, (performance.now() - this.holdTimer) / HOLD_MS);
    this.els.holdFill.style.width = `${pct * 100}%`;
    if (pct >= 1) {
      this.holding = false;
      StorageManager.clear();
      window.location.reload();
    }
  }

  _onUpgradePanel(event) {
    if (this._onBuy(event)) {
      return true;
    }
    const card = event.target.closest('.upgrade-card');
    if (!card) {
      return false;
    }
    const open = card.classList.contains('is-info');
    this.els.shop.querySelectorAll('.upgrade-card.is-info').forEach((item) => {
      item.classList.remove('is-info');
      item.setAttribute('aria-expanded', 'false');
    });
    if (!open) {
      card.classList.add('is-info');
      card.setAttribute('aria-expanded', 'true');
    }
    return true;
  }

  _onBuy(event) {
    const button = event.target.closest('[data-buy]');
    if (!button || !button.dataset.buy) {
      return false;
    }
    event.stopPropagation();
    const scroll = this.els.sheetBody.scrollTop;
    if (this.engine.tryBuy(button.dataset.buy)) {
      this.patchUpgrade(button.dataset.buy);
      this._syncUnlocks(button.dataset.buy);
      this.patchPeek();
      this.els.sheetBody.scrollTop = scroll;
      this.update();
    }
    return true;
  }

  _onClaim(event) {
    const button = event.target.closest('[data-claim]');
    if (!button) {
      return;
    }
    this.engine.claimJob(Number(button.dataset.claim));
    this.update();
  }

  _onExpand(event) {
    const button = event.target.closest('[data-expand]');
    if (!button) {
      return false;
    }
    const next = this.engine.nextSector();
    if (!next) {
      return true;
    }
    document.getElementById('expand-title').textContent = `Warp to ${next.short}`;
    document.getElementById('expand-copy').textContent =
      `Loop resets. ∞ stays. Keep ${Math.round(this.engine.stats.salvageKeep * 100)}% cash.`;
    this._show(this.els.expandModal);
    return true;
  }

  setTab(name) {
    this.activeTab = name;
    if (this.els.sheetLabel) {
      this.els.sheetLabel.textContent = 'Shop';
    }
    this.tabButtons.forEach((tab) => {
      tab.classList.toggle('active', tab.dataset.tab === name);
    });
    document.querySelectorAll('.tab-page').forEach((page) => {
      page.classList.toggle('active', page.id === `tab-${name}`);
    });
    this._updateBayChrome();
  }

  _tabMeta(id) {
    const i = TAB_META.findIndex((tab) => tab.id === id);
    const tab = TAB_META[i] || { id, label: id };
    return { code: String(i + 1).padStart(2, '0'), label: tab.label.toUpperCase() };
  }

  _formatClock(elapsed) {
    const s = Math.max(0, Math.floor(elapsed || 0));
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = s % 60;
    if (h > 0) {
      return `${h}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
    }
    return `${m}:${String(sec).padStart(2, '0')}`;
  }

  _sparkPoints() {
    const samples = this.engine.wealthSamples || [];
    if (samples.length < 2) {
      return '0,18 72,18';
    }
    let min = Infinity;
    let max = -Infinity;
    for (const sample of samples) {
      if (sample.w < min) min = sample.w;
      if (sample.w > max) max = sample.w;
    }
    const span = Math.max(1, max - min);
    const t0 = samples[0].t;
    const dt = Math.max(0.25, samples[samples.length - 1].t - t0);
    return samples
      .map((sample) => {
        const x = ((sample.t - t0) / dt) * 72;
        const y = 18 - ((sample.w - min) / span) * 16;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  }

  _upgradeView(def, upgrades, credits) {
    const unlocked = isUnlocked(def, upgrades);
    const level = upgrades[def.id] || 0;
    const maxed = level >= def.maxLevel;
    const cost = upgradeCost(def, level);
    const canBuy = unlocked && !maxed && credits >= cost;
    const now = def.describe(level);
    const next = maxed ? 'MAX' : def.describe(level + 1);
    const pct = Math.round((level / Math.max(1, def.maxLevel)) * 100);
    return { unlocked, level, maxed, cost, canBuy, now, next, pct };
  }

  _updateBayChrome(snap) {
    const meta = this._tabMeta(this.activeTab);
    if (this.els.bayLine) {
      this.els.bayLine.textContent = `${meta.code} ${meta.label}`;
    }
    if (!snap && this.els.bayReady) {
      return;
    }
    if (snap) {
      this._updateTabPips(snap);
    }
  }

  _updateTabPips(snap) {
    const counts = { tap: 0, fleet: 0, haul: 0, scan: 0, sector: 0 };
    for (const def of UPGRADE_DEFS) {
      if (def.hidden) continue;
      if (!isUnlocked(def, snap.upgrades)) continue;
      const level = snap.upgrades[def.id] || 0;
      if (level >= def.maxLevel) continue;
      if (snap.credits >= upgradeCost(def, level)) {
        counts[def.tab] = (counts[def.tab] || 0) + 1;
      }
    }
    this.tabButtons.forEach((tab) => {
      const pip = tab.querySelector('.tab-pip');
      if (!pip) return;
      const n = counts[tab.dataset.tab] || 0;
      pip.textContent = n ? String(n) : '';
      pip.hidden = n === 0;
    });
    if (this.els.bayReady) {
      const n = counts[this.activeTab] || 0;
      this.els.bayReady.textContent = `${n} READY`;
      this.els.bayReady.classList.toggle('on', n > 0);
    }
  }

  _patchInstruments(snap) {
    if (this.els.clock) {
      this.els.clock.textContent = this._formatClock(snap.elapsed);
    }
    const hasNext = Boolean(snap.nextShort);
    const warpFrac = hasNext
      ? Math.max(0, Math.min(1, snap.totalOreHarvested / Math.max(1, snap.nextNeed)))
      : 1;
    if (this.els.warpFill) {
      this.els.warpFill.style.width = `${Math.round(warpFrac * 100)}%`;
    }
    if (this.els.warpLab) {
      const show = hasNext && warpFrac > 0.005;
      this.els.warpLab.hidden = !show;
      this.els.warpLab.textContent = show ? `${Math.round(warpFrac * 100)}%` : '';
    }
    if (this.els.sparkLine) {
      this.els.sparkLine.setAttribute('points', this._sparkPoints());
    }
    if (this.els.rocks) {
      this.els.rocks.textContent = `${snap.rocks}/${snap.maxAsteroids}`;
    }
    if (this.els.fleetHud) {
      const on = snap.maxDrones > 0;
      this.els.fleetHud.hidden = !on;
      this.els.fleetHud.textContent = on ? `${snap.drones}/${snap.maxDrones}` : '';
    }
    if (this.els.loose) {
      const n = snap.loose || 0;
      this.els.loose.hidden = n <= 0;
      this.els.loose.textContent = n > 0 ? String(n) : '';
    }
    const combo = snap.combo || 0;
    if (this.els.combo) {
      this.els.combo.textContent = String(combo);
    }
    if (this.els.comboChip) {
      this.els.comboChip.hidden = combo < 2;
      this.els.comboChip.classList.toggle('hot', combo >= 6);
    }
    const cooling = snap.tapCooldown > 0.02;
    const winding = (snap.windUp || 0) > 0 && (snap.chargeT || 0) > 0.08 && !cooling;
    if (this.els.laserState) {
      const label = cooling ? 'COOL' : winding ? 'WIND' : '';
      this.els.laserState.hidden = !label;
      this.els.laserState.textContent = label;
    }
    if (this.els.tapMeter) {
      this.els.tapMeter.classList.toggle('cool', cooling);
      this.els.tapMeter.classList.toggle('wound', winding);
    }
    const windOn = (snap.windUp || 0) > 0;
    if (this.els.windTrack) {
      this.els.windTrack.hidden = !windOn;
    }
    if (this.els.windFill && windOn) {
      const cap = Math.max(0.05, snap.windUpCap || 0.22);
      const frac = Math.max(0, Math.min(1, ((snap.chargeT || 0) * snap.windUp) / cap));
      this.els.windFill.style.transform = `scaleX(${frac})`;
    }
    if (this.els.deployFill) {
      const frac = snap.maxDrones > 0 ? Math.min(1, snap.drones / snap.maxDrones) : 0;
      this.els.deployFill.style.width = `${Math.round(frac * 100)}%`;
    }
  }

  syncSettings() {
    const s = this.engine.state.settings;
    this.els.volume.value = String(s.sfxVolume);
    this.els.volumeValue.textContent = `${Math.round(s.sfxVolume * 100)}%`;
    this.els.speed.value = String(s.gameSpeed);
    this._syncSpeedButton();
    this.els.haptics.checked = s.haptics !== false;
    this.els.numbers.checked = s.damageNumbers !== false;
    this.els.motion.checked = s.reducedMotion === true;
    this.els.app.dataset.reduced = s.reducedMotion === true ? '1' : '0';
    this.engine.sound.setVolume(s.sfxVolume);
  }

  _syncSpeedButton() {
    const speed = Number(this.engine.state.settings.gameSpeed) || 1;
    const fast = speed >= 2;
    this.els.speedHud.textContent = speed === 1 ? '1x' : `${speed}x`;
    this.els.speedHud.classList.toggle('on', fast);
    this.els.speedHud.setAttribute('aria-pressed', fast ? 'true' : 'false');
  }

  renderUpgrades(force = false) {
    if (this._treesBuilt && !force) {
      return;
    }
    this.els.tap.innerHTML = this._upgradeGroups('tap');
    this.els.fleet.innerHTML = this._upgradeGroups('fleet');
    this.els.haul.innerHTML = this._upgradeGroups('haul');
    this.els.scan.innerHTML = this._upgradeGroups('scan') + this._rockCatalog();
    this._treesBuilt = true;
  }

  _upgradeGroups(tab) {
    const upgrades = this.engine.state.upgrades;
    const credits = this.engine.state.credits;
    return groupedUpgrades(tab)
      .map((group) => {
        const cards = group.items
          .filter((def) => def.id !== 'rebound' || isUnlocked(def, upgrades) || (upgrades[def.id] || 0) > 0)
          .map((def) => this._cardHtml(def, upgrades, credits))
          .join('');
        if (!cards) {
          return '';
        }
        return `<div class="upgrade-group"><div class="upgrade-grid">${cards}</div></div>`;
      })
      .join('');
  }

  _rockCatalog() {
    const sector = this.engine.stats.sector;
    const here = new Set((sector.tiers || []).map((t) => t.id));
    const rows = Object.values(ASTEROID_TIERS)
      .filter((tier) => here.has(tier.id))
      .map((tier) => `<li><span style="color:${tier.color}">●</span> ${tier.name} $${tier.unitValue}</li>`)
      .join('');
    return `<div class="upgrade-group"><ul class="rock-catalog">${rows}</ul></div>`;
  }

  _cardHtml(def, upgrades, credits) {
    const view = this._upgradeView(def, upgrades, credits);
    const flags = readoutState(view);
    const badge = def.permanent ? '<span class="perm" title="Kept on warp">∞</span>' : '';
    const need = view.unlocked ? '' : requirementText(def);
    const cls = `upgrade-card${view.maxed ? ' maxed' : ''}${view.unlocked ? '' : ' locked'}${view.canBuy ? ' can' : ''}`;
    const step = `<span class="upgrade-to"${flags.hideStep ? ' hidden' : ''}><span class="upgrade-arr" aria-hidden="true"${flags.hideArr ? ' hidden' : ''}>&gt;</span><em class="upgrade-next">${view.next}</em></span>`;
    const read = `<span class="upgrade-read"><span class="upgrade-now"${flags.hideNow ? ' hidden' : ''}>${view.now}</span>${step}</span>`;
    const line = `<div class="upgrade-line"><h3>${def.name}</h3> ${read}${badge}</div>`;
    return `
      <article class="${cls}" data-upgrade="${def.id}" aria-expanded="false">
        <div class="upgrade-buy">
          <div class="upgrade-main">
            ${line}
            <div class="lv-track" aria-hidden="true"><i style="width:${view.pct}%"></i></div>
            <p class="upgrade-help">${def.help || ''}</p>
          </div>
          <button type="button" data-buy="${def.id}" ${view.canBuy ? '' : 'disabled'}${need ? ` title="Need ${need}"` : ''}>
            ${view.maxed ? 'Max' : `$${formatCredits(view.cost)}`}
          </button>
        </div>
      </article>
    `;
  }

  patchUpgrade(id) {
    const def = UPGRADE_DEFS.find((item) => item.id === id);
    if (!def) {
      return;
    }
    const card = document.querySelector(`[data-upgrade="${id}"]`);
    if (!card || !card.querySelector('.lv-track')) {
      this.renderUpgrades(true);
      return;
    }
    const view = this._upgradeView(def, this.engine.state.upgrades, this.engine.state.credits);
    const flags = readoutState(view);
    card.classList.toggle('maxed', view.maxed);
    card.classList.toggle('locked', !view.unlocked);
    card.classList.toggle('can', view.canBuy);
    const bar = card.querySelector('.lv-track i');
    if (bar) {
      bar.style.width = `${view.pct}%`;
    }
    card.querySelectorAll('.upgrade-now').forEach((el) => {
      el.textContent = view.now;
      el.hidden = flags.hideNow;
    });
    card.querySelectorAll('.upgrade-next').forEach((el) => {
      el.textContent = view.next;
    });
    card.querySelectorAll('.upgrade-to').forEach((el) => {
      el.hidden = flags.hideStep;
    });
    card.querySelectorAll('.upgrade-arr').forEach((el) => {
      el.hidden = flags.hideArr;
    });
    const button = card.querySelector('[data-buy]');
    if (button) {
      button.disabled = !view.canBuy;
      button.textContent = view.maxed ? 'Max' : `$${formatCredits(view.cost)}`;
      const need = view.unlocked ? '' : requirementText(def);
      if (need) {
        button.title = `Need ${need}`;
      } else {
        button.removeAttribute('title');
      }
    }
  }

  renderSectors() {
    const current = this.engine.state.sectorLevel;
    const harvested = this.engine.state.totalOreHarvested;
    const stats = this.engine.stats;
    const charter = groupedUpgrades('sector')
      .map((group) => {
        const cards = group.items
          .map((def) => this._cardHtml(def, this.engine.state.upgrades, this.engine.state.credits))
          .join('');
        return `<div class="upgrade-group"><div class="upgrade-grid">${cards}</div></div>`;
      })
      .join('');

    const map = `<div class="star-map">${SECTORS.map((sector) => {
      const isCurrent = sector.level === current;
      const need = sectorUnlockNeed(sector, stats);
      const done = sector.level < current;
      const next = sector.level === current + 1;
      const ready = next && harvested >= need;
      const frac = next
        ? Math.min(1, harvested / Math.max(1, need))
        : done || isCurrent
          ? 1
          : 0;
      const cls = `star-cell${isCurrent ? ' here' : ''}${ready ? ' ready' : ''}${done ? ' done' : ''}${sector.level > current ? ' lock' : ''}`;
      const expand = ready ? ` data-expand="${sector.level}"` : '';
      return `<button type="button" class="${cls}"${expand}${ready ? '' : ' disabled'}>
        <span class="star-nm">S${sector.level}</span>
        <i class="star-bar" style="width:${Math.round(frac * 100)}%"></i>
      </button>`;
    }).join('')}</div>`;

    const nextSec = SECTORS.find((sector) => sector.level === current + 1);
    let focus = '';
    if (nextSec) {
      const need = sectorUnlockNeed(nextSec, stats);
      const canExpand = harvested >= need;
      if (canExpand) {
        focus = `<div class="warp-cta"><button type="button" data-expand="${nextSec.level}">Warp S${nextSec.level} ${nextSec.short}</button></div>`;
      }
    }

    this.els.sector.innerHTML = `${charter}${map}${focus}`;
  }

  nextRecommended(snap) {
    const revealed = this.revealedTabs(snap);
    let best = null;
    for (const def of UPGRADE_DEFS) {
      if (!revealed.has(def.tab)) {
        continue;
      }
      if (def.hidden) {
        continue;
      }
      if (def.id === 'rebound' && !isUnlocked(def, snap.upgrades) && !(snap.upgrades[def.id] || 0)) {
        continue;
      }
      if (!isUnlocked(def, snap.upgrades)) {
        continue;
      }
      const level = snap.upgrades[def.id] || 0;
      if (level >= def.maxLevel) {
        continue;
      }
      const cost = upgradeCost(def, level);
      const loop = LOOP_BUYS.has(def.id) ? 0 : 1;
      const afford = snap.credits >= cost ? 0 : 1;
      const rank = afford * 1e9 + loop * 1e6 + cost;
      if (!best || rank < best.rank) {
        best = { def, cost, level, rank };
      }
    }
    return best;
  }

  patchPeek() {
    const snap = this.engine.hudSnapshot();
    const rec = this.nextRecommended(snap);
    if (!rec) {
      this.els.nextBuy.dataset.buy = '';
      this.els.nextBuy.disabled = true;
      this.els.nextBuy.classList.remove('can');
      if (this.els.nextBuyLabel) {
        this.els.nextBuyLabel.textContent = 'Max';
      } else {
        this.els.nextBuy.textContent = 'Max';
      }
      if (this.els.buyFill) {
        this.els.buyFill.style.width = '100%';
      }
      return;
    }
    const can = snap.credits >= rec.cost;
    this.els.nextBuy.dataset.buy = rec.def.id;
    this.els.nextBuy.disabled = !can;
    if (this.els.nextBuyLabel) {
      this.els.nextBuyLabel.textContent = `${rec.def.name} $${formatCredits(rec.cost)}`;
    } else {
      this.els.nextBuy.textContent = `${rec.def.name} $${formatCredits(rec.cost)}`;
    }
    if (this.els.buyFill) {
      const frac = rec.cost > 0 ? Math.min(1, snap.credits / rec.cost) : 1;
      this.els.buyFill.style.width = `${Math.round(frac * 100)}%`;
    }
    this.els.nextBuy.classList.toggle('can', can);
  }

  update() {
    const snap = this.engine.hudSnapshot();
    this.els.credits.textContent = formatCredits(snap.credits);
    this.els.rate.textContent = Math.max(0, snap.rate).toFixed(1);
    if (this.els.cargo) {
      this.els.cargo.textContent = `${snap.cargoUsed}/${snap.cargoMax}`;
      this.els.cargo.classList.toggle('full', snap.cargoMax > 0 && snap.cargoUsed >= snap.cargoMax);
    }
    this.els.sectorBadge.textContent = `S${snap.sector.level} ${snap.sector.short}`;
    this._patchInstruments(snap);
    const hud = this.els.hud;
    const hudSig = [
      this.els.credits.textContent,
      this.els.rate.textContent,
      this.els.sectorBadge.textContent,
      this.els.jobPip?.textContent || '',
      hud ? hud.clientWidth : 0
    ].join('|');
    if (this._hudFitSig !== hudSig) {
      this._hudFitSig = hudSig;
      this._fitHud();
    }
    const ready = snap.tapInterval <= 0 ? 1 : 1 - snap.tapCooldown / snap.tapInterval;
    this.els.tapFill.style.transform = `scaleX(${Math.max(0, Math.min(1, ready))})`;
    this.els.tapFill.classList.toggle('wound', (snap.windUp || 0) > 0 && (snap.chargeT || 0) > 0.25);
    if (this.sheetOpen || this._desktopMq.matches) {
      this._updateTabs(snap);
      this._updateUpgradeButtons(snap);
      this._updateBayChrome(snap);
    }
    this._updateDeploy(snap);
    this.patchPeek();
    this._updateSectorExpand(snap);
    if (!this.els.settingsModal.classList.contains('hidden')) {
      this._updateLedger(snap);
    }
    this._updateJobs(snap);
    this._updateEvent(snap);
    this._updateToasts(snap);
    this._updateCoach(snap);
    this.pollHold();
    if (this.engine.fitNeeded) {
      this.fitCanvas();
    }
  }

  _updateTabs(snap) {
    const revealed = this.revealedTabs(snap);
    this.tabButtons.forEach((tab) => {
      const show = revealed.has(tab.dataset.tab);
      tab.classList.toggle('hidden', !show);
      if (!show && this.activeTab === tab.dataset.tab) {
        this.setTab('tap');
      }
    });
    const visible = [...revealed];
    if (this.tabsEl) {
      this.tabsEl.style.gridTemplateColumns = `repeat(${Math.max(1, visible.length)}, minmax(0, 1fr))`;
    }
  }

  _updateDeploy(snap) {
    const unlocked = snap.maxDrones > 0;
    this.els.deploy.classList.toggle('hidden', !unlocked);
    const atCap = snap.drones >= snap.maxDrones;
    const cost = snap.launchCost;
    const count = `${snap.drones}/${snap.maxDrones}`;
    let hint = 'Launch';
    if (atCap) {
      hint = 'Full';
    } else if (snap.manualCooldown > 0) {
      hint = 'Wait';
    }
    if (this.els.deployHint) {
      this.els.deployHint.textContent = hint;
    }
    if (atCap) {
      this.els.deployLabel.textContent = count;
      this.els.deploy.disabled = true;
      this.els.deploy.setAttribute('aria-label', `Full ${count}`);
      return;
    }
    if (snap.manualCooldown > 0) {
      this.els.deployLabel.textContent = `${count} ${snap.manualCooldown.toFixed(1)}s`;
      this.els.deploy.disabled = true;
      this.els.deploy.setAttribute('aria-label', `Wait ${count}`);
      return;
    }
    const auto = snap.autoLaunchEnabled
      ? ` ${Math.max(0, snap.autoDeployTimer).toFixed(1)}s`
      : '';
    this.els.deployLabel.textContent = `${count} $${formatCredits(cost)}${auto}`;
    this.els.deploy.disabled = snap.credits < cost;
    this.els.deploy.setAttribute('aria-label', `Launch ${count} $${formatCredits(cost)}`);
  }

  _updateUpgradeButtons(snap) {
    for (const def of UPGRADE_DEFS) {
      if (document.querySelector(`[data-upgrade="${def.id}"]`)) {
        this.patchUpgrade(def.id);
      }
    }
  }

  _syncUnlocks(boughtId) {
    let missing = false;
    for (const def of UPGRADE_DEFS) {
      if (!requirementList(def).some((req) => req.id === boughtId)) {
        continue;
      }
      if (!document.querySelector(`[data-upgrade="${def.id}"]`)) {
        missing = true;
        break;
      }
      this.patchUpgrade(def.id);
    }
    if (missing) {
      this.renderUpgrades(true);
    }
  }

  _updateSectorExpand(snap) {
    const next = this.engine.nextSector();
    const need = next ? sectorUnlockNeed(next, this.engine.stats) : Infinity;
    const ready = Boolean(next && snap.totalOreHarvested >= need);
    const sig = `${this.engine.state.sectorLevel}:${ready}:${next ? next.level : 0}`;
    if (sig !== this._sectorSig) {
      this._sectorSig = sig;
      this.renderSectors();
    }
  }

  _updateLedger(snap) {
    const s = snap.stats;
    const rebound = (snap.upgrades.rebound || 0) > 0;
    if (this.els.rank) {
      this.els.rank.textContent = `${companyRank(s.lifetimeCredits)}  $${formatCredits(s.lifetimeCredits)}`;
    }
    const rows = [
      ['Taps', s.taps.toLocaleString('en-US')],
      ['Launches', String(s.launches)],
      ['Lost', String(s.probesLost)],
      ['Dumps', String(s.deposits)],
      ['Rocks', String(s.asteroidsBroken)],
      ['Elites', String(s.elitesBroken || 0)],
      ['Lucky', String(s.crits)],
      ['Walls', String(s.wallBounces || 0)],
      ['Jobs', String(snap.jobsCompleted)],
      ['Warps', String(s.warps || 0)]
    ];
    if (rebound) {
      rows.splice(8, 0, ['Rebounds', String(s.bankHits || 0)]);
    }
    this.els.ledger.innerHTML = rows
      .filter(([, v]) => Number(String(v).replace(/,/g, '')) !== 0)
      .map(([k, v]) => `<div class="tele-row"><span>${k}</span><b>${v}</b></div>`)
      .join('');
    if (this.els.miles) {
      const claimed = new Set(this.engine.state.milestones || []);
      const got = MILESTONES.filter((mile) => claimed.has(mile.id));
      const left = MILESTONES.length - got.length;
      this.els.miles.innerHTML =
        got.map((mile) => `<li class="got">✓ ${mile.name} +$${mile.reward}</li>`).join('') +
        (left ? `<li class="left">${left} left</li>` : '');
    }
  }

  _updateJobs(snap) {
    const readyJobs = snap.jobs.filter((job) => job.progress >= job.amount);
    this.els.jobPip.textContent = `${readyJobs.length}/${snap.jobs.length}`;
    this.els.jobBtn.classList.toggle('ready', readyJobs.length > 0);
    const sig = snap.jobs
      .map((job) => `${job.defId}:${job.label}:${Math.floor(job.progress)}:${job.amount}:${job.reward}`)
      .join('|');
    if (sig === this._jobsSig) {
      return;
    }
    this._jobsSig = sig;
    if (!snap.jobs.length) {
      this.els.jobs.innerHTML = `<p class="jobs-empty">None</p>`;
      return;
    }
    this.els.jobs.innerHTML = snap.jobs
      .map((job, index) => {
        const ready = job.progress >= job.amount;
        const pct = Math.round((job.progress / job.amount) * 100);
        const pay = `$${formatCredits(job.reward)}`;
        return `
          <article class="job-card${ready ? ' ready' : ''}" style="--p:${pct}%">
            <div class="job-row">
              <h3>${job.label}</h3>
              <span class="job-count">${Math.floor(job.progress)}/${job.amount}</span>
              ${
                ready
                  ? `<button type="button" data-claim="${index}">${pay}</button>`
                  : `<span class="job-pay">${pay}</span>`
              }
            </div>
          </article>
        `;
      })
      .join('');
  }

  _updateEvent(snap) {
    if (!snap.event) {
      this.els.eventBanner.classList.add('hidden');
      return;
    }
    this.els.eventBanner.classList.remove('hidden');
    this.els.eventBanner.style.borderColor = snap.event.color;
    const life = snap.event.duration || snap.event.ttl;
    const frac = Math.max(0, Math.min(1, snap.event.ttl / Math.max(0.01, life)));
    this.els.eventBanner.style.setProperty('--ttl', String(frac));
    this.els.eventBanner.innerHTML = `<span class="event-name">${snap.event.name}</span><span class="event-ttl">${Math.ceil(snap.event.ttl)}s</span><i class="event-ttl-bar"></i>`;
  }

  _updateToasts(snap) {
    const sig = snap.toasts.map((toast) => toast.text).join('|');
    if (sig === this._toastSig) {
      return;
    }
    this._toastSig = sig;
    this.els.toastStack.innerHTML = snap.toasts
      .map((toast) => `<div class="toast">${toast.text}</div>`)
      .join('');
  }

  _updateCoach(snap) {
    if (!snap.tutorial) {
      if (!this.els.coach.classList.contains('hidden')) {
        this.els.coach.classList.add('hidden');
        this.els.canvasWrap.dataset.coach = '';
        if (this.els.playfield) {
          this.els.playfield.dataset.coach = '';
        }
        this.els.app.dataset.coach = '';
      }
      return;
    }
    const spotlight = snap.tutorial.id === 'jobs' ? 'jobs' : '';
    this.els.canvasWrap.dataset.coach = '';
    if (this.els.playfield) {
      this.els.playfield.dataset.coach = '';
    }
    this.els.app.dataset.coach = spotlight;
    this.els.coach.classList.remove('hidden');
    this.els.coachTitle.textContent = snap.tutorial.title;
    this.els.coachBody.textContent = snap.tutorial.body;
    if (this.els.coachNext) {
      this.els.coachNext.classList.toggle('hidden', snap.tutorial.next === false);
    }
    const skip = document.getElementById('coach-skip');
    if (skip) {
      skip.classList.toggle('hidden', snap.tutorial.id === 'done');
    }
  }

  showOffline(offline) {
    if (!offline || offline.gains <= 0) {
      return;
    }
    this.els.offlineSummary.textContent =
      `Away ${formatDuration(offline.durationSec)}. +$${formatCredits(offline.gains)}.`;
    this._show(this.els.offlineModal);
  }
}
