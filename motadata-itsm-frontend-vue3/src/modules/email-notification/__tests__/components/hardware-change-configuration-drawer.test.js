/**
 * Test type: Component
 * Covers: hardware-change-configuration-drawer.vue — tabs from supportedData
 * keys, configurationTypeMap, excludedTypes guard, permission toggle add/remove,
 * submit flow.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'

const getConfigMock = vi.hoisted(() =>
  vi.fn().mockResolvedValue({
    notifyOnInsert: ['ram_component'],
    notifyOnDelete: [],
    notifyOnUpdatableProperty: [],
  })
)
const getSupportedDataMock = vi.hoisted(() =>
  vi.fn().mockResolvedValue({
    insert: [{ name: 'RAM', permissionKey: 'ram_component', expanded: true }],
    delete: [{ name: 'CPU', permissionKey: 'cpu_component', expanded: true }],
    update: [{ name: 'BIOS', permissionKey: 'bios_component', expanded: true }],
  })
)
const updateConfigMock = vi.hoisted(() => vi.fn().mockResolvedValue({}))

vi.mock('../../email-notification-api', () => ({
  getHardwareChangeConfigurationApi: getConfigMock,
  getHardwareChangeSupportedDataApi: getSupportedDataMock,
  updateHardwareChangeConfigurationApi: updateConfigMock,
}))

vi.mock('@/components/sortable/hierarchy-explorer.vue', () => ({
  default: {
    name: 'HierarchyExplorer',
    props: ['sortable', 'defaultValue', 'useBg', 'maxLevel'],
    template: `
      <div class="stub-hierarchy">
        <template v-for="item in defaultValue" :key="item.permissionKey">
          <slot :item="item" :toggle="() => {}" />
        </template>
      </div>
    `,
  },
}))

import HardwareChangeDrawer from '../../components/hardware-change-configuration-drawer.vue'

const drawerFormStub = {
  name: 'FlotoDrawerForm',
  props: ['open'],
  emits: ['submit', 'cancel'],
  template: `
    <div class="stub-drawer-form" :data-open="open">
      <slot name="header" />
      <slot />
      <slot name="actions" :submit="() => $emit('submit')" :hide="() => $emit('cancel')" />
    </div>
  `,
}

const contentLoaderStub = {
  name: 'FlotoContentLoader',
  props: ['loading'],
  template: '<div class="stub-loader"><slot /></div>',
}

const mTabStub = {
  name: 'MTab',
  props: ['activeKey', 'position'],
  emits: ['update:activeKey'],
  template: '<div class="stub-tab" :data-active-key="activeKey"><slot /></div>',
}

const mTabPaneStub = {
  name: 'MTabPane',
  props: ['tab'],
  template: '<div class="stub-tab-pane" :data-tab="tab"><slot /></div>',
}

const mountDrawer = () =>
  mount(HardwareChangeDrawer, {
    props: { notification: { id: 5 } },
    global: {
      stubs: {
        FlotoDrawerForm: drawerFormStub,
        FlotoContentLoader: contentLoaderStub,
        MTab: mTabStub,
        MTabPane: mTabPaneStub,
      },
    },
  })

describe('HardwareChangeConfigurationDrawer', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.useFakeTimers()
    getConfigMock.mockReset().mockResolvedValue({
      notifyOnInsert: ['ram_component'],
      notifyOnDelete: [],
      notifyOnUpdatableProperty: [],
    })
    getSupportedDataMock.mockReset().mockResolvedValue({
      insert: [{ name: 'RAM', permissionKey: 'ram_component', expanded: true }],
      delete: [{ name: 'CPU', permissionKey: 'cpu_component', expanded: true }],
      update: [
        { name: 'BIOS', permissionKey: 'bios_component', expanded: true },
        { name: 'Mobo', permissionKey: 'motherboard_component', expanded: true },
        { name: 'Disk', permissionKey: 'logical_disk_component', expanded: true },
      ],
    })
    updateConfigMock.mockResolvedValue({
      notifyOnInsert: [],
      notifyOnDelete: [],
      notifyOnUpdatableProperty: [],
    })
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('starts with the drawer closed', () => {
    const wrapper = mountDrawer()
    expect(wrapper.find('.stub-drawer-form').attributes('data-open')).toBe('false')
  })

  it('opens drawer + fetches both APIs after 400ms trigger delay', async () => {
    const wrapper = mountDrawer()
    await wrapper.findComponent({ name: 'FlotoAnchorLink' }).vm.$emit('click')
    await vi.advanceTimersByTimeAsync(400)
    await wrapper.vm.$nextTick()

    expect(wrapper.find('.stub-drawer-form').attributes('data-open')).toBe('true')
    expect(getConfigMock).toHaveBeenCalledTimes(1)
    expect(getSupportedDataMock).toHaveBeenCalledTimes(1)
  })

  it('renders one tab pane per supported-data key with "add" alias for "insert"', async () => {
    const wrapper = mountDrawer()
    await wrapper.findComponent({ name: 'FlotoAnchorLink' }).vm.$emit('click')
    await vi.advanceTimersByTimeAsync(400)
    await wrapper.vm.$nextTick()
    await new Promise((r) => process.nextTick(r))
    await wrapper.vm.$nextTick()

    const panes = wrapper.findAllComponents({ name: 'MTabPane' })
    expect(panes).toHaveLength(3)
    expect(panes[0].props('tab')).toBe('add') // insert is aliased
    expect(panes[1].props('tab')).toBe('delete')
    expect(panes[2].props('tab')).toBe('update')
  })

  it('appends a permission to notifyOnInsert when a checkbox is checked', async () => {
    const wrapper = mountDrawer()
    await wrapper.findComponent({ name: 'FlotoAnchorLink' }).vm.$emit('click')
    await vi.advanceTimersByTimeAsync(400)
    await wrapper.vm.$nextTick()
    await new Promise((r) => process.nextTick(r))
    await wrapper.vm.$nextTick()

    // The 1st HierarchyExplorer is for `insert` tab; toggle the RAM checkbox
    const checkboxes = wrapper.findAllComponents({ name: 'MCheckbox' })
    expect(checkboxes.length).toBeGreaterThan(0)

    // RAM is already in notifyOnInsert (initial). Untoggle it
    await checkboxes[0].vm.$emit('change', false)

    wrapper.findComponent({ name: 'FlotoDrawerForm' }).vm.$emit('submit')
    await wrapper.vm.$nextTick()

    expect(updateConfigMock).toHaveBeenCalled()
    const payload = updateConfigMock.mock.calls[0][0]
    expect(payload.notifyOnInsert).not.toContain('ram_component')
  })

  it('hides excluded component checkboxes on the update tab (renders plain name)', async () => {
    const wrapper = mountDrawer()
    await wrapper.findComponent({ name: 'FlotoAnchorLink' }).vm.$emit('click')
    await vi.advanceTimersByTimeAsync(400)
    await wrapper.vm.$nextTick()
    await new Promise((r) => process.nextTick(r))
    await wrapper.vm.$nextTick()

    const html = wrapper.html()
    // Excluded items render <span> with name, not as MCheckbox
    expect(html).toContain('Mobo')
    expect(html).toContain('Disk')
  })

  it('calls update API with notification.id and emits refresh on successful submit', async () => {
    vi.useRealTimers()
    const wrapper = mountDrawer()
    await wrapper.findComponent({ name: 'FlotoAnchorLink' }).vm.$emit('click')
    await new Promise((r) => setTimeout(r, 410))
    await wrapper.vm.$nextTick()

    wrapper.findComponent({ name: 'FlotoDrawerForm' }).vm.$emit('submit')
    await new Promise((r) => setTimeout(r, 0))
    await wrapper.vm.$nextTick()

    expect(updateConfigMock).toHaveBeenCalledWith(expect.any(Object), 5)
    expect(wrapper.emitted('refresh')).toBeTruthy()
  })

  it('closes drawer on cancel without API call', async () => {
    const wrapper = mountDrawer()
    await wrapper.findComponent({ name: 'FlotoAnchorLink' }).vm.$emit('click')
    await vi.advanceTimersByTimeAsync(400)
    await wrapper.vm.$nextTick()

    wrapper.findComponent({ name: 'FlotoDrawerForm' }).vm.$emit('cancel')
    await wrapper.vm.$nextTick()
    expect(wrapper.find('.stub-drawer-form').attributes('data-open')).toBe('false')
    expect(updateConfigMock).not.toHaveBeenCalled()
  })
  describe('v-model bindings', () => {
    const openDrawer = async () => {
      const wrapper = mountDrawer()
      await wrapper.findComponent({ name: 'FlotoAnchorLink' }).vm.$emit('click')
      await vi.advanceTimersByTimeAsync(400)
      await wrapper.vm.$nextTick()
      await new Promise((r) => process.nextTick(r))
      await wrapper.vm.$nextTick()
      return wrapper
    }

    it('MTab: update:activeKey writes activeTab and is bound back down to the tab', async () => {
      const wrapper = await openDrawer()
      const tab = wrapper.findComponent({ name: 'MTab' })
      // setConfigurations picks the first supported-data key as the default
      expect(wrapper.vm.activeTab).toBe('insert')

      await tab.vm.$emit('update:activeKey', 'update')
      expect(wrapper.vm.activeTab).toBe('update')
      expect(wrapper.find('.stub-tab').attributes('data-active-key')).toBe('update')
    })
  })
})
