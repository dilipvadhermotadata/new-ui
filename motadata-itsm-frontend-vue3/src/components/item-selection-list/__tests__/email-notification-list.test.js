import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

const getServiceCatalogEmailNotificationApi = vi.hoisted(() => vi.fn())

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))
vi.mock('@modules/email-notification/email-notification-api', () => ({
  getServiceCatalogEmailNotificationApi,
}))

import EmailNotificationList from '../email-notification-list.vue'

// The global FlotoCrudContainer stub renders the default slot only, so the per-column
// cells of an as-table list never appear. This one runs the fetch and renders a row per
// item through the named column slots, the way the real container does.
const CrudContainer = {
  name: 'FlotoCrudContainer',
  props: ['scrollable', 'asTable', 'fetchFn', 'columns', 'selectable', 'usePadding'],
  emits: ['selection-change'],
  data: () => ({ items: [] }),
  async mounted() {
    const result = await this.fetchFn(25, 0)
    this.items = result?.items || []
  },
  methods: {
    update(item) {
      this.$emit('selection-change', item)
    },
  },
  template: `
    <table><tbody>
      <tr v-for="item in items" :key="item.id">
        <slot name="name" :item="item" />
        <slot name="enabled" :item="item" :update="update" />
      </tr>
    </tbody></table>`,
}

// The global MSwitch stub declares no props, so its checked/disabled state is invisible.
const Switch = {
  name: 'MSwitch',
  props: {
    checked: { type: Boolean, default: false },
    disabled: { type: Boolean, default: false },
    size: { type: String, default: undefined },
  },
  emits: ['change'],
  template: '<button class="switch" @click="$emit(\'change\', !checked)" />',
}

const items = [
  { id: 1, name: 'Request acknowledged', enabled: true },
  { id: 2, name: 'Request closed', enabled: false },
]

const mountList = (props = {}) =>
  mount(EmailNotificationList, {
    props: { parentResourceId: 7, ...props },
    global: { stubs: { FlotoCrudContainer: CrudContainer, MSwitch: Switch } },
  })

describe('email-notification-list.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    getServiceCatalogEmailNotificationApi.mockResolvedValue({ items, totalCount: 2 })
  })

  describe('fetching the notifications', () => {
    it('asks for the notifications of the catalog item it was given', async () => {
      mountList()
      await flushPromises()
      expect(getServiceCatalogEmailNotificationApi).toHaveBeenCalledWith('request', 7, 25, 0)
    })

    it('passes the paging window straight through', async () => {
      const wrapper = mountList()
      await flushPromises()
      await wrapper.findComponent(CrudContainer).props('fetchFn')(50, 100)
      expect(getServiceCatalogEmailNotificationApi).toHaveBeenLastCalledWith('request', 7, 50, 100)
    })

    it('asks for the request module, since these are service catalog notifications', async () => {
      mountList()
      await flushPromises()
      expect(getServiceCatalogEmailNotificationApi.mock.calls[0][0]).toBe('request')
    })

    it('passes no resource id through when it was given none', async () => {
      mountList({ parentResourceId: undefined })
      await flushPromises()
      expect(getServiceCatalogEmailNotificationApi).toHaveBeenCalledWith(
        'request',
        undefined,
        25,
        0
      )
    })
  })

  describe('the table', () => {
    it('lists a name and an enabled column', async () => {
      const wrapper = mountList()
      await flushPromises()
      expect(wrapper.findComponent(CrudContainer).props('columns')).toEqual([
        { name: 'name', key: 'name' },
        { name: 'enabled', key: 'enabled', width: '80px' },
      ])
    })

    it('renders a row per notification, with its name', async () => {
      const wrapper = mountList()
      await flushPromises()
      const rows = wrapper.findAll('tr')
      expect(rows).toHaveLength(2)
      expect(rows[0].text()).toContain('Request acknowledged')
      expect(rows[1].text()).toContain('Request closed')
    })

    it('renders the name as a resource link', async () => {
      const wrapper = mountList()
      await flushPromises()
      expect(wrapper.find('td.resource-link').text()).toBe('Request acknowledged')
    })

    it('shows each row switch in the state the server reported', async () => {
      const wrapper = mountList()
      await flushPromises()
      const switches = wrapper.findAllComponents({ name: 'MSwitch' })
      expect(switches.map((s) => s.props('checked'))).toEqual([true, false])
    })

    // The list is read-only here; the switch reflects state but cannot be operated.
    it('leaves every switch disabled', async () => {
      const wrapper = mountList()
      await flushPromises()
      expect(wrapper.findAllComponents({ name: 'MSwitch' }).every((s) => s.props('disabled'))).toBe(
        true
      )
    })

    // The switch reads item.enabled but the change handler writes a `disabled` field and
    // never touches `enabled`, so a toggle would not move the control it came from. The
    // switch is disabled, so this is unreachable from the UI. Pinned as-is.
    it('writes a disabled field rather than the enabled one it reads', async () => {
      const wrapper = mountList()
      await flushPromises()
      await wrapper.findAllComponents(Switch)[0].trigger('click')
      expect(wrapper.emitted('selection-change')[0][0]).toEqual({
        id: 1,
        name: 'Request acknowledged',
        enabled: true,
        disabled: true,
      })
    })

    it('renders nothing when the catalog item has no notifications', async () => {
      getServiceCatalogEmailNotificationApi.mockResolvedValue({ items: [], totalCount: 0 })
      const wrapper = mountList()
      await flushPromises()
      expect(wrapper.findAll('tr')).toHaveLength(0)
    })
  })

  describe('how it is wired into the container', () => {
    it('lets rows be selected', async () => {
      const wrapper = mountList()
      await flushPromises()
      expect(wrapper.findComponent(CrudContainer).props('selectable')).toBe(true)
    })

    it('reports the selection back to its parent', async () => {
      const wrapper = mountList()
      await flushPromises()
      await wrapper.findComponent(CrudContainer).vm.$emit('selection-change', [items[0]])
      expect(wrapper.emitted('selection-change')[0]).toEqual([[items[0]]])
    })

    it('renders flush, without the container padding', async () => {
      const wrapper = mountList()
      await flushPromises()
      expect(wrapper.findComponent(CrudContainer).props('usePadding')).toBe(false)
    })

    it('does not scroll on its own by default', async () => {
      const wrapper = mountList()
      await flushPromises()
      expect(wrapper.findComponent(CrudContainer).props('scrollable')).toBe(false)
    })

    it('scrolls when the caller asks it to', async () => {
      const wrapper = mountList({ scrollable: true })
      await flushPromises()
      expect(wrapper.findComponent(CrudContainer).props('scrollable')).toBe(true)
    })
  })
})
