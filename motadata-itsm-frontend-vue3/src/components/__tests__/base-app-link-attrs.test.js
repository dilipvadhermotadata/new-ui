import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

// base-app-link.test.js covers rendering; the attribute sanitising and the
// disabled guards are the functions it never invokes.

const push = vi.hoisted(() => vi.fn())
vi.mock('vue-router', () => ({ useRouter: () => ({ push }) }))

import AppLink from '../_base-app-link.vue'

const st = (w) => w.vm.$.setupState
const factory = (attrs = {}, props = {}) => shallowMount(AppLink, { props, attrs })

beforeEach(() => vi.clearAllMocks())

describe('FlotoLink — disabled state', () => {
  it.each([
    [true, 'a boolean true'],
    ['true', 'the string "true"'],
  ])('treats %s as disabled (%s)', (disabled) => {
    expect(st(factory({ disabled })).isDisabled).toBe(true)
  })

  it.each([
    [false, 'boolean false'],
    ['false', 'the string "false"'],
    [undefined, 'nothing'],
  ])('treats %s as enabled (%s)', (disabled) => {
    expect(st(factory({ disabled })).isDisabled).toBe(false)
  })

  it('marks a disabled link for assistive tech', () => {
    expect(st(factory({ disabled: true })).filteredAttrs['aria-disabled']).toBe(true)
  })

  it('adds no aria-disabled when the link is live', () => {
    expect(st(factory()).filteredAttrs['aria-disabled']).toBeUndefined()
  })

  // A raw `disabled` attribute is meaningless on an anchor, so it is stripped
  // in favour of aria-disabled.
  it('never leaves a bare disabled attribute on the anchor', () => {
    expect(st(factory({ disabled: true })).filteredAttrs.disabled).toBeUndefined()
    expect(st(factory({ disabled: false })).filteredAttrs.disabled).toBeUndefined()
  })
})

describe('FlotoLink — new-tab safety', () => {
  it('adds rel protection when opening a new tab', () => {
    expect(st(factory({ target: '_blank' })).filteredAttrs.rel).toBe('noopener noreferrer')
  })

  it('respects a rel the caller already set', () => {
    expect(st(factory({ target: '_blank', rel: 'nofollow' })).filteredAttrs.rel).toBe('nofollow')
  })

  it('adds no rel for a same-tab link', () => {
    expect(st(factory({ target: '_self' })).filteredAttrs.rel).toBeUndefined()
    expect(st(factory()).filteredAttrs.rel).toBeUndefined()
  })

  it('passes every other attribute through untouched', () => {
    const out = st(factory({ id: 'go', 'data-testid': 'link', to: '/x' })).filteredAttrs
    expect(out).toMatchObject({ id: 'go', 'data-testid': 'link', to: '/x' })
  })
})

describe('FlotoLink — click handling', () => {
  it('navigates to the target route', () => {
    st(factory({ to: '/tickets' })).handleClick()
    expect(push).toHaveBeenCalledWith('/tickets')
  })

  it('navigates to a route object', () => {
    const to = { name: 'ticket.view', params: { id: 3 } }
    st(factory({ to })).handleClick()
    expect(push).toHaveBeenCalledWith(to)
  })

  it('does not navigate while disabled', () => {
    st(factory({ to: '/tickets', disabled: true })).handleClick()
    expect(push).not.toHaveBeenCalled()
  })

  it('swallows the native click while disabled', () => {
    const e = { preventDefault: vi.fn(), stopPropagation: vi.fn() }
    st(factory({ disabled: true })).onLinkClick(e)
    expect(e.preventDefault).toHaveBeenCalled()
    expect(e.stopPropagation).toHaveBeenCalled()
  })

  it('lets the native click through while enabled', () => {
    const e = { preventDefault: vi.fn(), stopPropagation: vi.fn() }
    st(factory()).onLinkClick(e)
    expect(e.preventDefault).not.toHaveBeenCalled()
    expect(e.stopPropagation).not.toHaveBeenCalled()
  })
})
