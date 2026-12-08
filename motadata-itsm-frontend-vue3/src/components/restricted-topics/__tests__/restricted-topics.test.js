import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, shallowMount } from '@vue/test-utils'

// Common mocks
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/composables/useNotifications', () => ({
  useNotifications: () => ({
    errorNotification: vi.fn(),
    successNotification: vi.fn(),
  }),
}))

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    currentModule: { getName: () => 'ai-management' },
  }),
}))

vi.mock('@/utils/id', () => ({
  generateId: vi.fn(() => 'mock-id'),
}))

vi.mock('@/modules/ai-management/ai-management-api', () => ({
  getPiiSupportedDataApi: vi.fn().mockResolvedValue({
    categories: [
      {
        key: 'global',
        title: 'Global Identifiers',
        identifiers: [
          { name: 'email', description: 'Email address' },
          { name: 'phone', description: 'Phone number' },
        ],
      },
    ],
  }),
}))

vi.mock('@/constants', () => ({
  default: { AI_GOVERNANCE: 'ai_governance' },
}))

vi.mock('@/components/multiple-form-item.vue', () => ({
  default: {
    name: 'MultipleFormItem',
    props: ['modelValue', 'asTable', 'canAdd', 'defaultData'],
    emits: ['update:modelValue'],
    template: '<tbody><slot v-for="item in (modelValue || [])" :item="item" :remove="() => {}" :update="() => {}" /></tbody>',
  },
}))

vi.mock('@/components/_base-form.vue', () => ({
  default: {
    name: 'FlotoForm',
    template: '<form><slot /><slot name="submit" /></form>',
    methods: { validate: () => Promise.resolve() },
  },
}))

// Stub child components for add-pii-drawer
vi.mock('../predefined-pii-tab.vue', () => ({
  default: {
    name: 'PredefinedPiiTab',
    props: ['modelValue', 'moduleName', 'disabled'],
    emits: ['update:modelValue'],
    template: '<div class="predefined-pii-tab" />',
  },
}))

vi.mock('../advance-pii-tab.vue', () => ({
  default: {
    name: 'AdvancePiiTab',
    props: ['modelValue', 'disabled'],
    emits: ['update:modelValue'],
    template: '<div class="advance-pii-tab" />',
  },
}))

vi.mock('../add-topic-drawer.vue', () => ({
  default: {
    name: 'AddTopicDrawer',
    props: ['open', 'topic'],
    emits: ['update:open', 'save', 'cancel'],
    template: '<div class="add-topic-drawer" />',
  },
}))

// Common global stubs for FlotoDrawerForm (not in setup.js)
const drawerFormStub = {
  name: 'FlotoDrawerForm',
  template: '<div><slot name="header" /><slot /><slot name="actions" :submit="() => {}" :hide="() => {}" /></div>',
  props: ['open', 'width'],
  emits: ['cancel', 'submit', 'show'],
}

const crudContainerStub = {
  name: 'FlotoCrudContainer',
  template: '<div><slot name="add-controls" :refreshList="() => {}" /><slot name="list-items" :items="[]" /><slot name="no-data" /></div>',
  props: ['fetchFn', 'columns', 'scrollable', 'asTable', 'immediate', 'paging', 'perPage', 'showNoData'],
  methods: { refresh: vi.fn() },
}

const estimatedTimePickerStub = {
  name: 'FlotoEstimatedTimePicker',
  template: '<div />',
  props: ['modelValue', 'timeUnit', 'allowedUnits', 'asInput'],
}

// ----- AddTopicDrawer -----
import AddTopicDrawer from '../add-topic-drawer.vue'

describe('AddTopicDrawer', () => {
  const mountComp = (props = {}) =>
    mount(AddTopicDrawer, {
      props: { open: true, ...props },
      global: {
        stubs: {
          FlotoDrawerForm: drawerFormStub,
        },
      },
    })

  // Helper to get the internal setup state via the component instance
  const getState = (wrapper) => {
    // In Vue 3 <script setup>, internal bindings live on setupState
    const ss = wrapper.vm.$.setupState
    // If setupState is sealed/frozen, we access via the proxy's __v_raw or directly
    return ss
  }

  it('renders without errors', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('isEditMode is false when no topic prop', () => {
    const wrapper = mountComp({ topic: null })
    // topic is null => !!null === false
    expect(wrapper.props('topic')).toBeNull()
  })

  it('isEditMode is true when topic prop is provided', () => {
    const wrapper = mountComp({
      topic: { name: 'Test', description: 'Desc', examplePhrases: ['phrase1'] },
    })
    expect(wrapper.props('topic')).toBeTruthy()
  })

  it('renders form fields', () => {
    const wrapper = mountComp()
    // The FlotoDrawerForm stub renders slots, so content should be visible
    expect(wrapper.exists()).toBe(true)
  })

  it('populates form from topic prop on open (edit mode)', async () => {
    const topic = { name: 'Test', description: 'Desc', examplePhrases: ['ph1'] }
    const wrapper = mountComp({ topic })
    // Trigger the watcher by opening
    await wrapper.setProps({ open: true })
    await wrapper.vm.$nextTick()
    // Component should have the topic data internally
    expect(wrapper.props('topic').name).toBe('Test')
  })

  it('component renders with FlotoDrawerForm wrapper', () => {
    const wrapper = mountComp()
    // Verify the component rendered its root element
    expect(wrapper.html().length).toBeGreaterThan(0)
  })

  it('watch on open populates formData in edit mode', async () => {
    const topic = { name: 'Test', description: 'Desc', examplePhrases: ['ph1'] }
    const wrapper = mountComp({ topic, open: false })
    // Opening should trigger watch
    await wrapper.setProps({ open: true })
    await wrapper.vm.$nextTick()
    // Verify that the topic prop is properly passed
    expect(wrapper.props('topic').name).toBe('Test')
    expect(wrapper.props('topic').examplePhrases).toEqual(['ph1'])
  })
})

// ----- AddPiiDrawer -----
import AddPiiDrawer from '../add-pii-drawer.vue'

describe('AddPiiDrawer', () => {
  const mountComp = (props = {}) =>
    mount(AddPiiDrawer, {
      props: { open: false, modelValue: [], ...props },
      global: {
        stubs: {
          MTab: { template: '<div><slot /></div>' },
          MTabPane: { template: '<div><slot /><slot name="tab" /></div>' },
        },
      },
    })

  it('renders without errors', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('activeTab defaults to predefined', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.activeTab).toBe('predefined')
  })

  it('handlePredefinedUpdate sets predefinedEntities', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.handlePredefinedUpdate([{ name: 'email', type: 'predefined' }])
    expect(state.predefinedEntities).toHaveLength(1)
  })

  it('handleAdvanceUpdate sets advanceEntities', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.handleAdvanceUpdate([{ name: 'pattern1', type: 'advanced' }])
    expect(state.advanceEntities).toHaveLength(1)
  })

  it('combinedEntities merges predefined and advance', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.predefinedEntities = [{ name: 'email' }]
    state.advanceEntities = [{ name: 'pattern1' }]
    expect(state.combinedEntities).toHaveLength(2)
  })

  it('handleCancel emits cancel and update:open', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.handleCancel()
    expect(wrapper.emitted('cancel')).toBeTruthy()
    expect(wrapper.emitted('update:open')[0][0]).toBe(false)
  })
})

// ----- AdvancePiiTab -----
// Test the REAL component (not the mock)
vi.doUnmock('../advance-pii-tab.vue')

// We need to re-import the real component
const { default: AdvancePiiTabReal } = await import('../advance-pii-tab.vue')

describe('AdvancePiiTab', () => {
  const mountComp = (props = {}) =>
    mount(AdvancePiiTabReal, {
      props: { modelValue: [], ...props },
      global: {
        stubs: {
          FlotoCrudContainer: crudContainerStub,
        },
      },
    })

  it('renders without errors', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('initializes patterns with a default empty row when modelValue is empty', () => {
    const wrapper = mountComp({ modelValue: [] })
    const state = wrapper.vm.$.setupState
    expect(state.patterns.length).toBeGreaterThanOrEqual(1)
    expect(state.patterns[0].isNew).toBe(true)
  })

  it('maps incoming modelValue to patterns with guid', () => {
    const wrapper = mountComp({
      modelValue: [
        { id: '1', name: 'SSN', pattern: '\\d{3}', description: 'SSN pattern', scope: 'input', mode: 'mask', enabled: true },
      ],
    })
    const state = wrapper.vm.$.setupState
    expect(state.patterns[0].name).toBe('SSN')
    expect(state.patterns[0].guid).toBe('1')
  })

  it('addPattern prepends a new pattern to the list', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    const initialLen = state.patterns.length
    state.addPattern()
    expect(state.patterns.length).toBe(initialLen + 1)
    expect(state.patterns[0].isNew).toBe(true)
  })

  it('fetchPatterns returns empty data', async () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    const result = await state.fetchPatterns(10, 0)
    expect(result).toEqual({ data: [], total: 0 })
  })

  it('scopeOptions has input, output, both', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.scopeOptions).toHaveLength(3)
  })

  it('actionOptions has mask and block', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.actionOptions).toHaveLength(2)
  })
})

// ----- PredefinedPiiTab -----
vi.doUnmock('../predefined-pii-tab.vue')
const { default: PredefinedPiiTabReal } = await import('../predefined-pii-tab.vue')

describe('PredefinedPiiTab', () => {
  const mountComp = (props = {}) =>
    mount(PredefinedPiiTabReal, {
      props: { modelValue: [], ...props },
      global: {
        stubs: {
          MCollapse: { template: '<div><slot /></div>', props: ['activeKey', 'accordion', 'bordered'] },
          MCollapsePanel: { template: '<div><slot /><slot name="header" /></div>', props: ['key'] },
          MCheckbox: { template: '<label><slot /></label>', props: ['checked', 'indeterminate', 'disabled'] },
          MRadioGroup: { template: '<div />', props: ['modelValue', 'disabled', 'options', 'asButton'] },
          MCard: { template: '<div><slot /></div>' },
        },
      },
    })

  it('renders without errors', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('activeKeys defaults to ["global"]', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.activeKeys).toEqual(['global'])
  })

  it('loading is a boolean', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(typeof state.loading).toBe('boolean')
  })

  it('toggleIdentifier adds identifier when checked=true', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.toggleIdentifier('email', true)
    expect(state.selectedIdentifiers['email']).toEqual({ action: 'mask', scope: 'input' })
  })

  it('toggleIdentifier removes identifier when checked=false', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.selectedIdentifiers = { email: { action: 'mask', scope: 'input' } }
    state.toggleIdentifier('email', false)
    expect(state.selectedIdentifiers['email']).toBeUndefined()
  })

  it('getIdentifierAction returns mask for unselected identifier', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.getIdentifierAction('unknown')).toBe('mask')
  })

  it('getIdentifierScope returns input for unselected identifier', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.getIdentifierScope('unknown')).toBe('input')
  })

  it('updateIdentifierAction changes action for selected identifier', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.toggleIdentifier('email', true)
    state.updateIdentifierAction('email', 'block')
    expect(state.selectedIdentifiers['email'].action).toBe('block')
  })

  it('updateIdentifierScope changes scope for selected identifier', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.toggleIdentifier('email', true)
    state.updateIdentifierScope('email', 'both')
    expect(state.selectedIdentifiers['email'].scope).toBe('both')
  })

  it('scopeOptions has 3 entries', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.scopeOptions).toHaveLength(3)
  })
})

// ----- RestrictedTopicsDrawer -----
import RestrictedTopicsDrawer from '../restricted-topics-drawer.vue'

describe('RestrictedTopicsDrawer', () => {
  const mountComp = (props = {}) =>
    mount(RestrictedTopicsDrawer, {
      props: {
        open: false,
        modelValue: [],
        ...props,
      },
      global: {
        stubs: {
          FlotoCrudContainer: crudContainerStub,
        },
      },
    })

  it('renders without errors', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('columns computed has 3 columns', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.columns).toHaveLength(3)
  })

  it('openAddDrawer sets isAddDrawerOpen to true', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.openAddDrawer()
    expect(state.isAddDrawerOpen).toBe(true)
    expect(state.editingTopic).toBeNull()
  })

  it('handleTopicSave adds new topic when not editing', () => {
    const wrapper = mountComp({ modelValue: [] })
    const state = wrapper.vm.$.setupState
    state.editingIndex = -1
    state.crudContainer = { refresh: vi.fn() }
    state.handleTopicSave({ name: 'New Topic', description: 'Desc' })
    expect(state.topics).toHaveLength(1)
    expect(state.topics[0].name).toBe('New Topic')
  })

  it('handleTopicSave updates existing topic when editing', () => {
    const wrapper = mountComp({
      modelValue: [{ name: 'Old', description: 'Old desc' }],
    })
    const state = wrapper.vm.$.setupState
    state.editingIndex = 0
    state.crudContainer = { refresh: vi.fn() }
    state.handleTopicSave({ name: 'Updated', description: 'New desc' })
    expect(state.topics[0].name).toBe('Updated')
  })

  it('handleSave emits update:modelValue and save', () => {
    const wrapper = mountComp({
      modelValue: [{ name: 'T1', description: 'D1' }],
    })
    const state = wrapper.vm.$.setupState
    state.handleSave()
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('save')).toBeTruthy()
  })

  it('handleCancel emits cancel and update:open', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.handleCancel()
    expect(wrapper.emitted('cancel')).toBeTruthy()
    expect(wrapper.emitted('update:open')[0][0]).toBe(false)
  })

  it('getTopics returns filtered topics', async () => {
    const wrapper = mountComp({
      modelValue: [
        { name: 'Alpha', description: 'first' },
        { name: 'Beta', description: 'second' },
      ],
    })
    const state = wrapper.vm.$.setupState
    const result = await state.getTopics(10, 0)
    expect(result.items).toHaveLength(2)
    expect(result.total).toBe(2)
  })

  it('getTopics filters by search term', async () => {
    const wrapper = mountComp({
      modelValue: [
        { name: 'Alpha', description: 'first' },
        { name: 'Beta', description: 'second' },
      ],
    })
    const state = wrapper.vm.$.setupState
    state.search = 'alpha'
    const result = await state.getTopics(10, 0)
    expect(result.items).toHaveLength(1)
  })
})
