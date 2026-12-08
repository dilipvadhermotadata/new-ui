import { describe, it, expect } from 'vitest'
import { transformChangeLog } from '@data/change-log'

describe('change-log.js', () => {
  it('maps all fields correctly', () => {
    const result = transformChangeLog({
      id: 1,
      changeLogString: 'Component added',
      links: [{ href: '/log' }],
      createdTime: 1000,
      createdById: 10,
      type: 'add',
      refModel: 'hardware',
      origin: 'manual',
      refId: 20,
    })
    expect(result).toEqual({
      id: 1,
      text: 'Component added',
      links: [{ href: '/log' }],
      createdAt: 1000,
      owner: 10,
      actionType: 'add',
      type: 'hardware',
      origin: 'manual',
      componentId: 20,
      jsonDataId: 1,
    })
  })

  it('defaults links to empty array', () => {
    expect(transformChangeLog({}).links).toEqual([])
  })
})
