// Runs BEFORE setup.js so localStorage/sessionStorage exist when pinia's
// @vue/devtools-kit side-effect import calls localStorage.getItem.
// IMPORTANT: keep this file free of any imports that transitively load pinia.
;(() => {
  const _make = () => {
    let store = {}
    return {
      getItem: (k) => (k in store ? store[k] : null),
      setItem: (k, v) => {
        store[k] = String(v)
      },
      removeItem: (k) => {
        delete store[k]
      },
      clear: () => {
        store = {}
      },
      key: (i) => Object.keys(store)[i] ?? null,
      get length() {
        return Object.keys(store).length
      },
    }
  }
  const _patch = (name) => {
    const existing = globalThis[name]
    if (!existing || typeof existing.getItem !== 'function') {
      Object.defineProperty(globalThis, name, {
        value: _make(),
        configurable: true,
        writable: true,
      })
    }
  }
  _patch('localStorage')
  _patch('sessionStorage')
})()
