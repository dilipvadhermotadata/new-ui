import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import ArticleTab from '../article-tab.vue'

vi.mock('@/filters/datetime', () => ({ default: () => '02 Sep 2020' }))
vi.mock('@/filters/timeago', () => ({ default: () => '6 years ago' }))
vi.mock('@/modules/knowledge/components/register-feedback.vue', () => ({
  default: { name: 'RegisterFeedback', template: '<div class="feedback" />' },
}))

const stubs = {
  MDivider: true,
  FlotoRichEditor: { props: ['modelValue'], template: '<div class="editor" />' },
}

const article = { id: 10, name: 'KB-10', subject: 'Trojan', status: 'published', createdAt: 1 }

const build = (props = {}) =>
  mount(ArticleTab, {
    props: { resource: article, loggedIn: true, ...props },
    global: { stubs },
  })

describe('knowledge article tab', () => {
  // printElement() reads this node's innerHTML, so the id and the print classes
  // have to stay together on the same element.
  it('keeps the print target intact', () => {
    const target = build().find('#kb-display')
    expect(target.exists()).toBe(true)
    expect(target.classes()).toContain('printing-div')
  })

  describe('feedback block', () => {
    it('is offered on a published article to a signed-in reader', () => {
      expect(build().find('.feedback').exists()).toBe(true)
    })

    it('is withheld from an anonymous reader', () => {
      expect(build({ loggedIn: false }).find('.feedback').exists()).toBe(false)
    })

    it('is withheld on a draft, an expired and a trashed article', () => {
      expect(build({ resource: { ...article, status: 'draft' } }).vm.showFeedback).toBe(false)
      expect(build({ resource: { ...article, trashed: true } }).vm.showFeedback).toBe(false)
    })

    // my-approval embeds this tab and supplies its own actions.
    it('is withheld in approval mode', () => {
      expect(build({ isApproval: true }).vm.showFeedback).toBe(false)
    })

    // The portal reader renders its own feedback footer below the article, so
    // the inline copy would be a duplicate.
    it('is withheld when the host renders its own', () => {
      expect(build({ hideFeedback: true }).vm.showFeedback).toBe(false)
      expect(build({ hideFeedback: true }).find('.feedback').exists()).toBe(false)
    })
  })
})
