// Storage layer for the web demo.
//
// The demo talks to storage only through this interface:
//   list()          -> Promise<Holding[] | null>   (null = nothing saved yet)
//   add(holding)    -> Promise<Holding>            (the saved record, with id)
//   remove(id)      -> Promise<void>
//   replaceAll(arr) -> Promise<Holding[]>
//   persistent      -> boolean (false = data lives only until the tab closes)
//
// To move to a real backend (e.g. Supabase + login), write an adapter with the same
// five members that calls the API and pass it to initDemo(). Nothing else changes.

/**
 * @param {string} key  storage key
 * @param {{validate:(h:any)=>boolean, max:number, storage?:Storage}} options
 *        `storage` defaults to window.localStorage; pass a fake one in tests.
 */
export function createLocalAdapter(key, { validate, max, storage } = {}) {
  let ls = null;
  let memory = null;
  let ok = true;
  try {
    ls = storage ?? globalThis.localStorage; // the getter itself can throw when storage is blocked
    ls.setItem(key + "-probe", "1");
    ls.removeItem(key + "-probe");
  } catch {
    ok = false; // fall back to memory
  }

  const read = () => {
    if (!ok) return memory;
    try {
      const raw = ls.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null; // corrupted JSON -> treat as nothing saved
    }
  };

  const write = (list) => {
    if (!ok) { memory = list; return; }
    try {
      ls.setItem(key, JSON.stringify(list));
    } catch {
      ok = false; // quota exceeded or blocked mid-session
      memory = list;
      adapter.persistent = false;
    }
  };

  const clean = (arr) => (Array.isArray(arr) ? arr.filter(validate).slice(0, max) : null);

  const adapter = {
    persistent: ok,
    list: () => Promise.resolve(clean(read())),
    add(h) {
      const arr = clean(read()) ?? [];
      // a server would assign the id; locally we make one
      const saved = { ...h, id: "h" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6) };
      arr.push(saved);
      write(arr);
      return Promise.resolve(saved);
    },
    remove(id) {
      write((clean(read()) ?? []).filter((x) => x.id !== id));
      return Promise.resolve();
    },
    replaceAll(list) {
      write(list.slice());
      return Promise.resolve(list.slice());
    },
  };
  return adapter;
}
