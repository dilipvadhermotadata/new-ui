/**
 * Test type: Unit
 * Covers: useNavActive — matchesRoute + activeActionFrom (most-specific active link).
 * Regression guard for: Purchase "Custom Fields" and "Price Fields" both highlighting
 * because they share /form/purchase and differ only by ?fieldType=price.
 */
import { describe, it, expect, vi } from 'vitest'

// useRoute is read once at composable-call time; we swap the mocked value per test.
let currentRoute
vi.mock('vue-router', () => ({
  useRoute: () => currentRoute,
}))

import { useNavActive } from '../useNavActive'

const customFields = { name: 'form', params: { moduleName: 'purchase' } }
const priceFields = { name: 'form', params: { moduleName: 'purchase' }, query: { fieldType: 'price' } }
const nodes = [{ action: customFields }, { action: priceFields }]

const at = (route) => {
  currentRoute = { name: 'form', params: {}, query: {}, ...route }
  return useNavActive()
}

describe('useNavActive → activeActionFrom', () => {
  it('on the custom-fields page (no query) only custom-fields is active', () => {
    const { activeActionFrom } = at({ params: { moduleName: 'purchase' }, query: {} })
    expect(activeActionFrom(nodes)).toBe(customFields)
  })

  it('on the price-fields page (?fieldType=price) only price-fields is active', () => {
    const { activeActionFrom } = at({
      params: { moduleName: 'purchase' },
      query: { fieldType: 'price' },
    })
    // The query-less custom-fields link would subset-match too; the more specific
    // price-fields link must win so both don't highlight.
    expect(activeActionFrom(nodes)).toBe(priceFields)
  })

  it('tolerates incidental query params when no more-specific sibling matches', () => {
    // A simple link should still be active on its page even if the URL carries an
    // unrelated query (e.g. pagination) that the menu item does not declare.
    const single = [{ action: { name: 'list', params: { moduleName: 'asset' } } }]
    const { activeActionFrom } = at({
      name: 'list',
      params: { moduleName: 'asset' },
      query: { page: '2' },
    })
    expect(activeActionFrom(single)).toBe(single[0].action)
  })

  it('returns null when nothing matches the current route', () => {
    const { activeActionFrom } = at({ name: 'other', params: {}, query: {} })
    expect(activeActionFrom(nodes)).toBeNull()
  })

  it('descends into children to find the active leaf', () => {
    const child = {
      name: 'custom-rules',
      params: {},
      query: { type: 'request', subType: 'resolved' },
    }
    const tree = [
      {
        action: { name: 'custom-rules', params: {}, query: { type: 'request' } },
        children: [{ action: child }],
      },
    ]
    const { activeActionFrom } = at({
      name: 'custom-rules',
      params: {},
      query: { type: 'request', subType: 'resolved' },
    })
    // Parent (type only) subset-matches, but the child (type + subType) is more specific.
    expect(activeActionFrom(tree)).toBe(child)
  })
})

describe('useNavActive → activeNodeFrom', () => {
  // Regression guard for the shell header (currentAdminItem): sibling items sharing a
  // route name and differing only by ?type=/?tab= must resolve to the one for the
  // active query, not the first declared (print-template showed "Request" everywhere).
  const requestNode = { title: 'Request', action: { name: 'admin.print-template', query: { type: 'request' } } }
  const purchaseNode = { title: 'Purchase', action: { name: 'admin.print-template', query: { type: 'purchase' } } }
  const printNodes = [requestNode, purchaseNode]

  it('returns the node whose query matches, not the first sibling', () => {
    const { activeNodeFrom } = at({
      name: 'admin.print-template',
      params: {},
      query: { type: 'purchase' },
    })
    expect(activeNodeFrom(printNodes)).toBe(purchaseNode)
  })

  it('returns null when nothing matches', () => {
    const { activeNodeFrom } = at({ name: 'other', params: {}, query: {} })
    expect(activeNodeFrom(printNodes)).toBeNull()
  })

  // Branding Theme header: parent "Theme" and its default child "Support Portal"
  // share the exact same URL. Header must read the leaf child, not the parent.
  it('prefers the leaf child over a same-target parent', () => {
    const branding = { query: { tab: 'theme', section: 'support_portal' } }
    const child = { title: 'Support Portal Theme', action: { name: 'organization.branding', ...branding } }
    const parent = { title: 'Theme', action: { name: 'organization.branding', ...branding }, children: [child] }
    const { activeNodeFrom } = at({ name: 'organization.branding', params: {}, query: branding.query })
    expect(activeNodeFrom([parent])).toBe(child)
  })
})

describe('useNavActive → isSameTarget', () => {
  it('matches same destination by value, ignoring object identity', () => {
    const { isSameTarget } = at({})
    expect(
      isSameTarget(
        { name: 'organization.branding', query: { tab: 'theme', section: 'support_portal' } },
        { name: 'organization.branding', query: { tab: 'theme', section: 'support_portal' } }
      )
    ).toBe(true)
  })

  it('does not match when a query flag differs (custom-fields vs price-fields)', () => {
    const { isSameTarget } = at({})
    expect(isSameTarget(customFields, priceFields)).toBe(false)
  })

  it('does not match when one side has an extra query key', () => {
    const { isSameTarget } = at({})
    expect(
      isSameTarget({ name: 'form', params: { moduleName: 'purchase' } }, priceFields)
    ).toBe(false)
  })

  it('does not match across different route names', () => {
    const { isSameTarget } = at({})
    expect(isSameTarget({ name: 'a' }, { name: 'b' })).toBe(false)
  })
})
