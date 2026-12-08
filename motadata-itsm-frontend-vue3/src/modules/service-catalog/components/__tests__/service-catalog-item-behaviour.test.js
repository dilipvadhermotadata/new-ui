import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { defineComponent, h } from 'vue'
import { slotStub } from '@tests/helpers/slot-stub'

const ctl = vi.hoisted(() => ({ loggedIn: null, portal: null }))
const mocks = vi.hoisted(() => ({ getModuleRoute: vi.fn(), stick: vi.fn(), unstick: vi.fn() }))

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k }) }))
vi.mock('@/state/auth/helpers', async () => {
  const { ref } = await import('vue')
  ctl.loggedIn = ref(true)
  ctl.portal = ref(false)
  return { useAuthComputed: () => ({ loggedIn: ctl.loggedIn, isPortalLogin: ctl.portal }) }
})
vi.mock('@/state/category', () => ({
  useCategoryComputed: () => ({
    getCategoriesByModule: { value: () => [{ id: 1, name: 'Hardware' }] },
  }),
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({ getModuleRoute: (...a) => mocks.getModuleRoute(...a) }),
}))
vi.mock('@/composables/useCurrencyFormatter', () => ({
  useCurrencyFormatter: () => ({ formatCurrency: (a, c, t) => `${t}:${c}:${a}` }),
}))
vi.mock('@/components/hoverable-action.vue', async () => {
  const { defineComponent: d, h: hh } = await import('vue')
  return {
    __esModule: true,
    default: d({
      name: 'HoverAction',
      setup:
        (_, { slots }) =>
        () =>
          hh('div', slots.default?.({ stickAction: mocks.stick, unstickAction: mocks.unstick })),
    }),
  }
})
vi.mock('@/components/data-picker/currency-picker.vue', async () => {
  const { defineComponent: d, h: hh } = await import('vue')
  return { __esModule: true, default: d({ name: 'CurrencyPicker', setup: () => () => hh('div') }) }
})

import ServiceCatalogItem from '../service-catalog-item.vue'

const svc = { id: 7, name: 'VPN', image: '/vpn.png', categoryId: 1, amount: 50, currencyId: 3 }

describe('ServiceCatalogItem behaviour', () => {
  const wrappers = []
  const mountIt = (props = {}) => {
    const w = mount(ServiceCatalogItem, {
      props: { service: svc, ...props },
      global: {
        stubs: {
          MTooltip: slotStub('MTooltip'),
          FlotoLink: defineComponent({
            name: 'FlotoLink',
            props: ['to'],
            setup:
              (_, { slots }) =>
              () =>
                h('a', { class: 'flink' }, slots.default?.()),
          }),
        },
      },
    })
    wrappers.push(w)
    return w
  }

  beforeEach(() => {
    Object.values(mocks).forEach((f) => f.mockReset())
    mocks.getModuleRoute.mockImplementation((m, r, o) => ({ name: `${m}.${r}`, ...o }))
    ctl.loggedIn.value = true
    ctl.portal.value = false
  })
  afterEach(() => wrappers.splice(0).forEach((w) => w.unmount()))

  describe('content', () => {
    it('shows name, image, category and formatted price', () => {
      const w = mountIt()
      expect(w.find('h6').text()).toBe('VPN')
      expect(w.find('img').attributes('src')).toBe('/vpn.png')
      expect(w.text()).toContain('Hardware')
      expect(w.text()).toContain('code:3:50')
    })

    it('shows --- for an unknown category and hides a zero price', () => {
      const w = mountIt({ service: { ...svc, categoryId: 99, amount: 0 } })
      expect(w.text()).toContain('---')
      expect(w.text()).not.toContain('code:')
    })
  })

  describe('manage mode (not disabled)', () => {
    it('links the card to the edit page carrying search and filter', () => {
      const w = mountIt({ searchTerm: 'vp', filterType: 'draft' })
      expect(mocks.getModuleRoute).toHaveBeenCalledWith('service-catalog', 'edit', {
        params: { id: 7, searchTerm: 'vp', filterType: 'draft' },
      })
      expect(w.find('.flink').exists()).toBe(true)
    })

    it('omits empty search params and uses the portal route for portal logins', () => {
      ctl.portal.value = true
      mountIt()
      expect(mocks.getModuleRoute).toHaveBeenCalledWith('support-portal', 'edit', {
        params: { id: 7 },
      })
    })

    it('offers duplicate and delete, and emits for each', async () => {
      const w = mountIt()
      await w.find('.stub-MButton').trigger('click')
      await w.findComponent({ name: 'FlotoDeleteBtn' }).vm.$emit('confirm')
      expect(w.emitted('clone')).toHaveLength(1)
      expect(w.emitted('remove')).toHaveLength(1)
      expect(w.find('.favourite-items').exists()).toBe(false)
    })

    it('does not clone again while a clone is running', async () => {
      const w = mountIt({ isCloning: true })
      const btn = w.find('.stub-MButton')
      expect(btn.classes()).toContain('cursor-not-allowed')
      await btn.trigger('click')
      expect(w.emitted('clone')).toBeUndefined()
    })

    it('keeps the action row visible while the delete confirm is open', async () => {
      const w = mountIt()
      const del = w.findComponent({ name: 'FlotoDeleteBtn' })
      await del.vm.$emit('trigger')
      expect(w.classes()).toContain('active')
      expect(mocks.stick).toHaveBeenCalled()
      await del.vm.$emit('cancel')
      expect(w.classes()).not.toContain('active')
      expect(mocks.unstick).toHaveBeenCalled()
    })

    it('clicking the card emits service-click with the service', async () => {
      const w = mountIt()
      await w.find('[role="listitem"] > div:last-child').trigger('click')
      expect(w.emitted('service-click')).toEqual([[svc]])
    })
  })

  describe('requester mode (disabled)', () => {
    it('hides manage actions and links the card to the request form', () => {
      const w = mountIt({ disabled: true, searchTerm: 's', filterType: 'published' })
      expect(w.findComponent({ name: 'FlotoDeleteBtn' }).exists()).toBe(false)
      expect(mocks.getModuleRoute).toHaveBeenCalledWith('service-catalog', 'request-service', {
        params: { id: 7, searchTerm: 's', filterType: 'published' },
      })
    })

    it('portal logins request through the portal route', () => {
      ctl.portal.value = true
      mountIt({ disabled: true })
      expect(mocks.getModuleRoute).toHaveBeenCalledWith('support-portal', 'request-service', {
        params: { id: 7 },
      })
    })

    it('logged-in users can favourite; the star reflects the state', async () => {
      const w = mountIt({ disabled: true, isFavourite: true })
      expect(w.find('[name="star"]').attributes('type')).toBe('fas')
      await w.find('.favourite-items a').trigger('click')
      expect(w.emitted('favourite')).toHaveLength(1)
      expect(mountIt({ disabled: true }).find('[name="star"]').attributes('type')).toBe('fal')
    })

    it('anonymous visitors cannot favourite', () => {
      ctl.loggedIn.value = false
      expect(mountIt({ disabled: true }).find('.favourite-items a').exists()).toBe(false)
    })

    it('avoid-redirection renders plain containers instead of links', async () => {
      const w = mountIt({ disabled: true, avoidRedirection: true })
      expect(w.find('.flink').exists()).toBe(false)
      await w.find('[aria-label="VPN"]').trigger('click')
      expect(w.emitted('service-click')).toHaveLength(1)
    })

    it('avoid-redirection also applies in manage mode', () => {
      expect(mountIt({ avoidRedirection: true }).find('.flink').exists()).toBe(false)
    })
  })
})
