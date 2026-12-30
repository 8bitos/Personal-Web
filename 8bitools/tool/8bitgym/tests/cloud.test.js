const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const cloudSource = fs.readFileSync(require.resolve('../firebase-sync.js'), 'utf8')
  .replace(/^import[\s\S]*?;\r?$/gm, '');

function mockCloud(initial) {
  let backup = initial;
  let next = Promise.resolve();
  const window = {
    EIGHTBIT_FIREBASE_CONFIG: { apiKey: 'test', authDomain: 'test', projectId: 'test', appId: 'test' },
    dispatchEvent() {}
  };
  const makeSnapshot = () => ({ exists: () => backup !== null, data: () => structuredClone(backup) });
  const context = {
    window, Event,
    initializeApp: () => ({}), getAuth: () => ({}), getFirestore: () => ({}),
    onAuthStateChanged: (_, listener) => listener({ uid: 'test-user' }),
    doc: (_, collection, id) => `${collection}/${id}`,
    getDocFromServer: async () => makeSnapshot(),
    runTransaction: (_, transaction) => {
      const operation = next.then(() => transaction({
        get: async () => makeSnapshot(),
        set: (_, data) => { backup = structuredClone(data); }
      }));
      next = operation.catch(() => {});
      return operation;
    }
  };
  vm.runInNewContext(cloudSource, context);
  return window.EIGHTBIT_CLOUD;
}

test('a second device cannot replace a newer backup using the same baseline', async () => {
  const version = '2026-12-01T10:00:00.000Z';
  const api = mockCloud({ updatedAt: version, workouts: [] });
  const [first, second] = await Promise.all([
    api.saveBackup({ workouts:[{ id:'first' }] }, version, 'test-user'),
    api.saveBackup({ workouts:[{ id:'second' }] }, version, 'test-user')
  ]);
  assert.ok(first.updatedAt > version);
  assert.equal(second.conflict, true);
  assert.deepEqual(second.remote.workouts, [{ id:'first' }]);
  assert.deepEqual((await api.loadBackup()).workouts, [{ id:'first' }]);
  const confirmed = await api.saveBackup({ workouts:[{ id:'second' }] }, second.remote.updatedAt, 'test-user');
  assert.ok(confirmed.updatedAt > first.updatedAt);
});

test('a fresh device can create a backup only if no cloud version exists', async () => {
  const api = mockCloud(null);
  const created = await api.saveBackup({ workouts:[] }, null, 'test-user');
  assert.ok(created.updatedAt);
  const freshDevice = await api.saveBackup({ workouts:[] }, null, 'test-user');
  assert.equal(freshDevice.conflict, true);
  await assert.rejects(api.saveBackup({ workouts:[] }, created.updatedAt, 'other-user'), /NOT_SIGNED_IN/);
});
