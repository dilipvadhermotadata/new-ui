/**
 * Test type: Component
 * Covers: components/item-selection-list/asset-card-item.vue — mapping item
 * fields onto EntityCardItem props, moving #actions into #status with
 * always-visible actions, and asset vs cmdb id/title resolution.
 */
import { describe, it, expect } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import constants from '@/constants'

import AssetCardItem from '../asset-card-item.vue'

const EntityCardItemStub = {
  name: 'EntityCardItem',
  props: ['item', 'columns', 'displayId', 'title', 'link', 'hoverActions'],
  template:
    '<div class="stub-eci"><div class="icon-slot"><slot name="icon" /></div><div class="status-slot"><slot name="status" /></div></div>',
}

const stubs = { EntityCardItem: EntityCardItemStub }

const mountItem = (props = {}, slots = {}) =>
  shallowMount(AssetCardItem, {
    props: { item: {}, moduleName: constants.ASSET, ...props },
    slots,
    global: { stubs },
  })

describe('AssetCardItem', () => {
  it('resolves displayId/title from name fields for a plain asset', () => {
    const w = mountItem({ item: { name: 'AST-1', displayName: 'My Laptop' } })
    const eci = w.findComponent(EntityCardItemStub)
    expect(eci.props('displayId')).toBe('AST-1')
    expect(eci.props('title')).toBe('My Laptop')
  })

  it('falls back to name as the title when displayName is missing', () => {
    const w = mountItem({ item: { name: 'AST-1' } })
    expect(w.findComponent(EntityCardItemStub).props('title')).toBe('AST-1')
  })

  it('resolves displayId/title from ci fields when moduleName is cmdb', () => {
    const w = mountItem({
      moduleName: constants.CMDB,
      item: { ciName: 'CI-1', ciDisplayName: 'My CI' },
    })
    const eci = w.findComponent(EntityCardItemStub)
    expect(eci.props('displayId')).toBe('CI-1')
    expect(eci.props('title')).toBe('My CI')
  })

  it('filters out skipped columns before handing them to EntityCardItem', () => {
    const columns = [
      { name: 'IP', key: 'ipAddress' },
      { name: 'Display', key: 'displayName' },
      { name: 'Actions', key: 'actions' },
      { name: 'Barcode', key: 'barcodeAndQrcode' },
    ]
    const w = mountItem({ columns })
    const fields = w.findComponent(EntityCardItemStub).props('columns')
    expect(fields.map((c) => c.key)).toEqual(['ipAddress'])
  })

  it('forwards the link prop through unchanged', () => {
    const w = mountItem({ link: { name: 'asset.view' } })
    expect(w.findComponent(EntityCardItemStub).props('link')).toEqual({ name: 'asset.view' })
  })

  it('renders no status content when no actions slot is given', () => {
    const w = mountItem()
    expect(w.findComponent(EntityCardItemStub).props('hoverActions')).toBeFalsy()
    expect(w.find('.status-slot').text()).toBe('')
  })

  // Actions stay visible at rest, as in the reference; never hover-revealed.
  it('forwards the actions slot into #status without hiding it behind hover', () => {
    const w = mountItem({}, { actions: '<button class="my-action">x</button>' })
    expect(w.findComponent(EntityCardItemStub).props('hoverActions')).toBeFalsy()
    expect(w.find('.status-slot .my-action').exists()).toBe(true)
  })

  it('renders the AssetTypeIcon in the icon slot when an assetTypeId is present', () => {
    const w = mountItem({ item: { assetTypeId: 5 } })
    expect(w.findComponent({ name: 'AssetTypeIcon' }).exists()).toBe(true)
  })

  it('renders the CI-type variant of AssetTypeIcon for cmdb items with a ciTypeId', () => {
    const w = mountItem({ moduleName: constants.CMDB, item: { ciTypeId: 7 } })
    const icon = w.findComponent({ name: 'AssetTypeIcon' })
    expect(icon.exists()).toBe(true)
    expect(icon.props('ciTypeId')).toBe(7)
    expect(icon.props('assetTypeId')).toBeUndefined()
  })

  it('falls back to a generic window icon when there is no type id', () => {
    const w = mountItem({ item: {} })
    expect(w.findComponent({ name: 'AssetTypeIcon' }).exists()).toBe(false)
    expect(w.find('.icon-slot').findComponent({ name: 'MIcon' }).exists()).toBe(true)
  })
})
