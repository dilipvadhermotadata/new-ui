import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { emitModel } from '@tests/helpers/emit-model'

const { ctl, spies, Drawer } = await vi.hoisted(async () => {
  const { defineComponent, h, ref } = await import('vue')
  const { vi } = await import('vitest')
  const ctl = {
    hidden: ref([]),
    fields: [],
    msp: ref(false),
    noteFields: [],
    noteQualified: false,
  }
  const spies = {
    bulk: vi.fn(),
    qualified: vi.fn(),
  }
  const Drawer = defineComponent({
    name: 'FlotoDrawerForm',
    props: ['open'],
    emits: ['submit', 'cancel'],
    setup(_, { slots, emit }) {
      return () =>
        h('div', { class: 'drawer', 'data-open': String(_.open) }, [
          h('header', slots.header?.()),
          h('main', slots.default?.()),
          h(
            'footer',
            slots.actions?.({ hide: () => emit('cancel'), submit: () => emit('submit') })
          ),
        ])
    },
  })
  return { ctl, spies, Drawer }
})

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k, n) => (n ? `${k}:${n}` : k) }),
}))
vi.mock('@/state/status/helpers', () => ({ useStatusComputed: () => ({}) }))
vi.mock('@/state/form/helpers', () => ({
  useFormComputed: () => ({
    requestHiddenFields: ctl.hidden,
    problemHiddenFields: ctl.hidden,
    changeHiddenFields: ctl.hidden,
    requestFields: () => ctl.fields,
    problemFields: () => ctl.fields,
    changeFields: () => ctl.fields,
  }),
}))
vi.mock('@/state/msp-config/helpers', () => ({
  useMspConfigComputed: () => ({ enableMsp: ctl.msp }),
}))
vi.mock('@/state/custom-rules/helpers', () => ({
  useCustomRulesComputed: () => ({
    getFields: () => ctl.noteFields,
    getQualifiedFields: () => ({ q: 1 }),
  }),
}))
vi.mock('../../../ticket-api', () => ({ bulkUpdateApi: (...a) => spies.bulk(...a) }))
vi.mock('../../../helpers/check-required-note-field', () => ({
  handleCheckRequiredNoteQualified: (...a) => {
    spies.qualified(...a)
    return ctl.noteQualified
  },
}))
vi.mock('@/components/note-rules/note-rules-form.vue', () => ({
  default: { name: 'NoteRuleForm', template: '<div class="note-form" />' },
}))
vi.mock('@/components/data-picker/company-picker.vue', () => ({
  default: { name: 'CompanyPicker', template: '<div class="company" />' },
}))
vi.mock('@/components/form-consumer.vue', () => ({
  default: { name: 'FormConsumer', props: ['formFields'], template: '<div class="fc" />' },
}))

import Update from '../../../components/action-menu-items/update.vue'

const wrappers = []
const mountUpdate = (props = {}) => {
  const w = mount(Update, {
    props: { selectedIds: [1, 2], moduleName: 'request', ...props },
    global: { stubs: { FlotoDrawerForm: Drawer } },
  })
  wrappers.push(w)
  return w
}

describe('Update bulk action behaviour', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    ctl.hidden.value = []
    ctl.fields = []
    ctl.msp.value = false
    ctl.noteFields = []
    ctl.noteQualified = false
    spies.bulk.mockReset().mockResolvedValue({ failed: [] })
    spies.qualified.mockClear()
  })
  afterEach(() => {
    wrappers.splice(0).forEach((w) => w.unmount())
    vi.useRealTimers()
  })

  describe('drawer lifecycle', () => {
    it('trigger action is not wired up; open() shows the drawer and cancel closes it', async () => {
      const w = mountUpdate()
      expect(w.find('.drawer').attributes('data-open')).toBe('false')
      w.vm.open()
      await flushPromises()
      expect(w.find('.drawer').attributes('data-open')).toBe('true')
      await w.find('#cancel-btn').trigger('click')
      expect(w.find('.drawer').attributes('data-open')).toBe('false')
    })

    it('triggerAction emits trigger now and opens the drawer after the delay', async () => {
      const w = mountUpdate()
      w.vm.$.setupState.triggerAction()
      expect(w.emitted('trigger')).toHaveLength(1)
      expect(w.find('.drawer').attributes('data-open')).toBe('false')
      vi.advanceTimersByTime(400)
      await flushPromises()
      expect(w.find('.drawer').attributes('data-open')).toBe('true')
    })

    it('header pluralises with several ids', () => {
      expect(
        mountUpdate({ selectedIds: [1, 2] })
          .find('header')
          .text()
      ).toBe('edit request:2')
      expect(
        mountUpdate({ selectedIds: [1] })
          .find('header')
          .text()
      ).toBe('edit request')
    })
  })

  describe('field visibility', () => {
    it('shows status for request but not for change or release', () => {
      expect(mountUpdate().html()).toContain('status-id-picker')
      expect(mountUpdate({ moduleName: 'change' }).html()).not.toContain('status-id-picker')
      ctl.hidden.value = ['statusId']
      expect(mountUpdate().html()).not.toContain('status-id-picker')
    })

    it.each([
      ['technicianId', 'technician-id-picker'],
      ['groupId', 'group-id-picker'],
      ['urgencyId', 'urgency-id-picker'],
      ['priorityId', 'priority-id-picker'],
      ['impactId', 'impact-id-picker'],
      ['categoryId', 'category-id-picker'],
      ['locationId', 'location-id-picker'],
      ['sourceId', 'source-id-picker'],
      ['departmentId', 'department-id-picker'],
      ['requesterId', 'requester-id-picker'],
      ['fileAttachments', 'file-attachments-input'],
    ])('hides %s when listed as hidden', (field, id) => {
      expect(mountUpdate().html()).toContain(id)
      ctl.hidden.value = [field]
      expect(mountUpdate().html()).not.toContain(id)
    })

    it('tags picker follows the hidden list', () => {
      expect(mountUpdate().html()).toContain('tags-picker')
      ctl.hidden.value = ['tags']
      expect(mountUpdate().html()).not.toContain('tags-picker')
    })

    it('company only with MSP enabled and not hidden', () => {
      expect(mountUpdate().find('.company').exists()).toBe(false)
      ctl.msp.value = true
      expect(mountUpdate().find('.company').exists()).toBe(true)
      ctl.hidden.value = ['companyId']
      expect(mountUpdate().find('.company').exists()).toBe(false)
    })

    it('source is request-only', () => {
      expect(mountUpdate({ moduleName: 'problem' }).html()).not.toContain('source-id-picker')
    })

    it('problem-only pickers appear for problems and respect hidden', () => {
      const ids = ['known-error-picker', 'nature-of-problem-picker', 'business-service-id-picker']
      const html = mountUpdate({ moduleName: 'problem' }).html()
      ids.forEach((id) => expect(html).toContain(id))
      expect(mountUpdate().html()).not.toContain('known-error-picker')
      ctl.hidden.value = ['knownError', 'natureOfProblem', 'businessServiceId']
      const hidden = mountUpdate({ moduleName: 'problem' }).html()
      ids.forEach((id) => expect(hidden).not.toContain(id))
    })
  })

  describe('custom fields', () => {
    it('lists only supported, non system-managed fields, made optional', () => {
      ctl.fields = [
        { type: 'text', name: 'a', required: true, attributes: { systemManagedField: false } },
        { type: 'text', name: 'b', attributes: { systemManagedField: true } },
        { type: 'text', name: 'c' },
        { type: 'unsupported', name: 'd' },
      ]
      const w = mountUpdate()
      const fields = w.findComponent({ name: 'FormConsumer' }).props('formFields')
      expect(fields.map((f) => f.name)).toEqual(['a', 'c'])
      expect(fields.every((f) => f.required === false)).toBe(true)
      expect(w.text()).toContain('custom_field')
    })

    it('renders no custom section when none qualify', () => {
      const w = mountUpdate()
      expect(w.findComponent({ name: 'FormConsumer' }).exists()).toBe(false)
      expect(w.text()).not.toContain('custom_field')
    })
  })

  describe('picker v-model closures', () => {
    const payload = async (w) => {
      await w.find('#update-btn').trigger('click')
      await flushPromises()
      return spies.bulk.mock.calls.at(-1)[2]
    }

    it.each([
      ['FlotoStatusPicker', 'statusId', 5],
      ['FlotoTechnicianPicker', 'technicianId', 6],
      ['FlotoTechnicianGroupPicker', 'groupId', 7],
      ['FlotoUrgencyPicker', 'urgencyId', 8],
      ['FlotoPriorityPicker', 'priorityId', 9],
      ['FlotoImpactPicker', 'impactId', 10],
      ['FlotoCategoryPicker', 'categoryId', 11],
      ['FlotoLocationPicker', 'locationId', 12],
      ['FlotoSourcePicker', 'sourceId', 13],
      ['FlotoDepartmentPicker', 'departmentId', 14],
      ['FlotoRequesterPicker', 'requesterId', 15],
      ['FlotoBusinessServicePicker', 'businessServiceId', 16],
    ])('%s writes %s into the payload', async (component, key, value) => {
      const w = mountUpdate({ moduleName: key === 'businessServiceId' ? 'problem' : 'request' })
      await emitModel(w, component, value)
      expect(await payload(w)).toMatchObject({ [key]: value })
    })

    it('company picker writes companyId when MSP is on', async () => {
      ctl.msp.value = true
      const w = mountUpdate()
      await emitModel(w, 'CompanyPicker', 3)
      expect(await payload(w)).toMatchObject({ companyId: 3 })
    })

    it('problem dropdowns keep false and drop empty values', async () => {
      const w = mountUpdate({ moduleName: 'problem' })
      await emitModel(w, 'FlotoDropdownPicker', false, { index: 0 })
      await emitModel(w, 'FlotoDropdownPicker', 'reactive', { index: 1 })
      expect(await payload(w)).toMatchObject({ knownError: false, natureOfProblem: 'reactive' })
      await emitModel(w, 'FlotoDropdownPicker', '', { index: 1 })
      expect(await payload(w)).not.toHaveProperty('natureOfProblem')
    })

    it('an emptied picker removes its key, zero is kept', async () => {
      const w = mountUpdate()
      await emitModel(w, 'FlotoPriorityPicker', 4)
      await emitModel(w, 'FlotoPriorityPicker', undefined)
      expect(await payload(w)).not.toHaveProperty('priorityId')
      await emitModel(w, 'FlotoTechnicianPicker', 0)
      expect(await payload(w)).toMatchObject({ technicianId: 0 })
    })

    it('attachments and tags are cleared when the list is empty', async () => {
      const w = mountUpdate()
      await emitModel(w, 'FlotoAttachment', [{ id: 1 }])
      await emitModel(w, 'FlotoTagsPicker', ['t'])
      expect(await payload(w)).toMatchObject({ fileAttachments: [{ id: 1 }], tags: ['t'] })
      await emitModel(w, 'FlotoAttachment', [])
      await emitModel(w, 'FlotoTagsPicker', [])
      const data = await payload(w)
      expect(data).not.toHaveProperty('fileAttachments')
      expect(data).not.toHaveProperty('tags')
    })

    it('pickers receive the current values back', async () => {
      const w = mountUpdate()
      await emitModel(w, 'FlotoTechnicianGroupPicker', 7)
      expect(w.findComponent({ name: 'FlotoTechnicianPicker' }).attributes('group-id')).toBe('7')
    })
  })

  describe('submit', () => {
    it('sends ids and data, flattens the note, drops empty custom values and closes on success', async () => {
      ctl.fields = [{ type: 'text', name: 'a' }]
      const w = mountUpdate()
      w.vm.open()
      await emitModel(w, 'FlotoPriorityPicker', 4)
      await emitModel(w, 'FormConsumer', { f1: 'v', f2: '', f3: null })
      spies.bulk.mockResolvedValue({ failed: [9] })
      await w.find('#update-btn').trigger('click')
      await flushPromises()
      const [module, ids, data] = spies.bulk.mock.calls[0]
      expect([module, ids]).toEqual(['request', [1, 2]])
      expect(data).toMatchObject({ priorityId: 4, append: true, fieldValueDetails: { f1: 'v' } })
      expect(data.note).toBeUndefined()
      expect(w.emitted('bulk-update-error')[0]).toEqual([[9]])
      expect(w.emitted('done')).toHaveLength(1)
      expect(w.find('.drawer').attributes('data-open')).toBe('false')
    })

    it('reports an empty failure list when the response has none', async () => {
      spies.bulk.mockResolvedValue({})
      const w = mountUpdate()
      await w.find('#update-btn').trigger('click')
      await flushPromises()
      expect(w.emitted('bulk-update-error')[0]).toEqual([[]])
      expect(w.vm.$.setupState.formData.fieldValueDetails).toBeUndefined()
    })

    it('keeps the drawer open and does not emit done when the request fails', async () => {
      spies.bulk.mockRejectedValue(new Error('x'))
      const w = mountUpdate()
      w.vm.open()
      await w.find('#update-btn').trigger('click')
      await flushPromises()
      expect(w.emitted('done')).toBeUndefined()
      expect(w.vm.$.setupState.processing).toBe(false)
      expect(w.find('.drawer').attributes('data-open')).toBe('true')
    })

    it('submitting through the drawer form event also updates', async () => {
      const w = mountUpdate()
      w.findComponent(Drawer).vm.$emit('submit')
      await flushPromises()
      expect(spies.bulk).toHaveBeenCalledTimes(1)
    })
  })

  describe('required note', () => {
    it('shows the note form only when a note field is edited and the rule qualifies', async () => {
      ctl.noteFields = ['priorityId']
      ctl.noteQualified = true
      const w = mountUpdate()
      expect(w.find('.note-form').exists()).toBe(false)
      await emitModel(w, 'FlotoPriorityPicker', 4)
      expect(w.find('.note-form').exists()).toBe(true)
      expect(spies.qualified).toHaveBeenCalledWith(
        expect.objectContaining({ priorityId: 4 }),
        ['priorityId'],
        { q: 1 },
        'request'
      )
    })

    it('hides it when the rule does not qualify', async () => {
      ctl.noteFields = ['priorityId']
      const w = mountUpdate()
      await emitModel(w, 'FlotoPriorityPicker', 4)
      expect(w.find('.note-form').exists()).toBe(false)
    })

    it('merges the note fields into the submitted payload', async () => {
      ctl.noteFields = ['priorityId']
      ctl.noteQualified = true
      const w = mountUpdate()
      await emitModel(w, 'FlotoPriorityPicker', 4)
      await emitModel(w, 'NoteRuleForm', { noteText: 'why' })
      await w.find('#update-btn').trigger('click')
      await flushPromises()
      expect(spies.bulk.mock.calls[0][2]).toMatchObject({ priorityId: 4, noteText: 'why' })
    })
  })
})
