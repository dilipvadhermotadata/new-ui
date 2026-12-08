import { h, defineComponent } from 'vue'
import { vi } from 'vitest'

// Shared stubs for the three CRUD selectors: the crud container renders every named
// slot with a scope whose callbacks are spies, so the template wiring can be asserted.
export const createScope = (item = {}) => ({
  item,
  refreshList: vi.fn(),
  create: vi.fn(),
  edit: vi.fn(),
  remove: vi.fn(),
  submit: vi.fn(),
  cancel: vi.fn(),
  resetForm: vi.fn(),
  processing: false,
})

export const buildStubs = (scope, { showCreateForm = vi.fn() } = {}) => ({
  FlotoCrudContainer: defineComponent({
    name: 'FlotoCrudContainer',
    inheritAttrs: false,
    emits: ['selection-change'],
    setup(_, { slots, expose }) {
      expose({ showCreateForm })
      return () =>
        h(
          'div',
          Object.keys(slots).map((s) => h('div', { 'data-slot': s }, slots[s](scope)))
        )
    },
  }),
  MInput: defineComponent({
    name: 'MInput',
    props: ['modelValue'],
    emits: ['update:modelValue', 'enterKey'],
    setup(_, { slots }) {
      return () => h('div', { class: 'm-input' }, slots.prefix?.())
    },
  }),
  FlotoModuleSelector: defineComponent({
    name: 'FlotoModuleSelector',
    props: ['modelValue', 'availableModules'],
    emits: ['update:modelValue'],
    setup(_, { slots }) {
      return () =>
        h('div', slots.trigger?.({ selectedItem: { text: 'All modules' }, toggle: vi.fn() }))
    },
  }),
  PrivacyFilter: defineComponent({
    name: 'PrivacyFilter',
    props: ['modelValue'],
    emits: ['update:modelValue', 'change'],
    setup() {
      return () => h('div')
    },
  }),
  MButton: defineComponent({
    name: 'MButton',
    emits: ['click'],
    setup(_, { slots, attrs, emit }) {
      return () =>
        h(
          'button',
          { id: attrs.id, class: attrs.class, onClick: () => emit('click') },
          slots.default?.()
        )
    },
  }),
  MTooltip: defineComponent({
    name: 'MTooltip',
    setup(_, { slots }) {
      return () => h('span', [slots.trigger?.(), slots.default?.()])
    },
  }),
  FlotoAnchorLink: defineComponent({
    name: 'FlotoAnchorLink',
    emits: ['click'],
    setup(_, { slots, attrs, emit }) {
      return () => h('a', { class: attrs.class, onClick: () => emit('click') }, slots.default?.())
    },
  }),
  FlotoDeleteBtn: defineComponent({
    name: 'FlotoDeleteBtn',
    props: ['message'],
    emits: ['confirm'],
    setup(_, { attrs, emit }) {
      return () => h('i', { class: ['delete', attrs.class] })
    },
  }),
  WidgetForm: defineComponent({
    name: 'WidgetForm',
    props: ['widgetType', 'value', 'resetForm', 'disabled'],
    setup() {
      return () => h('div')
    },
  }),
  ShortcutForm: defineComponent({
    name: 'ShortcutForm',
    props: ['value', 'resetForm', 'disabled'],
    setup() {
      return () => h('div')
    },
  }),
})
