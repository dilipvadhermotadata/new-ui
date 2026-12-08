import { h } from 'vue'

// Renders every named/scoped slot so template branches inside slots execute.
// `scope` is passed to each slot; override per-component via `scopes`.
export function slotStub(name, { scope = {}, emits = [] } = {}) {
  return {
    name,
    inheritAttrs: false,
    props: { modelValue: null, value: null, open: null },
    emits: [...emits, 'click', 'update:modelValue', 'update:value', 'submit', 'cancel', 'change'],
    setup(props, { slots, attrs, emit }) {
      return () =>
        h(
          'div',
          { ...attrs, 'data-stub': name, onClick: () => emit('click') },
          Object.keys(slots).map((s) => h('div', { 'data-slot': s }, slots[s](scope)))
        )
    },
  }
}

export function slotStubs(names, scopes = {}) {
  return Object.fromEntries(names.map((n) => [n, slotStub(n, { scope: scopes[n] || {} })]))
}

// Renders all slots with the given scope; `exposed` backs template refs.
export function scopedStub(name, scope, exposed = {}) {
  return {
    name,
    inheritAttrs: false,
    setup(_, { slots, expose }) {
      expose(exposed)
      return () =>
        h(
          'div',
          Object.keys(slots).map((n) => h('div', { 'data-slot': n }, slots[n](scope)))
        )
    },
  }
}

// Emits a value from a stubbed child found by css selector or [name, index].
export async function emitFrom(wrapper, finder, event, value) {
  const target = Array.isArray(finder)
    ? wrapper.findAllComponents({ name: finder[0] })[finder[1]]
    : wrapper.findComponent(finder)
  if (!target.exists()) throw new Error(`stub not found: ${finder}`)
  await target.vm.$emit(event, value)
}
