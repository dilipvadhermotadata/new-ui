import MaxBy from 'lodash/maxBy'
import SortBy from 'lodash/sortBy'
import Concat from 'lodash/concat'
import Filter from 'lodash/filter'
import { transformDependentFieldOptions } from '@data/dependent-field-options'
import { buildHierarchy, flattenRecursive, removeItemFromList } from '@data/recursive'

function fetchNextOrder(items) {
  return ((MaxBy(items, 'order') || {}).order || 0) + 1
}

export function updateItem(collection, item) {
  return new Promise((resolve, reject) => {
    try {
      let flattenTree = flattenRecursive(collection)
      const treeWithoutCurrentItem = Filter(flattenTree, (o) => {
        return o.id !== item.id
      })
      flattenTree = Concat(treeWithoutCurrentItem, item)
      const latestCollection = buildHierarchy(flattenTree)
      resolve(latestCollection)
    } catch (e) {
      reject(e)
    }
  })
}

export function deleteItem(collection, item) {
  return new Promise((resolve, reject) => {
    try {
      const latestCollection = removeItemFromList(item, collection)
      resolve(latestCollection)
    } catch (e) {
      reject(e)
    }
  })
}

export function addRootItems(collection, items) {
  return new Promise((resolve, reject) => {
    try {
      const nextOrder = fetchNextOrder(collection)
      const latestCollection = [
        ...collection,
        ...items.map((i, index) => ({
          ...transformDependentFieldOptions(i),
          order: index + nextOrder,
        })),
      ]
      resolve(latestCollection)
    } catch (e) {
      reject(e)
    }
  })
}

export function addChildItems(collection, items, parentItem) {
  return new Promise((resolve, reject) => {
    try {
      const nextOrder = fetchNextOrder(parentItem.children)
      let flattenTree = flattenRecursive(collection)
      items.forEach((item, index) => {
        flattenTree.push({
          ...transformDependentFieldOptions(item),
          parentId: parentItem.id,
          order: index + nextOrder,
        })
      })
      const latestCollection = buildHierarchy(flattenTree)
      resolve(latestCollection)
    } catch (e) {
      reject(e)
    }
  })
}

export function changeRootOrder(collection) {
  return new Promise((resolve, reject) => {
    try {
      const latestCollection = SortBy(
        collection.map((c, index) => ({ ...c, order: index + 1 })),
        'order'
      )
      resolve(latestCollection)
    } catch (e) {
      reject(e)
    }
  })
}

export function changeChildrenOrder(collection, parentItem, children) {
  return new Promise((resolve, reject) => {
    try {
      let flattenTree = flattenRecursive(collection)
      const treeWithoutCurrentChildren = Filter(flattenTree, (o) => {
        return o.parentId !== parentItem.id
      })
      flattenTree = Concat(
        treeWithoutCurrentChildren,
        children.map((c, index) => ({
          ...c,
          order: index + 1,
        }))
      )
      const latestCollection = buildHierarchy(flattenTree)
      resolve(latestCollection)
    } catch (e) {
      reject(e)
    }
  })
}
