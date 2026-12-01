const { test } = require('node:test');
const assert = require('node:assert/strict');
const ts = require('typescript');
const fs = require('node:fs');
const path = require('node:path');
function load(file, mocks = {}) {
  const source = ts.transpileModule(fs.readFileSync(path.join(__dirname, '..', file), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const module = { exports: {} };
  new Function('require', 'module', 'exports', '__dirname', source)((id) => id in mocks ? mocks[id] : require(id), module, module.exports, path.dirname(path.join(__dirname, '..', file)));
  return module.exports;
}
const shared = load('src/types/index.ts');
const ok = (data) => ({ ok: true, data });
test('all presets meet normal text contrast and theme tokens follow custom colors', () => {
  const { THEME_PRESETS, contrastRatio, themeVariables } = load('src/utils/theme.ts');
  for (const preset of THEME_PRESETS) assert.ok(contrastRatio(preset.backgroundColor, preset.textColor) >= 4.5, preset.name);
  const vars = themeVariables({ ...shared.DEFAULT_SETTINGS, backgroundColor: '#ffffff', textColor: '#000000' });
  assert.equal(vars['--base'], '255 255 255');
  assert.equal(vars['--ink'], '0 0 0');
  assert.equal(vars.colorScheme, 'light');
});
test('failed settings save preserves the last saved configuration and reports the error', async () => {
  global.window = { quickClip: { updateSettings: async () => ({ ok: false, error: 'Disk full' }) } };
  const { useSettingsStore: store } = load('src/stores/settings.store.ts', { '@shared/index': shared });
  await store.getState().update({ textColor: '#123456' });
  assert.equal(store.getState().settings.textColor, shared.DEFAULT_SETTINGS.textColor);
  assert.equal(store.getState().error, 'Disk full');
  assert.equal(store.getState().saving, false);
});
test('search ignores stale responses and keeps the total independent of filtered results', async () => {
  let first;
  global.window = { quickClip: {
    searchSnippets: (query) => query === 'old' ? new Promise((resolve) => { first = resolve; }) : Promise.resolve(ok([])),
    getSnippetCount: async () => ok(1200),
  } };
  const { useSnippetStore: store } = load('src/stores/snippet.store.ts');
  const old = store.getState().setQuery('old');
  await store.getState().setQuery('new');
  first(ok([{ id: 'outdated' }]));
  await old;
  assert.deepEqual(store.getState().snippets, []);
  assert.equal(store.getState().totalCount, 1200);
  assert.equal(store.getState().query, 'new');
});
test('database handles more than 500 snippets, storage caps and saved position settings', () => {
  const { DatabaseSync } = require('node:sqlite');
  const schema = load('electron/database/schema.ts');
  let db;
  class MemoryDatabase {
    constructor() { db = new DatabaseSync(':memory:'); }
    exec(sql) { return db.exec(sql); }
    prepare(sql) { return db.prepare(sql); }
    transaction(fn) { return (...args) => fn(...args); }
    close() { db.close(); }
  }
  const { databaseService: service } = load('electron/services/database.service.ts', {
    'node:fs': { default: require('node:fs') },
    'node:path': { default: require('node:path') },
    electron: { app: { getPath: () => require('node:os').tmpdir() } },
    'better-sqlite3': { default: MemoryDatabase },
    '../database/schema': schema,
    '../../src/types': shared,
  });
  try {
    service.init();
    service.updateSettings({ maxSnippets: 0 });
    for (let i = 0; i < 601; i++) service.upsertSnippet(`test snippet ${i}`);
    assert.equal(service.listSnippets().length, 601);
    assert.equal(service.searchSnippets('test snippet').length, 601);
    assert.equal(service.countSnippets(), 601);
    service.updateSettings({ maxSnippets: 500 });
    service.enforceLimit();
    assert.equal(service.countSnippets(), 500);
    service.updateSettings({ panelPosition: { x: -1800, y: 80 }, allowPanelMove: true, rememberPanelPosition: false });
    assert.deepEqual(service.getSettings().panelPosition, { x: -1800, y: 80 });
    assert.equal(service.getSettings().allowPanelMove, true);
    assert.equal(service.getSettings().rememberPanelPosition, false);
    service.updateSettings({ panelPosition: null });
    assert.equal(service.getSettings().panelPosition, null);
    db.prepare("UPDATE settings SET value = ? WHERE key = 'panelPosition'").run('{broken');
    assert.equal(service.getSettings().panelPosition, null);
  } finally { service.close(); }
});
test('rapid settings updates are serialized without losing the final color', async () => {
  let saved = { ...shared.DEFAULT_SETTINGS };
  global.window = { quickClip: {
    updateSettings: async (patch) => { await new Promise((resolve) => setTimeout(resolve, 2)); saved = { ...saved, ...patch }; return ok(saved); },
    getHotkeyStatus: async () => ok({ save: true, panel: true }),
  } };
  const { useSettingsStore: store } = load('src/stores/settings.store.ts', { '@shared/index': shared });
  await Promise.all([store.getState().update({ textColor: '#112233' }), store.getState().update({ textColor: '#445566' })]);
  assert.equal(store.getState().settings.textColor, '#445566');
  assert.equal(store.getState().saving, false);
});
test('tray settings event reaches the renderer and subscriptions are cleaned up', () => {
  const listeners = new Map();
  let api;
  load('electron/preload.ts', { electron: {
    contextBridge: { exposeInMainWorld: (_name, value) => { api = value; } },
    ipcRenderer: {
      on: (channel, handler) => listeners.set(channel, handler),
      removeListener: (channel, handler) => { if (listeners.get(channel) === handler) listeners.delete(channel); },
    },
  } });
  let opened = false;
  const off = api.onOpenSettings(() => { opened = true; });
  listeners.get('panel:open-settings')({});
  assert.equal(opened, true);
  off();
  assert.equal(listeners.has('panel:open-settings'), false);
});

function panelFixture(initial = {}) {
  const { EventEmitter } = require('node:events');
  let settings = { ...shared.DEFAULT_SETTINGS, ...initial };
  let workArea = { x: 0, y: 0, width: 1920, height: 1080 };
  const db = {
    getSettings: () => ({ ...settings }),
    updateSettings: (patch) => { settings = { ...settings, ...patch }; return { ...settings }; },
  };
  class Window extends EventEmitter {
    constructor(options) {
      super(); this.bounds = { x: options.x, y: options.y, width: options.width, height: options.height };
      this.movable = options.movable;
      this.webContents = new EventEmitter();
      this.webContents.setWindowOpenHandler = () => {};
      this.webContents.send = () => {};
    }
    getBounds() { return { ...this.bounds }; }
    setBounds(bounds) { this.bounds = bounds; this.emit('moved'); }
    setMovable(value) { this.movable = value; }
    setAlwaysOnTop() {}
    setVisibleOnAllWorkspaces() {}
    loadFile() { return Promise.resolve(); }
    showInactive() {}
    focus() {}
    hide() {}
    drag(x, y) {
      assert.equal(this.movable, true, 'native dragging must be enabled');
      this.bounds = { ...this.bounds, x, y }; this.emit('moved');
    }
  }
  const create = () => {
    const { panelService } = load('electron/services/panel.service.ts', {
      electron: { BrowserWindow: Window, screen: {
        getCursorScreenPoint: () => ({ x: 1000, y: 500 }),
        getDisplayNearestPoint: () => ({ workArea }),
      } },
      'node:path': { default: path },
      './database.service': { databaseService: db },
      './panel-position': load('electron/services/panel-position.ts'),
      '../../src/types': shared,
    });
    panelService.create();
    return panelService;
  };
  const service = create();
  const handlers = new Map();
  load('electron/ipc/settings.ipc.ts', {
    electron: { ipcMain: { handle: (name, handler) => handlers.set(name, handler) } },
    '../services/database.service': { databaseService: db },
    '../services/panel.service': { panelService: service },
    '../services/hotkey.service': { hotkeyService: {} },
    '../services/startup.service': { startupService: {} },
    './result': load('electron/ipc/result.ts'),
  }).registerSettingsIpc();
  return { service, create, db,
    update: (patch) => handlers.get('settings:update')({}, patch),
    action: (action) => handlers.get('settings:panel-position')({}, action),
    area: (area) => { workArea = area; },
  };
}

test('dragging left survives hide/show, locking and a fresh application instance', () => {
  const f = panelFixture({ allowPanelMove: true });
  f.service.show();
  f.service.browserWindow.drag(30, 50);
  f.service.hide(); f.service.show();
  assert.equal(f.service.browserWindow.getBounds().x, 30);
  assert.equal(f.action('fix').ok, true);
  assert.equal(f.service.browserWindow.movable, false);
  assert.equal(f.db.getSettings().rememberPanelPosition, true);
  assert.equal(f.db.getSettings().persistPanelPosition, true);
  const restarted = f.create(); restarted.show();
  assert.equal(restarted.browserWindow.getBounds().x, 30);
  assert.equal(restarted.browserWindow.getBounds().y, 50);
  assert.equal(restarted.browserWindow.movable, false);
});
test('reopen and restart preferences are independent', () => {
  const f = panelFixture({ allowPanelMove: true, rememberPanelPosition: false });
  f.service.show();
  f.service.browserWindow.drag(25, 45);
  f.service.hide(); f.service.show();
  assert.equal(f.service.browserWindow.getBounds().x, 1480, 'reopen returns to the default right edge');
  assert.equal(f.db.getSettings().panelPosition.x, 25, 'programmatic repositioning must not overwrite the last drag');
  const restarted = f.create(); restarted.show();
  assert.equal(restarted.browserWindow.getBounds().x, 25, 'first opening restores the persisted drag');
  restarted.hide(); restarted.show();
  assert.equal(restarted.browserWindow.getBounds().x, 1480, 'later openings respect the reopen switch');
});
test('session-only positions survive reopening but are cleared when persistence is disabled', () => {
  const f = panelFixture({ allowPanelMove: true });
  f.service.show(); f.service.browserWindow.drag(50, 60);
  assert.equal(f.update({ persistPanelPosition: false }).ok, true);
  assert.equal(f.db.getSettings().panelPosition, null);
  f.service.browserWindow.drag(80, 90);
  f.service.hide(); f.service.show();
  assert.equal(f.service.browserWindow.getBounds().x, 80);
  const restarted = f.create(); restarted.show();
  assert.equal(restarted.browserWindow.getBounds().x, 1480);
  assert.equal(f.update({ persistPanelPosition: true }).ok, true);
  assert.deepEqual(f.db.getSettings().panelPosition, { x: 80, y: 90 });
});
test('fix overrides both disabled memory options, reset clears the anchor and restores defaults', () => {
  const f = panelFixture({ allowPanelMove: true, rememberPanelPosition: false, persistPanelPosition: false });
  f.service.show(); f.service.browserWindow.drag(20, 40);
  assert.equal(f.action('fix').ok, true);
  const restarted = f.create(); restarted.show();
  assert.equal(restarted.browserWindow.getBounds().x, 20);
  assert.equal(f.action('reset').ok, true);
  assert.equal(f.db.getSettings().panelPosition, null);
  assert.equal(f.service.browserWindow.movable, false);
  assert.equal(f.service.browserWindow.getBounds().x, 1480);
  assert.equal(f.create().browserWindow.getBounds().x, 1480);
  assert.equal(f.action('unknown').ok, false);
});
test('saved positions remain visible after display removal, with support for negative display coordinates', () => {
  const f = panelFixture({ panelPosition: { x: -1800, y: 900 } });
  f.service.show();
  const bounds = f.service.browserWindow.getBounds();
  assert.equal(bounds.x, 0);
  assert.ok(bounds.y + bounds.height <= 1080);
  f.area({ x: -1920, y: 0, width: 1920, height: 1080 });
  f.service.show();
  assert.equal(f.service.browserWindow.getBounds().x, -1800);
});
test('renderer cannot inject saved coordinates and storage failures do not lock movement', () => {
  const f = panelFixture({ allowPanelMove: true });
  assert.equal(f.update({ panelPosition: { x: 9000000, y: 9000000 } }).ok, true);
  assert.equal(f.db.getSettings().panelPosition, null);
  f.update({ allowPanelMove: 'false', rememberPanelPosition: 0 });
  assert.equal(f.db.getSettings().allowPanelMove, true);
  assert.equal(f.db.getSettings().rememberPanelPosition, true);
  f.db.updateSettings = () => { throw new Error('Disk full'); };
  assert.equal(f.action('fix').ok, false);
  assert.equal(f.service.browserWindow.movable, true);
});
