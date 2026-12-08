import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { slotStub } from '@tests/helpers/slot-stub'
import { emitModel } from '@tests/helpers/emit-model'

const ctl = vi.hoisted(() => ({ license: false, portal: false, fields: [] }))
const mockBulkUpdateApi = vi.fn()
const mockAccess = vi.fn((fields) => fields)

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))
vi.mock('@/state/form/formStore', () => ({
  useFormStore: () => ({ getFormByModule: () => ({ fields: ctl.fields }) }),
}))
vi.mock('@/state/license/licenseStore', () => ({
  useLicenseStore: () => ({ hasProjectRequesterLicense: ctl.license }),
}))
vi.mock('../../../project-api', () => ({
  bulkUpdateApi: (...a) => mockBulkUpdateApi(...a),
}))
vi.mock('@/utils/auth', () => ({
  isPortalLogin: () => ctl.portal,
  getCurrentUser: () => ({ id: 77 }),
}))
vi.mock('@/modules/support-portal/helpers/field-access', () => ({
  getFieldByRequesterAccess: (...a) => mockAccess(...a),
}))

const { consumer } = await vi.hoisted(async () => {
  const { defineComponent, h } = await import('vue')
  return {
    consumer: defineComponent({
      name: 'FormConsumer',
      props: ['modelValue', 'formFields'],
      emits: ['update:modelValue'],
      setup: () => () => h('div', { class: 'consumer' }),
    }),
  }
})
vi.mock('@/components/form-consumer.vue', () => ({ __esModule: true, default: consumer }))
vi.mock('@/components/data-picker/project-risk-type-picker.vue', () => ({
  __esModule: true,
  default: { name: 'ProjectRiskTypePicker', template: '<div />' },
}))

import Update from '../update.vue'

const wrappers = []
const errors = []
const field = (id, type, over = {}) => ({ id, type, attributes: {}, ...over })

function mountUpdate(props = {}) {
  const wrapper = mount(Update, {
    props: { selectedIds: [1, 2], moduleName: 'project', ...props },
    global: {
      config: { errorHandler: (e) => errors.push(e) },
      stubs: {
        FlotoDrawerForm: slotStub('FlotoDrawerForm', { slotProps: { actions: { hide: vi.fn() } } }),
      },
    },
  })
  wrappers.push(wrapper)
  return wrapper
}
const drawer = (w) => w.findComponent({ name: 'FlotoDrawerForm' })

describe('Project bulk update action', () => {
  beforeEach(() => {
    errors.length = 0
    vi.clearAllMocks()
    ctl.license = false
    ctl.portal = false
    ctl.fields = []
    mockAccess.mockImplementation((f) => f)
    mockBulkUpdateApi.mockResolvedValue({ failed: [] })
  })
  afterEach(() => {
    wrappers.splice(0).forEach((w) => w.unmount())
    expect(errors).toEqual([])
  })

  it('opens through the exposed open() and closes on cancel', async () => {
    const wrapper = mountUpdate()
    expect(drawer(wrapper).vm.$attrs.open).toBe(false)
    wrapper.vm.open()
    await flushPromises()
    expect(drawer(wrapper).vm.$attrs.open).toBe(true)
    drawer(wrapper).vm.$emit('cancel')
    await flushPromises()
    expect(drawer(wrapper).vm.$attrs.open).toBe(false)
  })

  it.each([
    [[1], 'project'],
    [[1, 2], 'project'],
  ])('header for %j selected items', (ids) => {
    const text = mountUpdate({ selectedIds: ids }).find('[data-slot="header"]').text()
    expect(text).toContain('edit')
    expect(text).toContain('project')
  })

  it.each([
    ['project', false],
    ['task', true],
  ])('module %s shows the status picker=%s', (moduleName, shown) => {
    const wrapper = mountUpdate({ moduleName })
    const picker = wrapper.findComponent({ name: 'FlotoStatusPicker' })
    expect(picker.exists()).toBe(shown)
    if (shown) expect(picker.attributes('module-name')).toBe('task')
  })

  it.each([
    [true, 'FlotoRequesterPicker', 'FlotoTechnicianPicker'],
    [false, 'FlotoTechnicianPicker', 'FlotoRequesterPicker'],
  ])('licence=%s uses %s for the owner', (license, used, unused) => {
    ctl.license = license
    const wrapper = mountUpdate()
    expect(wrapper.findComponent({ name: used }).exists()).toBe(true)
    expect(wrapper.findComponent({ name: unused }).exists()).toBe(false)
  })

  describe('custom fields', () => {
    it('lists only bulk-editable, non-system fields and clears their required flag', () => {
      ctl.fields = [
        field('a', 'text', { required: true }),
        field('b', 'text', { attributes: { systemManagedField: true } }),
        field('c', 'file'),
      ]
      const wrapper = mountUpdate()
      const list = wrapper.findComponent({ name: 'FormConsumer' }).props('formFields')
      expect(list.map((f) => f.id)).toEqual(['a'])
      expect(list[0].required).toBe(false)
      expect(wrapper.find('h5').text()).toBe('custom_field')
    })

    it('hides the section when no field qualifies', () => {
      ctl.fields = [field('c', 'file')]
      const wrapper = mountUpdate()
      expect(wrapper.findComponent({ name: 'FormConsumer' }).exists()).toBe(false)
      expect(wrapper.find('h5').exists()).toBe(false)
    })

    it('on the portal keeps portal fields and applies requester access for the current user', () => {
      ctl.portal = true
      ctl.fields = [field('a', 'text', { useOnPortal: true }), field('b', 'text')]
      mockAccess.mockImplementation((f) => f.slice(0, 1))
      const wrapper = mountUpdate()
      expect(mockAccess).toHaveBeenCalledWith([expect.objectContaining({ id: 'a' })], { id: 77 })
      expect(
        wrapper
          .findComponent({ name: 'FormConsumer' })
          .props('formFields')
          .map((f) => f.id)
      ).toEqual(['a'])
    })
  })

  describe('submit', () => {
    const submit = async (wrapper) => {
      await wrapper.find('#update-btn').trigger('click')
      await flushPromises()
    }

    it('sends only the fields that were set, plus the defaults', async () => {
      const wrapper = mountUpdate({ selectedIds: [4, 5] })
      await emitModel(wrapper, 'FlotoPriorityPicker', 3)
      await emitModel(wrapper, 'FlotoProjectTypePicker', 9)
      await submit(wrapper)
      expect(mockBulkUpdateApi).toHaveBeenCalledWith([4, 5], {
        append: true,
        fileAttachments: [],
        tags: [],
        priorityId: 3,
        projectTypeId: 9,
        fieldValueDetails: {},
      })
      expect(wrapper.emitted('done')).toHaveLength(1)
      expect(drawer(wrapper).vm.$attrs.open).toBe(false)
    })

    it('keeps a falsy-but-meaningful 0 and drops empty custom values', async () => {
      ctl.fields = [field('a', 'text')]
      const wrapper = mountUpdate()
      await emitModel(wrapper, 'FlotoLocationPicker', 0)
      await emitModel(wrapper, 'FormConsumer', { a: 'x', b: '', c: null })
      await submit(wrapper)
      const [, payload] = mockBulkUpdateApi.mock.calls[0]
      expect(payload.locationId).toBe(0)
      expect(payload.fieldValueDetails).toEqual({ a: 'x' })
    })

    it('sets tags from the picker and removes the key when it is cleared', async () => {
      const wrapper = mountUpdate()
      await emitModel(wrapper, 'FlotoTagsPicker', ['a', 'b'])
      await submit(wrapper)
      expect(mockBulkUpdateApi.mock.calls[0][1].tags).toEqual(['a', 'b'])

      await emitModel(wrapper, 'FlotoTagsPicker', [])
      await submit(wrapper)
      expect(mockBulkUpdateApi.mock.calls[1][1]).not.toHaveProperty('tags')
    })

    it('reports failed items and still closes', async () => {
      mockBulkUpdateApi.mockResolvedValue({ failed: [{ id: 2 }] })
      const wrapper = mountUpdate()
      await submit(wrapper)
      expect(wrapper.emitted('bulk-update-error')[0][0]).toEqual([{ id: 2 }])
      expect(wrapper.emitted('done')).toHaveLength(1)
    })

    it('stays open and does not emit done when the request fails', async () => {
      const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
      mockBulkUpdateApi.mockRejectedValue(new Error('nope'))
      const wrapper = mountUpdate()
      wrapper.vm.open()
      await submit(wrapper)
      expect(wrapper.emitted('done')).toBeUndefined()
      expect(drawer(wrapper).vm.$attrs.open).toBe(true)
      spy.mockRestore()
    })

    it('the drawer submit event runs the same update', async () => {
      const wrapper = mountUpdate()
      drawer(wrapper).vm.$emit('submit')
      await flushPromises()
      expect(mockBulkUpdateApi).toHaveBeenCalledTimes(1)
    })
  })
})
