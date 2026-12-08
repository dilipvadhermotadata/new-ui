import { describe, it, expect, vi, beforeEach } from 'vitest'

const resolveComputerGroups = vi.fn()
vi.mock('@/state/computer-group/helpers', () => ({
  useComputerGroupMethods: () => ({ resolveComputerGroups }),
}))

import { useComputerGroupNames } from '../useComputerGroupNames'

const FINANCE = { id: 1, name: 'Finance' }
const SERVERS = { id: 2, name: 'Servers' }

describe('useComputerGroupNames', () => {
  beforeEach(() => {
    resolveComputerGroups.mockReset()
    resolveComputerGroups.mockResolvedValue([FINANCE, SERVERS])
  })

  it('resolves each referenced group id once', async () => {
    const { loadComputerGroupNames } = useComputerGroupNames()
    await loadComputerGroupNames([
      { id: 1, computerGroupIds: [1, 2] },
      { id: 2, computerGroupIds: [2] },
      { id: 3, computerGroupIds: [] },
      { id: 4 },
    ])
    expect(resolveComputerGroups).toHaveBeenCalledTimes(1)
    expect(resolveComputerGroups).toHaveBeenCalledWith([1, 2])
  })

  it.each([[[]], [[{ id: 1, computerGroupIds: [] }]], [[{ id: 1 }]], [undefined]])(
    'skips the lookup when no endpoint has a group (%o)',
    async (items) => {
      await useComputerGroupNames().loadComputerGroupNames(items)
      expect(resolveComputerGroups).not.toHaveBeenCalled()
    }
  )

  it.each([
    [
      [1, 2],
      ['Finance', 'Servers'],
    ],
    [[2], ['Servers']],
    [[99], []],
    [[], []],
    [undefined, []],
  ])('names group ids %o as %o', async (ids, expected) => {
    const { loadComputerGroupNames, getComputerGroupNames } = useComputerGroupNames()
    await loadComputerGroupNames([{ id: 1, computerGroupIds: [1, 2] }])
    expect(getComputerGroupNames(ids)).toEqual(expected)
  })

  it('keeps newer names when an older lookup resolves last', async () => {
    let resolveOlder
    resolveComputerGroups
      .mockImplementationOnce(() => new Promise((r) => (resolveOlder = r)))
      .mockResolvedValueOnce([SERVERS])
    const { loadComputerGroupNames, getComputerGroupNames } = useComputerGroupNames()
    const older = loadComputerGroupNames([{ id: 1, computerGroupIds: [1] }])
    await loadComputerGroupNames([{ id: 2, computerGroupIds: [2] }])
    resolveOlder([FINANCE])
    await older
    expect(getComputerGroupNames([2])).toEqual(['Servers'])
    expect(getComputerGroupNames([1, 2])).toEqual(['Finance', 'Servers'])
  })

  it('keeps names separate per list instance', async () => {
    const first = useComputerGroupNames()
    const second = useComputerGroupNames()
    await first.loadComputerGroupNames([{ id: 1, computerGroupIds: [1] }])
    expect(second.getComputerGroupNames([1])).toEqual([])
  })
})
