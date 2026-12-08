import { describe, it, expect, vi, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k, params) => (params ? `${k}_${JSON.stringify(params)}` : k) }),
}))

vi.mock('@utils/auth', () => ({
  token: () => 'test-token',
  isPortalLogin: vi.fn(() => false),
}))

vi.mock('moment', () => ({
  default: () => ({ valueOf: () => Date.now() }),
}))

import CitationList from '../CitationList.vue'
import { isPortalLogin } from '@utils/auth'

describe('CitationList', () => {
  const sampleRefs = [
    {
      references: [
        {
          name: 'KB Article 1',
          meta_data: {
            entity_type: 'knowledge',
            entity_id: '100',
            source_type: 'kb',
          },
        },
      ],
    },
  ]

  function mountCmp(references = sampleRefs) {
    return mount(CitationList, {
      props: { references },
    })
  }

  it('renders without errors', () => {
    const wrapper = mountCmp()
    expect(wrapper.exists()).toBe(true)
  })

  it('shows sources count', () => {
    const wrapper = mountCmp()
    expect(wrapper.text()).toContain('sources_count')
  })

  it('does not render when references are empty', () => {
    const wrapper = mountCmp([])
    expect(wrapper.find('.mt-2').exists()).toBe(false)
  })

  it('toggles expanded state on click', async () => {
    const wrapper = mountCmp()
    const toggle = wrapper.find('.cursor-pointer')
    await toggle.trigger('click')
    expect(wrapper.find('.opacity-100').exists()).toBe(true)
    await toggle.trigger('click')
    expect(wrapper.find('.opacity-0').exists()).toBe(true)
  })

  it('shows the id as a pill and the subject as separate text for KB articles', () => {
    const refs = [
      {
        references: [
          {
            name: 'Reset Password',
            meta_data: {
              entity_type: 'knowledge',
              entity_id: '100',
              source_type: 'kb',
              subject: 'How to reset your account password',
            },
          },
        ],
      },
    ]
    const wrapper = mountCmp(refs)
    // Id pill rendered with the product's resource-name-pill style
    expect(wrapper.find('.resource-name-pill').text()).toBe('Reset Password')
    // Subject shown separately (no "name - subject" join)
    expect(wrapper.text()).toContain('How to reset your account password')
    expect(wrapper.text()).not.toContain('Reset Password - How to reset')
  })

  it('shows only the name when no subject is encoded', () => {
    const wrapper = mountCmp()
    expect(wrapper.text()).toContain('KB Article 1')
    expect(wrapper.text()).not.toContain('KB Article 1 -')
  })

  describe('KB article link path', () => {
    afterEach(() => {
      vi.mocked(isPortalLogin).mockReturnValue(false)
    })

    function kbCitation(wrapper) {
      return wrapper.vm.$.setupState.allCitations.find((c) => c.type === 'kb')
    }

    it('uses the internal read path when not on the portal', () => {
      vi.mocked(isPortalLogin).mockReturnValue(false)
      const cite = kbCitation(mountCmp())
      expect(cite.action.url).toBe('/knowledge/100/read')
    })

    it('uses the support-portal knowledge path when on the portal', () => {
      vi.mocked(isPortalLogin).mockReturnValue(true)
      const cite = kbCitation(mountCmp())
      expect(cite.action.url).toBe('/support-portal/knowledge/100')
    })

    it('opens the KB url in a new tab on click', async () => {
      vi.mocked(isPortalLogin).mockReturnValue(true)
      const openSpy = vi.spyOn(window, 'open').mockImplementation(() => null)
      const wrapper = mountCmp()
      wrapper.vm.$.setupState.handleClick(kbCitation(wrapper))
      expect(openSpy).toHaveBeenCalledWith('/support-portal/knowledge/100', '_blank')
      openSpy.mockRestore()
    })
  })
})
