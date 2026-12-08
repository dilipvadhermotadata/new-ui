import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import HeaderV2 from '../header-v2.vue'

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k }) }))
vi.mock('@/components/detail-card/detail-header-v2.vue', () => ({
  default: {
    name: 'DetailHeaderV2',
    props: ['resource', 'moduleName', 'routeAction', 'isPortal', 'pillText', 'titleText'],
    template: '<div><slot name="title-append" /></div>',
  },
}))

const article = { id: 10, name: 'KB-10', subject: 'Trojan', canEdit: true, status: 'published' }

const build = (props = {}) =>
  mount(HeaderV2, {
    props: { resource: article, moduleName: 'knowledge', ...props },
    global: {
      stubs: {
        MTooltip: { template: '<div><slot name="trigger" /></div>' },
        MButton: { template: '<button><slot /></button>' },
        MIcon: { name: 'MIcon', props: ['name', 'size'], template: '<i />' },
      },
    },
  })

const shell = (w) => w.findComponent({ name: 'DetailHeaderV2' }).props()

describe('knowledge detail header v2', () => {
  // Knowledge is the one module whose detail route is not `<list>.view`; without
  // this the copyable link and prev/next resolve to nothing.
  it('tells the shared header its route action is `read`', () => {
    expect(shell(build()).routeAction).toBe('read')
  })

  it('feeds the id pill and title from the article', () => {
    const p = shell(build())
    expect(p.pillText).toBe('KB-10')
    expect(p.titleText).toBe('Trojan')
  })

  describe('edit affordance', () => {
    // Mirrors the gate read.vue applied around the pencil.
    it('is offered on an editable published article', () => {
      expect(build().vm.canEdit).toBe(true)
    })

    it('is withheld from the portal', () => {
      expect(build({ isPortal: true }).vm.canEdit).toBe(false)
    })

    it('is withheld when the article is not editable, trashed, or expired', () => {
      expect(build({ resource: { ...article, canEdit: false } }).vm.canEdit).toBe(false)
      expect(build({ resource: { ...article, trashed: true } }).vm.canEdit).toBe(false)
      expect(build({ resource: { ...article, status: 'expired' } }).vm.canEdit).toBe(false)
    })
  })

  // The reference edits with a square-pen, not the old FA pencil.
  it('uses the lucide square-pen glyph on the edit button', () => {
    expect(build().findComponent({ name: 'MIcon' }).props('name')).toBe('lucide-square-pen')
  })
})
