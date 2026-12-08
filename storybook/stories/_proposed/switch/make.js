/**
 * Before | Suggested switch for product components.
 *
 *   wrap(MAlert) → a component that renders
 *     Before:    the real product MAlert, untouched (same props, slots, events, ref)
 *     Suggested: the suggested component, via adapters/MAlert.js
 *
 * Used in two places, so every docs page and every product composite switches:
 *   - story imports of '@ui/components/…' / '@components/…' are redirected to
 *     wrapped versions (Vite plugin "ds-switch" in .storybook/main.js)
 *   - the global registrations (app.component('MAlert')) are replaced in
 *     .storybook/preview.js, so Floto* components that use <MAlert> switch too
 *
 * An adapter is   export default (p, slots, ctx) => vnode
 *   p      product props/attrs, keys camelCased, events as onX
 *   slots  the product slots, unchanged
 *   ctx    { Orig, ref, bool }   Orig = the product component (fallback)
 */
import { h, defineComponent, ref, camelize, getCurrentInstance } from 'vue'
import { designMode, markSwitchable } from './mode'

const files = import.meta.glob('./adapters/*.js', { eager: true })
export const adapters = Object.fromEntries(
  Object.entries(files)
    .map(([path, mod]) => [path.split('/').pop().replace(/\.js$/, ''), mod.default])
    // _helpers.js files hold shared code, not adapters
    .filter(([name, fn]) => !name.startsWith('_') && typeof fn === 'function')
)

/** Boolean attribute as written in a template: <MAlert closable> gives ''. */
export const bool = (v) => v === '' || v === true || v === 'true'

const normalize = (attrs) => {
  const out = {}
  for (const [k, v] of Object.entries(attrs)) out[/^on[A-Z]/.test(k) || k === 'class' || k === 'style' ? k : camelize(k)] = v
  return out
}

const cache = new WeakMap()

export function wrap(C) {
  if (!C || (typeof C !== 'object' && typeof C !== 'function')) return C
  const adapt = adapters[C.name]
  if (!adapt) return C
  if (cache.has(C)) return cache.get(C)
  const W = defineComponent({
    name: C.name,
    inheritAttrs: false,
    setup(_, { attrs, slots, expose }) {
      const inner = ref()
      // A `key` on <MMenuItem key="…"> stays on the wrapper's vnode and never reaches
      // attrs; parents like Ant's Menu read it from the child, so pass it through.
      const vnodeKey = getCurrentInstance()?.vnode.key ?? undefined
      // Parent code that calls methods on the product component's ref keeps working.
      expose(new Proxy({}, {
        get: (_t, k) => inner.value?.[k],
        has: (_t, k) => !!inner.value && k in inner.value,
      }))
      // This page has a component that looks different in Suggested mode.
      markSwitchable()
      return () =>
        designMode.value === 'suggested'
          ? adapt(normalize(attrs), slots, { Orig: C, ref: inner, bool })
          : h(C, { ...attrs, key: vnodeKey, ref: inner }, slots)
    },
  })
  // Keep the product component's props table on the docs page.
  if (C.__docgenInfo) W.__docgenInfo = C.__docgenInfo
  if (C.props) W.__productProps = C.props
  // The untouched product component, for pages that must always show today's look.
  W.__orig = C
  cache.set(C, W)
  return W
}

/** Replace the app's global registrations (MAlert, FlotoX …) that have an adapter. */
export function installSwitches(app) {
  for (const name of Object.keys(adapters)) {
    const C = app.component(name)
    if (!C) continue
    delete app._context.components[name] // replace without Vue's "already registered" warning
    app.component(name, wrap(C))
  }
}
