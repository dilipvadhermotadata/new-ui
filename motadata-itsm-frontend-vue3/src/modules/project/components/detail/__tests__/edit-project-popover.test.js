import { describe, it, expect, vi } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

import EditProjectPopover from '../edit-project-popover.vue'

const baseResource = {
  id: 4,
  name: 'PRJ-4',
  displayName: 'demo',
  description: '<p>scope</p>',
  startDate: 100,
  endDate: 200,
  fileAttachments: [{ refFileName: 'a.pdf' }],
  // Never editable here — must not survive the pick.
  projectStatus: 'open',
  fieldValueDetails: { cf1: 'a', cf2: 'b' },
}

function mountPopover(props = {}) {
  return shallowMount(EditProjectPopover, {
    props: {
      open: false,
      resource: baseResource,
      updateApi: vi.fn().mockResolvedValue({}),
      availableFields: ['fileAttachments'],
      ...props,
    },
  })
}

const state = (wrapper) => wrapper.vm.$.setupState

// Renders #system with every label matching, so v-if gating is all that hides a field.
const systemStubs = {
  DetailEditPopover: {
    name: 'DetailEditPopover',
    template: `<div><slot name="system" :matches="() => true" /></div>`,
  },
  FlotoFormItem: {
    props: ['label'],
    template: '<i class="fi" :data-label="label" /><slot />',
  },
}
const renderedLabels = (wrapper) => wrapper.findAll('.fi').map((w) => w.attributes('data-label'))

describe('EditProjectPopover — form snapshot', () => {
  it('copies only the editable fields off the resource on open', async () => {
    const wrapper = mountPopover()
    expect(state(wrapper).formData).toEqual({})
    await wrapper.setProps({ open: true })
    expect(state(wrapper).formData).toEqual({
      displayName: 'demo',
      description: '<p>scope</p>',
      startDate: 100,
      endDate: 200,
      fileAttachments: [{ refFileName: 'a.pdf' }],
    })
  })

  it('re-snapshots on every open, so a cancelled edit leaves nothing behind', async () => {
    const wrapper = mountPopover()
    await wrapper.setProps({ open: true })
    state(wrapper).formData.displayName = 'half-typed'
    await wrapper.setProps({ open: false })
    await wrapper.setProps({ open: true })
    expect(state(wrapper).formData.displayName).toBe('demo')
  })
})

describe('EditProjectPopover — field gating', () => {
  it('shows every system field the old drawer edited', () => {
    const w = shallowMount(EditProjectPopover, {
      props: { resource: baseResource, updateApi: vi.fn(), availableFields: ['fileAttachments'] },
      global: { stubs: systemStubs },
    })
    expect(renderedLabels(w)).toEqual([
      'name',
      'description',
      'project_start_date',
      'project_end_date',
      'attachment',
    ])
    expect(state(w).systemLabels).toHaveLength(5)
  })

  it('drops fields the portal requester may not edit, and attachments off the form', () => {
    const w = shallowMount(EditProjectPopover, {
      props: {
        resource: baseResource,
        updateApi: vi.fn(),
        availableFields: [],
        disabledFields: ['description', 'startDate'],
      },
      global: { stubs: systemStubs },
    })
    expect(renderedLabels(w)).toEqual(['name', 'project_end_date'])
    expect(state(w).systemLabels).toEqual(['name', 'project_end_date'])
  })

  it('locks the schedule once planning starts', () => {
    expect(state(mountPopover()).isScheduleLocked).toBe(false)
    for (const projectStatus of ['planning', 'implementation']) {
      const wrapper = mountPopover({ resource: { ...baseResource, projectStatus } })
      expect(state(wrapper).isScheduleLocked).toBe(true)
    }
  })
})

describe('EditProjectPopover — save', () => {
  it('skips the request when nothing changed', async () => {
    const updateApi = vi.fn()
    const wrapper = mountPopover({ updateApi })
    await wrapper.setProps({ open: true })
    await state(wrapper).save(null)
    expect(updateApi).not.toHaveBeenCalled()
  })

  it('sends only the system fields when the custom fields were untouched', async () => {
    const updateApi = vi.fn().mockResolvedValue({})
    const wrapper = mountPopover({ updateApi })
    await wrapper.setProps({ open: true })
    state(wrapper).formData.displayName = 'renamed'
    await state(wrapper).save(null)
    expect(updateApi).toHaveBeenCalledWith(expect.objectContaining({ displayName: 'renamed' }))
    expect(updateApi.mock.calls[0][0]).not.toHaveProperty('fieldValueDetails')
  })

  it('merges the form with only the changed custom fields, in one update', async () => {
    const updateApi = vi.fn().mockResolvedValue({})
    const wrapper = mountPopover({ updateApi })
    await wrapper.setProps({ open: true })
    await state(wrapper).save({ cf1: 'a', cf2: 'changed' })
    expect(updateApi).toHaveBeenCalledTimes(1)
    const payload = updateApi.mock.calls[0][0]
    expect(payload).toMatchObject({
      displayName: 'demo',
      cf2: 'changed',
      fieldValueDetails: { cf1: 'a', cf2: 'b' },
    })
    expect(payload).not.toHaveProperty('cf1')
  })
})
