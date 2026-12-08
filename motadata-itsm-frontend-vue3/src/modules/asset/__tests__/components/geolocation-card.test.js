/**
 * Test type: Component
 * Covers: modules/asset/components/overview/geolocation-card.vue — the
 * Geolocation tab's body: the map, or an empty state, under a header with
 * history and edit.
 */
import { describe, it, expect, vi } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('../../components/locate-on-map.vue', () => ({
  default: { name: 'LocateOnMap', props: ['resource', 'disabled'], template: '<div />' },
}))

import GeolocationCard from '../../components/overview/geolocation-card.vue'

// Shallow stubs render only the default slot; the header actions live in a
// named one, so the card stub has to draw it.
const DetailCardStub = {
  name: 'DetailCard',
  props: ['variant', 'icon', 'title'],
  template: '<div><slot name="header-actions" /><slot /></div>',
}

const MTooltipStub = { name: 'MTooltip', template: '<div><slot name="trigger" /><slot /></div>' }

const mountCard = (resource = {}, props = {}) =>
  shallowMount(GeolocationCard, {
    props: { resourceId: 1, moduleName: 'asset_hardware', resource, ...props },
    global: { stubs: { DetailCard: DetailCardStub, MTooltip: MTooltipStub } },
  })

const state = (wrapper) => wrapper.vm.$.setupState
const map = (wrapper) => wrapper.findComponent({ name: 'LocateOnMap' })
const empty = (wrapper) => wrapper.findComponent({ name: 'DetailEmptyState' })

describe('AssetGeolocationCard', () => {
  it('shows the map directly once the agent has reported a place', () => {
    const wrapper = mountCard({ defaultLocationName: 'Ahmedabad' })
    expect(state(wrapper).hasLocation).toBe(true)
    expect(map(wrapper).exists()).toBe(true)
    expect(empty(wrapper).exists()).toBe(false)
  })

  it('shows the empty state, not the map, without a reported place', () => {
    const wrapper = mountCard()
    expect(map(wrapper).exists()).toBe(false)
    expect(empty(wrapper).props()).toMatchObject({ icon: 'map-pin', title: 'no_type_yet' })
  })

  // A place name with no coordinates behind it: the map stays mounted but
  // hidden, and the same empty state takes its place.
  it('swaps in the empty state when the map finds no coordinates', async () => {
    const wrapper = mountCard({ defaultLocationName: 'Ahmedabad' })
    expect(empty(wrapper).exists()).toBe(false)
    map(wrapper).vm.$emit('loaded', 0)
    await wrapper.vm.$nextTick()
    expect(empty(wrapper).exists()).toBe(true)
    expect(map(wrapper).exists()).toBe(true)
    expect(map(wrapper).isVisible()).toBe(false)
  })

  it('resets the empty verdict when the shell swaps to another asset', async () => {
    const wrapper = mountCard({ id: 1, defaultLocationName: 'Ahmedabad' })
    map(wrapper).vm.$emit('loaded', 0)
    await wrapper.vm.$nextTick()
    await wrapper.setProps({ resource: { id: 2, defaultLocationName: 'Surat' } })
    expect(empty(wrapper).exists()).toBe(false)
  })

  // A Location record is a site assignment, not a position.
  it('does not treat an assigned Location id as a known position', () => {
    expect(state(mountCard({ locationId: 4 })).hasLocation).toBe(false)
    expect(state(mountCard({ locationId: 4, defaultLocationName: 'Anantapur' })).hasLocation).toBe(
      true
    )
  })

  const headerIcons = (wrapper) =>
    wrapper
      .findAllComponents({ name: 'MTooltip' })
      .flatMap((tip) => tip.findAllComponents({ name: 'MIcon' }))
      .map((i) => i.props('name') ?? i.attributes('name'))

  it('keeps history and edit in the card header once the map shows', () => {
    const wrapper = mountCard({ defaultLocationName: 'Ahmedabad' })
    const card = wrapper.findComponent({ name: 'DetailCard' })
    expect(card.props()).toMatchObject({ variant: 'section', title: 'current_location' })
    expect(headerIcons(wrapper)).toEqual(['lucide-history', 'lucide-square-pen'])
  })

  // The empty state's own Edit button is the single entry point then.
  it('drops the header edit icon while the empty state shows', async () => {
    expect(headerIcons(mountCard())).toEqual(['lucide-history'])
    const wrapper = mountCard({ defaultLocationName: 'Ahmedabad' })
    map(wrapper).vm.$emit('loaded', 0)
    await wrapper.vm.$nextTick()
    expect(headerIcons(wrapper)).toEqual(['lucide-history'])
  })

  it('opens the history drawer and the edit drawer from the header', () => {
    const wrapper = mountCard()
    expect(wrapper.findComponent({ name: 'GeolocationHistory' }).exists()).toBe(false)
    state(wrapper).historyOpen = true
    state(wrapper).editOpen = true
    return wrapper.vm.$nextTick().then(() => {
      expect(wrapper.findComponent({ name: 'GeolocationHistory' }).exists()).toBe(true)
      expect(wrapper.findComponent({ name: 'GeolocationEditDrawer' }).props('open')).toBe(true)
    })
  })

  it('forwards the edit drawer refresh so detail.vue rebuilds the tabs', () => {
    const wrapper = mountCard()
    wrapper.findComponent({ name: 'GeolocationEditDrawer' }).vm.$emit('refresh', ['geolocation'])
    expect(wrapper.emitted('refresh')).toEqual([[['geolocation']]])
  })
})
