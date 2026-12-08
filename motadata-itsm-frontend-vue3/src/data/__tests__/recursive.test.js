import { describe, it, expect } from 'vitest'
import {
  flattenHierarchyForExport,
  transformRecursive,
  transformRecursiveForBuildTree,
  findValuePath,
  findValuePathWithItems,
  findValueObject,
  flattenRecursive,
  buildHierarchy,
  collapseAll,
  expandeSelected,
  searchRecursive,
  removeItemFromList,
  changeParentForItem,
  getDepth,
} from '@data/recursive'

// ── Helper: simple transform function ──
const transformFn = (node) => ({
  id: node.id,
  name: node.name,
})

// ── Helper: build a nested tree structure (server format) ──
const buildServerTree = () => [
  {
    node: { id: 1, name: 'Root', objOrder: 1 },
    childrens: [
      {
        node: { id: 2, name: 'Child A', objOrder: 1 },
        childrens: [{ node: { id: 4, name: 'Grandchild', objOrder: 1 }, childrens: [] }],
      },
      { node: { id: 3, name: 'Child B', objOrder: 2 }, childrens: [] },
    ],
  },
]

// ── Helper: build a flat client tree ──
const buildClientTree = () => [
  {
    id: 1,
    name: 'Root',
    children: [
      {
        id: 2,
        name: 'Child A',
        children: [{ id: 4, name: 'Grandchild', children: [] }],
      },
      { id: 3, name: 'Child B', children: [] },
    ],
  },
]

describe('recursive.js', () => {
  // ── transformRecursive ──
  describe('transformRecursive', () => {
    it('transforms a nested server structure to client format', () => {
      const result = transformRecursive(buildServerTree(), transformFn)
      expect(result).toHaveLength(1)
      expect(result[0]).toMatchObject({ id: 1, name: 'Root' })
      expect(result[0].children).toHaveLength(2)
      expect(result[0].children[0]).toMatchObject({ id: 2, name: 'Child A' })
      expect(result[0].children[0].children).toHaveLength(1)
      expect(result[0].children[0].children[0]).toMatchObject({
        id: 4,
        name: 'Grandchild',
      })
    })

    it('returns empty array for empty collection', () => {
      expect(transformRecursive([], transformFn)).toEqual([])
    })

    it('passes parentId to transform function', () => {
      const fnWithParent = (node, parentId) => ({
        id: node.id,
        name: node.name,
        parentId,
      })
      const result = transformRecursive(buildServerTree(), fnWithParent)
      expect(result[0].parentId).toBe(0)
      expect(result[0].children[0].parentId).toBe(1)
      expect(result[0].children[0].children[0].parentId).toBe(2)
    })

    it('handles single-level tree (no children)', () => {
      const tree = [{ node: { id: 1, name: 'Leaf' }, childrens: [] }]
      const result = transformRecursive(tree, transformFn)
      expect(result).toHaveLength(1)
      expect(result[0].children).toEqual([])
    })
  })

  // ── transformRecursiveForBuildTree ──
  describe('transformRecursiveForBuildTree', () => {
    it('transforms client tree back to server format with node wrapper', () => {
      const clientTree = [
        {
          id: 1,
          name: 'Root',
          children: [{ id: 2, name: 'Child', children: [] }],
        },
      ]
      const serverTransformFn = (node) => ({
        id: node.id,
        name: node.name,
      })
      const result = transformRecursiveForBuildTree(clientTree, serverTransformFn)
      expect(result).toHaveLength(1)
      expect(result[0].node).toMatchObject({ id: 1, name: 'Root' })
      expect(result[0].childrens).toHaveLength(1)
      expect(result[0].childrens[0].node).toMatchObject({
        id: 2,
        name: 'Child',
      })
    })

    it('returns empty array for empty collection', () => {
      expect(transformRecursiveForBuildTree([], transformFn)).toEqual([])
    })
  })

  // ── findValuePath ──
  describe('findValuePath', () => {
    it('finds path to a value in a flat list', () => {
      const tree = [
        { id: 1, children: [] },
        { id: 2, children: [] },
      ]
      expect(findValuePath(tree, 2)).toEqual([2])
    })

    it('finds path to a deeply nested value', () => {
      const tree = buildClientTree()
      expect(findValuePath(tree, 4)).toEqual([1, 2, 4])
    })

    it('returns empty array when value not found', () => {
      const tree = buildClientTree()
      expect(findValuePath(tree, 999)).toEqual([])
    })

    it('finds root-level value', () => {
      const tree = buildClientTree()
      expect(findValuePath(tree, 1)).toEqual([1])
    })

    it('works with custom key', () => {
      const tree = [{ code: 'A', children: [{ code: 'B', children: [] }] }]
      expect(findValuePath(tree, 'B', 'children', 'code')).toEqual(['A', 'B'])
    })
  })

  // ── findValuePathWithItems ──
  describe('findValuePathWithItems', () => {
    it('returns full items in the path', () => {
      const tree = buildClientTree()
      const path = findValuePathWithItems(tree, 4)
      expect(path).toHaveLength(3)
      expect(path[0].id).toBe(1)
      expect(path[1].id).toBe(2)
      expect(path[2].id).toBe(4)
    })

    it('returns empty array when value not found', () => {
      expect(findValuePathWithItems(buildClientTree(), 999)).toEqual([])
    })
  })

  // ── findValueObject ──
  describe('findValueObject', () => {
    it('finds an object by id in nested tree', () => {
      const tree = buildClientTree()
      const found = findValueObject(tree, 4)
      expect(found).toMatchObject({ id: 4, name: 'Grandchild' })
    })

    it('finds root-level object', () => {
      const tree = buildClientTree()
      const found = findValueObject(tree, 1)
      expect(found).toMatchObject({ id: 1, name: 'Root' })
    })

    it('returns undefined when not found', () => {
      expect(findValueObject(buildClientTree(), 999)).toBeUndefined()
    })
  })

  // ── flattenRecursive ──
  describe('flattenRecursive', () => {
    it('flattens a nested tree into a flat array', () => {
      const tree = buildClientTree()
      const flat = flattenRecursive(tree)
      expect(flat).toHaveLength(4)
      expect(flat.map((i) => i.id)).toEqual([1, 2, 4, 3])
    })

    it('omits the children key from flattened items', () => {
      const tree = buildClientTree()
      const flat = flattenRecursive(tree)
      flat.forEach((item) => {
        expect(item).not.toHaveProperty('children')
      })
    })

    it('returns empty array for empty input', () => {
      expect(flattenRecursive([])).toEqual([])
    })
  })

  // ── buildHierarchy ──
  describe('buildHierarchy', () => {
    it('builds a tree from a flat list with parentId', () => {
      const flat = [
        { id: 1, name: 'Root', parentId: null },
        { id: 2, name: 'Child A', parentId: 1 },
        { id: 3, name: 'Child B', parentId: 1 },
        { id: 4, name: 'Grandchild', parentId: 2 },
      ]
      const tree = buildHierarchy(flat)
      expect(tree).toHaveLength(1)
      expect(tree[0].children).toHaveLength(2)
      expect(tree[0].children[0].children).toHaveLength(1)
    })

    it('handles flat list with no parent-child relationships', () => {
      const flat = [
        { id: 1, name: 'A', parentId: null },
        { id: 2, name: 'B', parentId: null },
      ]
      const tree = buildHierarchy(flat)
      expect(tree).toHaveLength(2)
      expect(tree[0].children).toEqual([])
      expect(tree[1].children).toEqual([])
    })

    it('returns empty array for empty input', () => {
      expect(buildHierarchy([])).toEqual([])
    })
  })

  // ── collapseAll ──
  describe('collapseAll', () => {
    it('sets expanded to false for all items', () => {
      const tree = [
        {
          id: 1,
          expanded: true,
          children: [{ id: 2, expanded: true, children: [] }],
        },
      ]
      const collapsed = collapseAll(tree)
      expect(collapsed[0].expanded).toBe(false)
      expect(collapsed[0].children[0].expanded).toBe(false)
    })

    it('handles empty array', () => {
      expect(collapseAll([])).toEqual([])
    })
  })

  // ── expandeSelected ──
  describe('expandeSelected', () => {
    it('expands path to a selected value', () => {
      const tree = [
        {
          id: 1,
          expanded: false,
          children: [
            {
              id: 2,
              expanded: false,
              children: [{ id: 3, expanded: false, children: [] }],
            },
          ],
        },
      ]
      const result = expandeSelected(3, tree)
      expect(result[0].expanded).toBe(true)
      expect(result[0].children[0].expanded).toBe(true)
      expect(result[0].children[0].children[0].expanded).toBe(true)
    })

    it('handles array of selected values', () => {
      const tree = [
        { id: 1, children: [] },
        { id: 2, children: [] },
      ]
      const result = expandeSelected([1], tree)
      expect(result[0].expanded).toBe(true)
      expect(result[1].expanded).toBe(false)
    })
  })

  // ── searchRecursive ──
  describe('searchRecursive', () => {
    it('filters tree to items matching search term', () => {
      const tree = [
        {
          id: 1,
          name: 'Hardware',
          children: [
            { id: 2, name: 'Laptop', children: [] },
            { id: 3, name: 'Desktop', children: [] },
          ],
        },
        { id: 4, name: 'Software', children: [] },
      ]
      const result = searchRecursive('Laptop', tree)
      expect(result).toHaveLength(1)
      expect(result[0].id).toBe(1)
      expect(result[0].expanded).toBe(true)
    })

    it('returns empty array when no match', () => {
      const tree = [{ id: 1, name: 'Test', children: [] }]
      expect(searchRecursive('xyz', tree)).toEqual([])
    })

    it('is case insensitive', () => {
      const tree = [{ id: 1, name: 'Hardware', children: [] }]
      const result = searchRecursive('hardware', tree)
      expect(result).toHaveLength(1)
    })

    it('handles empty search term', () => {
      const tree = [{ id: 1, name: 'Test', children: [] }]
      const result = searchRecursive('', tree)
      expect(result).toHaveLength(1)
    })
  })

  // ── removeItemFromList ──
  describe('removeItemFromList', () => {
    it('removes an item by id', () => {
      const tree = [
        { id: 1, children: [] },
        { id: 2, children: [] },
      ]
      const result = removeItemFromList({ id: 1 }, tree)
      expect(result).toHaveLength(1)
      expect(result[0].id).toBe(2)
    })

    it('removes a nested item', () => {
      const tree = buildClientTree()
      const result = removeItemFromList({ id: 4 }, tree)
      expect(result[0].children[0].children).toEqual([])
    })

    it('returns unchanged tree when item not found', () => {
      const tree = [{ id: 1, children: [] }]
      const result = removeItemFromList({ id: 999 }, tree)
      expect(result).toHaveLength(1)
    })
  })

  // ── changeParentForItem ──
  describe('changeParentForItem', () => {
    it('moves an item to a new parent', () => {
      const tree = buildClientTree()
      // Move Grandchild (4) under Child B (3)
      const item = { id: 4, name: 'Grandchild', children: [] }
      const result = changeParentForItem(item, 3, tree)
      // Child A should no longer have Grandchild
      expect(result[0].children[0].children).toEqual([])
      // Child B should have Grandchild
      expect(result[0].children[1].children).toHaveLength(1)
      expect(result[0].children[1].children[0].id).toBe(4)
    })

    it('moves an item to root when parentId is 0', () => {
      const tree = buildClientTree()
      const item = { id: 4, name: 'Grandchild', children: [] }
      const result = changeParentForItem(item, 0, tree)
      // Grandchild should be at root
      expect(result).toHaveLength(2)
      expect(result[1].id).toBe(4)
    })
  })

  // ── getDepth ──
  describe('getDepth', () => {
    it('returns 1 for a leaf node', () => {
      expect(getDepth({ childrens: [] })).toBe(1)
    })

    it('returns correct depth for nested structure', () => {
      const obj = {
        childrens: [
          {
            childrens: [{ childrens: [] }],
          },
        ],
      }
      expect(getDepth(obj)).toBe(3)
    })

    it('handles missing children key', () => {
      expect(getDepth({})).toBe(1)
    })
  })
})

const FIELDS = [
  { key: 'categoryPrefix', label: 'Prefix' },
  { key: 'name', label: 'Category' },
]

describe('flattenHierarchyForExport', () => {
  it('widens the header to the deepest branch and fills ancestor columns per row', () => {
    const tree = [
      {
        name: 'Hardware',
        categoryPrefix: 'HW',
        children: [
          { name: 'Laptop', categoryPrefix: 'LP', children: [] },
          {
            name: 'Printer',
            categoryPrefix: 'PR',
            children: [{ name: 'Inkjet', categoryPrefix: 'IJ', children: [] }],
          },
        ],
      },
      { name: 'Software', categoryPrefix: 'SW', children: [] },
    ]

    expect(flattenHierarchyForExport(tree, FIELDS)).toEqual([
      [
        'Prefix (L1)',
        'Category (L1)',
        'Prefix (L2)',
        'Category (L2)',
        'Prefix (L3)',
        'Category (L3)',
      ],
      ['HW', 'Hardware', '', '', '', ''],
      ['HW', 'Hardware', 'LP', 'Laptop', '', ''],
      ['HW', 'Hardware', 'PR', 'Printer', '', ''],
      ['HW', 'Hardware', 'PR', 'Printer', 'IJ', 'Inkjet'],
      ['SW', 'Software', '', '', '', ''],
    ])
  })

  it('renders missing values as empty rather than undefined', () => {
    const tree = [{ name: 'Only', categoryPrefix: null, children: [] }]
    expect(flattenHierarchyForExport(tree, FIELDS)).toEqual([
      ['Prefix (L1)', 'Category (L1)'],
      ['', 'Only'],
    ])
  })

  it('returns just an empty header for an empty tree', () => {
    expect(flattenHierarchyForExport([], FIELDS)).toEqual([[]])
  })
})
