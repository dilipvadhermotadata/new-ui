import { describe, it, expect, vi, beforeAll, afterAll } from 'vitest'

vi.mock('@utils/id', () => ({ generateId: () => 'generated-id' }))

import { buildFreeText } from '../free-text'

// jsdom has no layout engine, so innerText is undefined; emulate it with textContent
beforeAll(() => {
  Object.defineProperty(HTMLElement.prototype, 'innerText', {
    configurable: true,
    get() {
      return Array.from(this.children)
        .map((c) => c.textContent)
        .join('\n')
    },
  })
})
afterAll(() => {
  delete HTMLElement.prototype.innerText
})

describe('buildFreeText', () => {
  it('names the tile from the first non-empty line and marks it editable', () => {
    const tile = buildFreeText({ content: '<p> </p><p>  Hello world </p><p>second</p>' })
    expect(tile).toMatchObject({
      type: 'free_text',
      name: 'Hello world',
      canEdit: true,
      canDelete: true,
      id: 'generated-id',
    })
  })

  it('keeps an existing id and extra fields', () => {
    const tile = buildFreeText({ id: 'abc', variant: 'header', content: '<p>x</p>' })
    expect(tile.id).toBe('abc')
    expect(tile.variant).toBe('header')
  })

  it('truncates long titles to 48 characters with an ellipsis', () => {
    const tile = buildFreeText({ content: `<p>${'a'.repeat(60)}</p>` })
    expect(tile.name).toBe(`${'a'.repeat(47)}…`)
  })

  it('gives an empty name for empty content', () => {
    expect(buildFreeText({}).name).toBe('')
  })
})
