import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

const { errorNotification, collectResults } = vi.hoisted(() => ({
  errorNotification: vi.fn(),
  // guid -> what that entry's collect() should answer; absent means "echo the entry back"
  collectResults: {},
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (k, p) => (p ? `${k}:${JSON.stringify(p)}` : k),
    tc: (k, count) => (count === undefined ? k : `${k}#${count}`),
  }),
}))

vi.mock('@/composables/useNotifications', () => ({
  useNotifications: () => ({ errorNotification }),
}))

// availableModules is a real ref: the component reads `.value` inside a computed.
vi.mock('@/state/license/helpers', async () => {
  const { ref } = await import('vue')
  return { useLicenseComputed: () => ({ availableModules: ref(['request', 'task', 'cmdb']) }) }
})

let guidCounter = 0
vi.mock('@/utils/id', () => ({ generateId: () => `guid-${++guidCounter}` }))

vi.mock('@/constants', () => ({
  default: new Proxy(
    {},
    { get: (_, prop) => (typeof prop === 'string' ? prop.toLowerCase() : undefined) }
  ),
}))

vi.mock('../../helper/access-scope-available-modules', () => ({
  getLicensedScopeModules: vi.fn(() => [
    { key: 'request', value: 'request', text: 'Request', icon: 'ticket-alt' },
    { key: 'task', value: 'task', text: 'Task', icon: 'tasks' },
    { key: 'cmdb', value: 'cmdb', text: 'CMDB', icon: 'ci' },
  ]),
}))

// The entry is covered by its own suite; here it only has to hand `collect()` back.
vi.mock('../access-scope-module-entry.vue', () => ({
  default: {
    name: 'AccessScopeModuleEntry',
    props: ['modelValue', 'moduleOptions', 'takenTaskModules', 'disabled'],
    emits: ['update:modelValue', 'remove'],
    template: '<div class="stub-entry" />',
    methods: {
      collect() {
        const forced = collectResults[this.modelValue.guid]
        return forced === undefined ? this.modelValue : forced
      },
    },
  },
}))

import Form from '../access-scope-configuration-form.vue'

// FlotoForm's global stub exposes no submit(), which the component's own submit() calls through.
// Like the real one, validate() rejects and submit() emits nothing when a field fails.
let fieldsValid = true
const FlotoFormStub = {
  name: 'FlotoForm',
  emits: ['submit'],
  template: '<form class="stub-FlotoForm"><slot /><slot name="submit" /></form>',
  setup(_, { emit }) {
    return {
      validate: () => (fieldsValid ? Promise.resolve(true) : Promise.reject(new Error('invalid'))),
      submit: () => fieldsValid && emit('submit'),
    }
  },
}
const MButtonStub = {
  name: 'MButton',
  props: ['disabled'],
  emits: ['click'],
  template: '<button class="stub-MButton" @click="$emit(\'click\')"><slot /></button>',
}
const moduleEntry = (overrides = {}) => ({
  moduleName: 'request',
  taskModules: [],
  viewAccessType: 'all',
  updateAccessType: null,
  viewAccessQualification: { groups: [], operators: [] },
  updateAccessQualification: { groups: [], operators: [] },
  ...overrides,
})

const mountForm = (defaultValue = {}) =>
  mount(Form, {
    props: {
      defaultValue: {
        defaultScope: false,
        modules: [],
        ...defaultValue,
      },
    },
    global: { stubs: { FlotoForm: FlotoFormStub, MButton: MButtonStub } },
  })

const state = (wrapper) => wrapper.vm.$.setupState
const entries = (wrapper) => wrapper.findAllComponents({ name: 'AccessScopeModuleEntry' })
const shownEntries = (wrapper) => entries(wrapper).filter((entry) => entry.isVisible())
const railItems = (wrapper) => wrapper.findAll('.section-rail-item')
const railItem = (wrapper, text) => railItems(wrapper).find((item) => item.text() === text)
const notConfigured = (wrapper) => wrapper.find('.module-not-configured')

describe('components/access-scope-configuration-form.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    fieldsValid = true
    guidCounter = 0
    Object.keys(collectResults).forEach((k) => delete collectResults[k])
  })

  describe('seeding', () => {
    it('renders without errors', () => {
      expect(mountForm().exists()).toBe(true)
    })

    // A module nobody configures has no entry, so it is never sent and stays closed.
    it('starts a new scope with no entries at all', () => {
      expect(state(mountForm()).formData.modules).toEqual([])
    })

    it('gives every seeded entry a guid, so the v-for key is stable', () => {
      const wrapper = mountForm({ modules: [moduleEntry(), moduleEntry({ moduleName: 'cmdb' })] })

      const guids = state(wrapper).formData.modules.map((m) => m.guid)
      expect(guids).toEqual(['guid-1', 'guid-2'])
    })

    // Save reads each entry's conditions out of its own builders, so hidden ones stay mounted.
    it('keeps every entry mounted, whichever module is shown', () => {
      const wrapper = mountForm({ modules: [moduleEntry(), moduleEntry({ moduleName: 'cmdb' })] })

      expect(entries(wrapper)).toHaveLength(2)
      expect(shownEntries(wrapper)).toHaveLength(1)
    })

    it('hands every entry the licensed modules for its name and icon', () => {
      const wrapper = mountForm({ modules: [moduleEntry()] })

      expect(
        entries(wrapper)[0]
          .props('moduleOptions')
          .map((m) => m.value)
      ).toEqual(['request', 'task', 'cmdb'])
    })
  })

  describe('isDisabled', () => {
    it('is false for a new scope', () => {
      expect(state(mountForm()).isDisabled).toBe(false)
    })

    it('mirrors !canEdit once the scope exists', () => {
      expect(state(mountForm({ id: 1, canEdit: false })).isDisabled).toBe(true)
      expect(state(mountForm({ id: 1, canEdit: true })).isDisabled).toBe(false)
    })

    it('passes disabled down to every entry', () => {
      const wrapper = mountForm({ id: 1, canEdit: false, modules: [moduleEntry()] })

      expect(entries(wrapper)[0].props('disabled')).toBe(true)
    })

    it('offers no way to add access when read-only', async () => {
      const wrapper = mountForm({ id: 1, canEdit: false, modules: [moduleEntry()] })

      await railItem(wrapper, 'CMDB').trigger('click')
      expect(notConfigured(wrapper).exists()).toBe(true)
      expect(wrapper.find('#configure-module-btn').exists()).toBe(false)

      await railItem(wrapper, 'Task').trigger('click')
      expect(wrapper.find('#add-task-entry-btn').exists()).toBe(false)
    })
  })

  describe('covered and closed modules', () => {
    it('counts each module once', () => {
      const wrapper = mountForm({
        modules: [moduleEntry({ moduleName: 'task' }), moduleEntry({ moduleName: 'task' })],
      })

      expect(state(wrapper).coveredModules).toEqual(['task'])
    })

    it('reports the licensed modules a scope leaves closed', () => {
      const wrapper = mountForm({ modules: [moduleEntry()] })

      expect(state(wrapper).closedModules.map((m) => m.value)).toEqual(['task', 'cmdb'])
    })

    const summary = (wrapper) => wrapper.find('.module-access-header .module-access-summary').text()

    it('names the only modules a partial scope opens under the section title', () => {
      const wrapper = mountForm({ modules: [moduleEntry(), moduleEntry({ moduleName: 'cmdb' })] })

      expect(summary(wrapper)).toContain('access_scope_visible_modules')
      expect(summary(wrapper)).toContain('Request, CMDB')
      expect(summary(wrapper)).not.toContain('Task')
    })

    it('shows the how-to hint until a module is configured', () => {
      expect(summary(mountForm())).toBe('module_access_hint')
    })

    it('falls back to the hint once every licensed module is covered', () => {
      const wrapper = mountForm({
        modules: [
          moduleEntry(),
          moduleEntry({ moduleName: 'task' }),
          moduleEntry({ moduleName: 'cmdb' }),
        ],
      })

      expect(state(wrapper).closedModules).toEqual([])
      expect(summary(wrapper)).toBe('module_access_hint')
    })

    // Modules are picked on the rail now, so outside Task the heading carries no button.
    it('keeps the header to the title and one summary line', () => {
      const header = mountForm({ modules: [moduleEntry()] }).find('.module-access-header')

      expect(header.find('h5').text()).toBe('module_access')
      expect(header.findAll('small')).toHaveLength(1)
      expect(header.findAll('button')).toHaveLength(0)
    })
  })

  describe('module rail', () => {
    const activeItem = (wrapper) =>
      railItems(wrapper)
        .find((item) => item.classes('is-active'))
        ?.text()
    const ticked = (wrapper) =>
      railItems(wrapper)
        .filter((item) => item.find('[name="check"]').exists())
        .map((item) => item.text())

    it('lists every licensed module once, Task included, with its icon', () => {
      const wrapper = mountForm({
        modules: [moduleEntry({ moduleName: 'task' }), moduleEntry({ moduleName: 'task' })],
      })

      expect(railItems(wrapper).map((item) => item.text())).toEqual(['Request', 'Task', 'CMDB'])
      expect(
        railItems(wrapper).map((item) => item.find('.section-rail-icon').attributes('name'))
      ).toEqual(['ticket-alt', 'tasks', 'ci'])
    })

    it('ticks the configured modules only', () => {
      const wrapper = mountForm({
        modules: [moduleEntry({ moduleName: 'cmdb' }), moduleEntry({ moduleName: 'task' })],
      })

      expect(ticked(wrapper)).toEqual(['Task', 'CMDB'])
    })

    it('starts on the first configured module', () => {
      const wrapper = mountForm({ modules: [moduleEntry({ moduleName: 'cmdb' })] })

      expect(activeItem(wrapper)).toBe('CMDB')
      expect(shownEntries(wrapper)).toHaveLength(1)
    })

    it('starts on the first module when nothing is configured', () => {
      expect(activeItem(mountForm())).toBe('Request')
    })

    it('shows only the clicked module', async () => {
      const wrapper = mountForm({ modules: [moduleEntry(), moduleEntry({ moduleName: 'cmdb' })] })

      await railItem(wrapper, 'CMDB').trigger('click')

      expect(activeItem(wrapper)).toBe('CMDB')
      expect(shownEntries(wrapper).map((entry) => entry.props('modelValue').moduleName)).toEqual([
        'cmdb',
      ])
    })

    // The page resets its scroll on this event; the form's data must not move.
    it('asks the page to reset its scroll on a switch only, leaving the data alone', async () => {
      const wrapper = mountForm({ modules: [moduleEntry(), moduleEntry({ moduleName: 'cmdb' })] })
      const before = JSON.stringify(wrapper.vm.$.setupState.formData)

      await railItem(wrapper, 'Request').trigger('click')
      expect(wrapper.emitted('module-change')).toBeFalsy()

      await railItem(wrapper, 'CMDB').trigger('click')
      expect(wrapper.emitted('module-change')).toHaveLength(1)
      expect(JSON.stringify(wrapper.vm.$.setupState.formData)).toBe(before)
    })

    it('lays the rail out in its own column beside the heading and module', () => {
      const wrapper = mountForm()

      expect(wrapper.find('.module-access-layout').classes()).toContain('has-rail')
      expect(wrapper.find('.module-access-layout > .module-access-header').exists()).toBe(true)
      expect(wrapper.find('.module-access-list .module-access-header').exists()).toBe(false)
    })
  })

  // Not "All": that would open the module, while an untouched module stays closed.
  describe('a module with nothing configured', () => {
    it('names the module, with no entry shown and no status tag', async () => {
      const wrapper = mountForm({ modules: [moduleEntry()] })

      await railItem(wrapper, 'CMDB').trigger('click')

      expect(shownEntries(wrapper)).toHaveLength(0)
      expect(notConfigured(wrapper).find('h6').text()).toBe('CMDB')
      expect(notConfigured(wrapper).find('.stub-MTag').exists()).toBe(false)
    })

    it('shows the product no-data line, read-only too', async () => {
      const wrapper = mountForm({ id: 1, canEdit: false, modules: [moduleEntry()] })

      await railItem(wrapper, 'CMDB').trigger('click')

      expect(notConfigured(wrapper).find('small').text()).toBe('no_data_message')
      expect(wrapper.find('#configure-module-btn').exists()).toBe(false)
    })

    it('adds the module with View: All from its button, in place of the message', async () => {
      const wrapper = mountForm()

      await wrapper.find('#configure-module-btn').trigger('click')

      expect(state(wrapper).formData.modules).toEqual([
        expect.objectContaining({
          moduleName: 'request',
          viewAccessType: 'all',
          updateAccessType: null,
        }),
      ])
      expect(notConfigured(wrapper).exists()).toBe(false)
      expect(shownEntries(wrapper)).toHaveLength(1)
    })

    it('shows no message once the module has an entry', () => {
      expect(notConfigured(mountForm({ modules: [moduleEntry()] })).exists()).toBe(false)
    })
  })

  // Task alone repeats, one entry per set of parent modules.
  describe('Task', () => {
    const taskScope = () =>
      mountForm({
        modules: [
          moduleEntry({ moduleName: 'task', taskModules: ['request'] }),
          moduleEntry(),
          moduleEntry({ moduleName: 'task', taskModules: [] }),
        ],
      })

    it('shows every Task entry, with the add button in the heading', async () => {
      const wrapper = taskScope()

      await railItem(wrapper, 'Task').trigger('click')

      expect(shownEntries(wrapper)).toHaveLength(2)
      expect(wrapper.find('.module-access-header #add-task-entry-btn').text()).toContain(
        'task_module'
      )
    })

    it('adds another Task entry on top and stays on Task', async () => {
      const wrapper = taskScope()
      await railItem(wrapper, 'Task').trigger('click')

      await wrapper.find('#add-task-entry-btn').trigger('click')

      const tasks = state(wrapper).formData.modules.filter((m) => m.moduleName === 'task')
      expect(tasks).toHaveLength(3)
      expect(tasks[0]).toMatchObject({ guid: 'guid-4', taskModules: [], viewAccessType: 'all' })
      expect(shownEntries(wrapper)).toHaveLength(3)
      expect(shownEntries(wrapper)[0].props('modelValue').guid).toBe('guid-4')
    })

    it('starts like any module when it has no entry, with no second add button', async () => {
      const wrapper = mountForm()

      await railItem(wrapper, 'Task').trigger('click')

      expect(notConfigured(wrapper).exists()).toBe(true)
      expect(wrapper.find('#add-task-entry-btn').exists()).toBe(false)
    })

    it('offers the Task add button on Task only', () => {
      const wrapper = taskScope()

      expect(state(wrapper).activeModule).toBe('request')
      expect(wrapper.find('#add-task-entry-btn').exists()).toBe(false)
    })
  })

  describe('removing entries', () => {
    it('drops the entry', async () => {
      const wrapper = mountForm({ modules: [moduleEntry(), moduleEntry({ moduleName: 'cmdb' })] })

      entries(wrapper)[0].vm.$emit('remove')
      await wrapper.vm.$nextTick()

      expect(state(wrapper).formData.modules.map((m) => m.moduleName)).toEqual(['cmdb'])
    })

    // Left to the "first configured" fallback, the view would jump to CMDB here.
    it('stays on the module whose last entry went, now not configured', async () => {
      const wrapper = mountForm({ modules: [moduleEntry(), moduleEntry({ moduleName: 'cmdb' })] })

      entries(wrapper)[0].vm.$emit('remove')
      await wrapper.vm.$nextTick()

      expect(state(wrapper).activeModule).toBe('request')
      expect(notConfigured(wrapper).find('h6').text()).toBe('Request')
    })
  })

  describe('v-model bindings', () => {
    it("replaces an entry with the one it emits, leaving the others' place", async () => {
      const wrapper = mountForm({ modules: [moduleEntry(), moduleEntry({ moduleName: 'cmdb' })] })
      const [first, second] = state(wrapper).formData.modules

      entries(wrapper)[1].vm.$emit('update:modelValue', {
        ...second,
        viewAccessType: 'condition_based_access',
      })
      await wrapper.vm.$nextTick()

      const modules = state(wrapper).formData.modules
      expect(modules[0]).toEqual(first)
      expect(modules[1]).toMatchObject({
        moduleName: 'cmdb',
        viewAccessType: 'condition_based_access',
      })
    })
  })

  describe('taskModulesTakenBy', () => {
    it("hands each Task entry the other Task entries' parents, not its own", () => {
      const wrapper = mountForm({
        modules: [
          moduleEntry({ moduleName: 'task', taskModules: ['problem'] }),
          moduleEntry({ moduleName: 'task', taskModules: ['change', 'release'] }),
          moduleEntry({ moduleName: 'cmdb', taskModules: ['request'] }),
        ],
      })
      const [first, second] = state(wrapper).formData.modules

      expect(state(wrapper).taskModulesTakenBy(first)).toEqual(['change', 'release'])
      expect(state(wrapper).taskModulesTakenBy(second)).toEqual(['problem'])
      expect(entries(wrapper)[0].props('takenTaskModules')).toEqual(['change', 'release'])
    })
  })

  // The Assign Scope tab shows who holds the scope; this form no longer repeats it.
  it('shows no "Held by" line, whoever holds the scope', () => {
    const wrapper = mountForm({ id: 1, technicianCount: 2, groupCount: 1 })

    expect(wrapper.text()).not.toContain('held_by')
  })

  describe('submit', () => {
    it('collects every entry, hidden ones included, and emits save', async () => {
      const wrapper = mountForm({
        name: 'Ops',
        modules: [moduleEntry(), moduleEntry({ moduleName: 'cmdb' })],
      })

      wrapper.vm.submit()
      await flushPromises()

      const [payload] = wrapper.emitted('save')[0]
      expect(payload).toMatchObject({ name: 'Ops' })
      expect(payload.modules.map((m) => m.moduleName)).toEqual(['request', 'cmdb'])
      expect(errorNotification).not.toHaveBeenCalled()
      expect(wrapper.emitted('invalid')).toBeFalsy()
    })

    // The page submits this form from the Assign tab too, where a field's error doesn't show.
    it('tells the page when a field fails, saving nothing', async () => {
      fieldsValid = false
      const wrapper = mountForm({ modules: [moduleEntry()] })

      wrapper.vm.submit()
      await flushPromises()

      expect(wrapper.emitted('save')).toBeFalsy()
      expect(wrapper.emitted('invalid')).toHaveLength(1)
    })

    it('takes what collect() returns, not the raw entry', () => {
      const wrapper = mountForm({ modules: [moduleEntry()] })
      collectResults['guid-1'] = { moduleName: 'request', collected: true }

      wrapper.vm.submit()

      expect(wrapper.emitted('save')[0][0].modules).toEqual([
        { moduleName: 'request', collected: true },
      ])
    })

    // collect() answers null when a condition-based entry has no condition. Only the picked
    // module shows, so the form opens the one at fault.
    it('refuses to save on a missing condition and opens that module', () => {
      const wrapper = mountForm({ modules: [moduleEntry(), moduleEntry({ moduleName: 'cmdb' })] })
      collectResults['guid-2'] = null

      wrapper.vm.submit()

      expect(wrapper.emitted('save')).toBeFalsy()
      expect(wrapper.emitted('invalid')).toHaveLength(1)
      expect(state(wrapper).activeModule).toBe('cmdb')
      expect(errorNotification).toHaveBeenCalledWith(
        expect.objectContaining({ description: expect.stringContaining('condition_is_required') })
      )
    })

    // Bug 50216: an empty scope would leave its holders with access to nothing.
    it('refuses to save with no module configured', async () => {
      const wrapper = mountForm({ modules: [moduleEntry()] })
      entries(wrapper)[0].vm.$emit('remove')
      await wrapper.vm.$nextTick()

      wrapper.vm.submit()

      expect(wrapper.emitted('save')).toBeFalsy()
      expect(wrapper.emitted('invalid')).toHaveLength(1)
      expect(errorNotification).toHaveBeenCalledWith({
        message: 'error',
        description: 'please_add_at_least_one_value:{"value":"module"}',
      })
    })

    it('exposes submit for the page header button to call', () => {
      expect(typeof mountForm().vm.submit).toBe('function')
    })
  })
})
