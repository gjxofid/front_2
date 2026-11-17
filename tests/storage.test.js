import { test } from "node:test";
import assert from "node:assert/strict";
import { createLocalAdapter } from "../js/storage.js";
import { isValidHolding, MAX_HOLD } from "../js/holdings.js";

/** Minimal in-memory Storage. `failAfter` makes setItem throw after N writes (quota). */
function fakeStorage({ failAfter = Infinity } = {}) {
  const map = new Map();
  let writes = 0;
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => {
      if (++writes > failAfter) throw new Error("QuotaExceededError");
      map.set(k, String(v));
    },
    removeItem: (k) => map.delete(k),
  };
}
const opts = (storage) => ({ validate: isValidHolding, max: MAX_HOLD, storage });
const h = (name) => ({ name, country: "US", freq: "q3", month: null, amount: 1000 });

test("first visit: nothing saved yet", async () => {
  const store = createLocalAdapter("k", opts(fakeStorage()));
  assert.equal(await store.list(), null);
  assert.equal(store.persistent, true);
});

test("add, list, remove, replaceAll", async () => {
  const store = createLocalAdapter("k", opts(fakeStorage()));
  const a = await store.add(h("A"));
  const b = await store.add(h("B"));
  assert.ok(a.id && b.id && a.id !== b.id);
  assert.deepEqual((await store.list()).map((x) => x.name), ["A", "B"]);
  await store.remove(a.id);
  assert.deepEqual((await store.list()).map((x) => x.name), ["B"]);
  await store.replaceAll([]);
  assert.deepEqual(await store.list(), []); // empty list, not null: no re-seeding after "clear all"
});

test("data survives a new adapter on the same storage (page reload)", async () => {
  const ls = fakeStorage();
  await createLocalAdapter("k", opts(ls)).add(h("A"));
  assert.equal((await createLocalAdapter("k", opts(ls)).list()).length, 1);
});

test("corrupted JSON is treated as nothing saved", async () => {
  const ls = fakeStorage();
  ls.setItem("k", "{broken");
  assert.equal(await createLocalAdapter("k", opts(ls)).list(), null);
});

test("tampered entries are filtered out", async () => {
  const ls = fakeStorage();
  ls.setItem("k", JSON.stringify([{ id: "1", ...h("ok") }, { id: "2", ...h(""), }, { id: "3", ...h("x"), amount: -3 }]));
  assert.deepEqual((await createLocalAdapter("k", opts(ls)).list()).map((x) => x.name), ["ok"]);
});

test("blocked storage falls back to memory", async () => {
  const blocked = { setItem() { throw new Error("SecurityError"); }, getItem() { throw new Error("SecurityError"); }, removeItem() {} };
  const store = createLocalAdapter("k", opts(blocked));
  assert.equal(store.persistent, false);
  await store.add(h("A"));
  assert.equal((await store.list()).length, 1);
});

test("quota error mid-session switches to memory without losing the write", async () => {
  const store = createLocalAdapter("k", opts(fakeStorage({ failAfter: 2 }))); // probe uses 1 write
  await store.add(h("A"));
  await store.add(h("B")); // this write fails
  assert.equal(store.persistent, false);
  assert.deepEqual((await store.list()).map((x) => x.name), ["A", "B"]);
});
