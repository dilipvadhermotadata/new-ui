import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'

// conversion.test.js shallow-mounts, so the child forms, the confirm modal and
// the drawer actions never render.

const conversionApi = vi.hoisted(() => vi.fn().mockResolvedValue({}))
const requestForm = vi.hoisted(() => ({ current: null }))

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))
vi.mock('@/constants', () => ({ default: { REQUEST: 'request' } }))
vi.mock('../../../ticket-api.js', () => ({ conversionApi }))
vi.mock('@/state/form', async () => {
  const { ref } = await import('vue')
  requestForm.current = ref({ fields: [] })
  return { useFormComputed: () => ({ requestForm: requestForm.current }) }
})
vi.mock('@/data/form', () => ({
  flattenFields: (f) => f,
  getFieldIds: (f) => f.map((x) => x.id),
}))
vi.mock('@/modules/user-survey-response/views/confirm-submit-modal.vue', () => ({
  default: {
    name: 'ConfirmSubmitModal',
    props: ['moduleName'],
    emits: ['confirm', 'hide'],
    template: '<div class="confirm-modal"><slot name="icon" /><slot name="message" /></div>',
  },
}))
vi.mock('../../../components/action-menu-items/conversion/conversion-config.vue', () => ({
  default: {
    name: 'ConversionConfig',
    props: ['value', 'conversionType', 'currentServiceCatalogId'],
    emits: ['update:value'],
    template: '<div class="config" />',
  },
}))
vi.mock('../../../components/action-menu-items/conversion/conversion-overwrite-form.vue', () => ({
  default: {
    name: 'ConversionOverwriteForm',
    props: ['value', 'resource'],
    emits: ['update:value'],
    methods: {
      buildTemplateDefaults: () => ({ subject: 'from template' }),
      validateLinkAssetCi: () => true,
    },
    template: '<div class="overwrite-form" />',
  },
}))
vi.mock('../../../components/action-menu-items/conversion/change-service-split-view.vue', () => ({
  default: {
    name: 'ChangeServiceSplitView',
    props: ['value', 'resource', 'serviceCatalogId', 'currentServiceCatalogId'],
    emits: ['update:value'],
    template: '<div class="split-view" />',
  },
}))

import ConversionDrawer from '../../../components/action-menu-items/conversion/conversion.vue'

const RESOURCE = { id: 5, name: 'Printer down', requesterId: 2, requesterData: { name: 'Sam' } }

const stubs = {
  FlotoDrawerForm: {
    name: 'FlotoDrawerForm',
    props: ['open'],
    emits: ['show', 'cancel', 'submit'],
    template:
      '<div class="drawer"><slot name="header" /><slot /><slot name="actions" :submit="() => $emit(\'submit\')" :hide="() => $emit(\'cancel\')" /></div>',
  },
  FlotoScrollView: { name: 'FlotoScrollView', template: '<div><slot /></div>' },
  MIcon: { name: 'MIcon', props: ['name'], template: '<i />' },
  MButton: { name: 'MButton', props: ['loading'], template: '<button><slot /></button>' },
}

const mountDrawer = (props = {}) =>
  mount(ConversionDrawer, {
    props: { resource: RESOURCE, moduleName: 'request', show: true, ...props },
    global: { stubs },
  })

const st = (w) => w.vm.$.setupState

beforeEach(() => {
  vi.clearAllMocks()
  conversionApi.mockResolvedValue({})
  requestForm.current.value = { fields: [{ id: 'subject', inputType: 'text' }] }
})

describe('ConversionDrawer — conversion type', () => {
  it('converts an incident into a service request', () => {
    expect(st(mountDrawer({ resource: { id: 5 } })).conversionType).toBe('inc_to_sr')
  })

  it('converts a service request back into an incident', () => {
    expect(st(mountDrawer({ resource: { id: 5, serviceCatalogId: 3 } })).conversionType).toBe(
      'sr_to_inc'
    )
  })

  it('changes the service on a service request', () => {
    const w = mountDrawer({ resource: { id: 5, serviceCatalogId: 3 }, isChangeService: true })
    expect(st(w).conversionType).toBe('sr_to_sr')
  })
})

describe('ConversionDrawer — default data', () => {
  it('carries the form fields plus the identity fields across', () => {
    const w = mountDrawer({ resource: { ...RESOURCE, subject: 'Printer down' } })
    expect(st(w).defaultData.requestRest).toMatchObject({
      id: 5,
      name: 'Printer down',
      subject: 'Printer down',
      requesterId: 2,
    })
  })

  it('prefers the resolved requester name over the raw field', () => {
    const w = mountDrawer({ resource: { ...RESOURCE, requester: 'raw' } })
    expect(st(w).defaultData.requestRest.requester).toBe('Sam')
  })

  it('falls back to the raw requester when nothing is resolved', () => {
    const w = mountDrawer({ resource: { id: 5, requester: 'raw' } })
    expect(st(w).defaultData.requestRest.requester).toBe('raw')
  })

  it('never carries the status field across', () => {
    requestForm.current.value = {
      fields: [
        { id: 'subject', inputType: 'text' },
        { id: 'statusId', inputType: 'status' },
      ],
    }
    const w = mountDrawer({ resource: { ...RESOURCE, statusId: 9, subject: 's' } })
    expect(st(w).defaultData.requestRest.statusId).toBeUndefined()
  })

  it('tolerates an unloaded form', () => {
    requestForm.current.value = null
    expect(() => mountDrawer()).not.toThrow()
  })
})

describe('ConversionDrawer — child forms', () => {
  it('shows the overwrite form for an incident conversion', () => {
    const w = mountDrawer({ resource: { id: 5 } })
    expect(w.find('.overwrite-form').exists()).toBe(true)
    expect(w.find('.split-view').exists()).toBe(false)
  })

  it('shows the split view only once a target service is chosen', async () => {
    const w = mountDrawer({ resource: { id: 5, serviceCatalogId: 3 }, isChangeService: true })
    expect(w.find('.split-view').exists()).toBe(false)
    st(w).formData = { serviceCatalogId: 8, requestRest: {} }
    await nextTick()
    const split = w.findComponent({ name: 'ChangeServiceSplitView' })
    expect(split.props('serviceCatalogId')).toBe(8)
    expect(split.props('currentServiceCatalogId')).toBe(3)
  })

  it('tells the config which conversion is running', () => {
    const w = mountDrawer({ resource: { id: 5 } })
    expect(w.findComponent({ name: 'ConversionConfig' }).props('conversionType')).toBe('inc_to_sr')
  })
})

describe('ConversionDrawer — config updates', () => {
  it('takes the config wholesale when the overwrite flag is unchanged', async () => {
    const w = mountDrawer({ resource: { id: 5 } })
    await w.findComponent({ name: 'ConversionConfig' }).vm.$emit('update:value', {
      serviceCatalogId: 3,
    })
    expect(st(w).formData).toEqual({ serviceCatalogId: 3 })
  })

  it('seeds the form from the source ticket when overwrite is switched on', async () => {
    const w = mountDrawer({ resource: { ...RESOURCE, subject: 'Printer down' } })
    await w
      .findComponent({ name: 'ConversionConfig' })
      .vm.$emit('update:value', { overwriteExistingData: true })
    expect(st(w).formData.requestRest).toMatchObject({ id: 5, name: 'Printer down' })
  })

  it('falls back to the template defaults when overwrite is switched off', async () => {
    const w = mountDrawer({ resource: { id: 5 } })
    st(w).formData = { overwriteExistingData: true }
    await nextTick()
    await w
      .findComponent({ name: 'ConversionConfig' })
      .vm.$emit('update:value', { overwriteExistingData: false })
    expect(st(w).formData.requestRest).toEqual({ subject: 'from template' })
  })

  it('merges partial form updates rather than replacing the draft', async () => {
    const w = mountDrawer({ resource: { id: 5 } })
    st(w).formData = { requestRest: { subject: 'kept' } }
    await nextTick()
    await w
      .findComponent({ name: 'ConversionOverwriteForm' })
      .vm.$emit('update:value', { priority: 'high' })
    expect(st(w).formData.requestRest).toEqual({ subject: 'kept', priority: 'high' })
  })

  it('resets the draft each time the drawer opens', async () => {
    const w = mountDrawer({ resource: { ...RESOURCE, subject: 's' } })
    st(w).formData = { requestRest: { stale: true } }
    await w.findComponent({ name: 'FlotoDrawerForm' }).vm.$emit('show')
    expect(st(w).formData.requestRest).toEqual({})
  })
})

describe('ConversionDrawer — submitting', () => {
  const confirm = (w) => w.findComponent({ name: 'ConfirmSubmitModal' })

  it('asks for confirmation before converting', async () => {
    const w = mountDrawer({ resource: { id: 5 } })
    expect(confirm(w).exists()).toBe(false)
    await w.findComponent({ name: 'FlotoDrawerForm' }).vm.$emit('submit')
    await nextTick()
    expect(confirm(w).exists()).toBe(true)
    expect(conversionApi).not.toHaveBeenCalled()
  })

  it('blocks the conversion when the active form rejects it', async () => {
    const w = mountDrawer({ resource: { id: 5 } })
    const form = w.findComponent({ name: 'ConversionOverwriteForm' })
    form.vm.validateLinkAssetCi = () => false
    await w.findComponent({ name: 'FlotoDrawerForm' }).vm.$emit('submit')
    await nextTick()
    expect(st(w).showConfirmModal).toBe(false)
  })

  it('proceeds when the active form is satisfied', async () => {
    const w = mountDrawer({ resource: { id: 5 } })
    await w.findComponent({ name: 'FlotoDrawerForm' }).vm.$emit('submit')
    await nextTick()
    expect(st(w).showConfirmModal).toBe(true)
  })

  it('proceeds when the active form offers no such check', async () => {
    const w = mountDrawer({ resource: { id: 5, serviceCatalogId: 3 }, isChangeService: true })
    await w.findComponent({ name: 'FlotoDrawerForm' }).vm.$emit('submit')
    await nextTick()
    expect(st(w).showConfirmModal).toBe(true)
  })

  it.each([
    [{ id: 5 }, false, 'inc_to_sr', 'incident', 'service_request'],
    [{ id: 5, serviceCatalogId: 3 }, false, 'sr_to_inc', 'service_request', 'incident'],
    [{ id: 5, serviceCatalogId: 3 }, true, 'sr_to_sr', 'service_request', 'service_request'],
  ])('converts %o as %s', async (resource, isChangeService, type, source, target) => {
    const w = mountDrawer({ resource, isChangeService })
    await st(w).update()
    expect(conversionApi).toHaveBeenCalledWith(
      'request',
      5,
      expect.objectContaining({ conversionType: type }),
      source,
      target
    )
  })

  it('closes and refreshes once the conversion lands', async () => {
    const w = mountDrawer({ resource: { id: 5 } })
    await st(w).update()
    expect(w.emitted('update:show').at(-1)).toEqual([false])
    expect(w.emitted('refresh')).toHaveLength(1)
    expect(st(w).showConfirmModal).toBe(false)
    expect(st(w).processing).toBe(false)
  })

  it('clears the busy flag when the conversion fails', async () => {
    conversionApi.mockRejectedValueOnce(new Error('boom'))
    const w = mountDrawer({ resource: { id: 5 } })
    await expect(st(w).update()).rejects.toThrow('boom')
    expect(st(w).processing).toBe(false)
    expect(w.emitted('refresh')).toBeUndefined()
  })

  it('converts from the confirmation modal', async () => {
    const w = mountDrawer({ resource: { id: 5 } })
    await w.findComponent({ name: 'FlotoDrawerForm' }).vm.$emit('submit')
    await nextTick()
    await confirm(w).vm.$emit('confirm')
    await vi.waitFor(() => expect(conversionApi).toHaveBeenCalled())
  })

  it('dismisses the confirmation without converting', async () => {
    const w = mountDrawer({ resource: { id: 5 } })
    await w.findComponent({ name: 'FlotoDrawerForm' }).vm.$emit('submit')
    await nextTick()
    await confirm(w).vm.$emit('hide')
    await nextTick()
    expect(st(w).showConfirmModal).toBe(false)
    expect(conversionApi).not.toHaveBeenCalled()
  })

  it('closes the drawer and the confirmation on cancel', async () => {
    const w = mountDrawer({ resource: { id: 5 } })
    st(w).showConfirmModal = true
    await w.findComponent({ name: 'FlotoDrawerForm' }).vm.$emit('cancel')
    expect(w.emitted('update:show').at(-1)).toEqual([false])
    expect(st(w).showConfirmModal).toBe(false)
  })
})
