import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (k) => k),
  getRootPluaralTranslator: vi.fn(() => (k) => k),
  getModuleTranslator: vi.fn(() => (k) => k),
  getModulePluaralTranslator: vi.fn(() => (k) => k),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))
vi.mock('../database-health-list.vue', () => ({
  default: { name: 'DatabaseHealthList', template: '<div class="stub-DBHL" />', props: ['resource'] },
}))

import { mount } from '@vue/test-utils'
import DatabaseHealthDrawer from '../database-health-drawer.vue'

const stubs = {
  FlotoDrawer: {
    name: 'FlotoDrawer',
    template: '<div class="stub-Drawer"><slot /><slot name="title" /><slot name="actions" /></div>',
    props: ['open'],
    emits: ['hide'],
  },
  MButton: { name: 'MButton', template: '<button @click="$emit(\'click\')"><slot /></button>', emits: ['click'] },
}

describe('database-health-drawer.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts without resource', () => {
    const w = mount(DatabaseHealthDrawer, { global: { stubs } })
    expect(w.exists()).toBe(true)
  })

  it('drawer open is false when no resource', () => {
    const w = mount(DatabaseHealthDrawer, { global: { stubs } })
    expect(w.findComponent({ name: 'FlotoDrawer' }).props('open')).toBe(false)
  })

  it('drawer open is true when resource is set', () => {
    const w = mount(DatabaseHealthDrawer, {
      props: { resource: { id: 1 } },
      global: { stubs },
    })
    expect(w.findComponent({ name: 'FlotoDrawer' }).props('open')).toBe(true)
  })

  it('passes resource to DatabaseHealthList', () => {
    const w = mount(DatabaseHealthDrawer, {
      props: { resource: { id: 7 } },
      global: { stubs },
    })
    expect(w.findComponent({ name: 'DatabaseHealthList' }).props('resource')).toEqual({ id: 7 })
  })

  it('emits hide when FlotoDrawer fires hide', async () => {
    const w = mount(DatabaseHealthDrawer, {
      props: { resource: { id: 1 } },
      global: { stubs },
    })
    w.findComponent({ name: 'FlotoDrawer' }).vm.$emit('hide')
    expect(w.emitted('hide')).toBeTruthy()
  })

  it('emits hide when done-btn is clicked', async () => {
    const w = mount(DatabaseHealthDrawer, {
      props: { resource: { id: 1 } },
      global: { stubs },
    })
    await w.find('button').trigger('click')
    expect(w.emitted('hide')).toBeTruthy()
  })
})
