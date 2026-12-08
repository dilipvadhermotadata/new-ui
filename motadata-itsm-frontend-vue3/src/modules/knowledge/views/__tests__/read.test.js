import { describe, it, expect, vi } from 'vitest'
import { defineComponent, h } from 'vue'
import { mount } from '@vue/test-utils'

vi.mock('../../components/detail.vue', () => ({
  default: defineComponent({
    name: 'KnowledgeDetail',
    props: ['id', 'isApproval', 'approval', 'backLink', 'resourceId', 'disabled', 'isPage'],
    emits: ['resource'],
    setup:
      (_, { slots }) =>
      () =>
        h('div', { class: 'detail' }, [
          h('div', { class: 'actions' }, slots.actions?.()),
          h('div', { class: 'title-extra' }, slots['title-extra']?.()),
          h('div', { class: 'comments' }, slots.comments?.()),
        ]),
  }),
}))

import Read from '../read.vue'

const detail = (wrapper) => wrapper.findComponent({ name: 'KnowledgeDetail' })

describe('knowledge Read view', () => {
  it('hands every prop to the detail, with page defaults', () => {
    expect(detail(mount(Read)).props()).toMatchObject({
      isApproval: false,
      disabled: false,
      isPage: true,
    })

    const approval = { id: 3 }
    const backLink = { name: 'my-approval' }
    const wrapper = mount(Read, {
      props: {
        id: 9,
        isApproval: true,
        approval,
        backLink,
        resourceId: 'kb-9',
        disabled: true,
        isPage: false,
      },
    })

    expect(detail(wrapper).props()).toEqual({
      id: 9,
      isApproval: true,
      approval,
      backLink,
      resourceId: 'kb-9',
      disabled: true,
      isPage: false,
    })
  })

  it('re-emits the loaded resource', async () => {
    const wrapper = mount(Read, { props: { id: 9 } })

    await detail(wrapper).vm.$emit('resource', { id: 9, subject: 'VPN setup' })

    expect(wrapper.emitted('resource')).toEqual([[{ id: 9, subject: 'VPN setup' }]])
  })

  it('passes the embedder slots through', () => {
    const wrapper = mount(Read, {
      slots: {
        actions: '<button class="approve">Approve</button>',
        'title-extra': '<span class="badge">Draft</span>',
        comments: '<p class="note">Looks good</p>',
      },
    })

    expect(wrapper.find('.actions .approve').exists()).toBe(true)
    expect(wrapper.find('.title-extra .badge').text()).toBe('Draft')
    expect(wrapper.find('.comments .note').text()).toBe('Looks good')
  })
})
