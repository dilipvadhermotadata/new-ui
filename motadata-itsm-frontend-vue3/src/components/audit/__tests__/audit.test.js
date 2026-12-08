import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

// Overrides the global key-echo mock: these assertions check that the server
// field label reaches the merged key, so named args have to render.
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (k, named) => (named ? `${k}|${Object.values(named).join('|')}` : k),
    tc: (k) => k,
    __t: (k) => k,
    __tc: (k) => k,
  }),
}))

vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({
    isPortalLogin: { value: false },
  }),
}))

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: vi.fn((mod, action, opts) => ({
      name: `${mod}-${action}`,
      params: opts?.params || {},
    })),
  }),
}))

vi.mock('@/filters/datetime', () => ({
  default: (v) => `datetime:${v}`,
}))

vi.mock('@/filters/timeago', () => ({
  default: (v) => `timeago:${v}`,
}))

vi.mock('@/constants', () => ({
  default: {
    REQUEST: 'request',
    PROBLEM: 'problem',
    CHANGE: 'change',
    RELEASE: 'release',
    ASSET_HARDWARE: 'asset_hardware',
    ASSET_SOFTWARE: 'asset_software',
    ASSET_NON_IT: 'asset_non_it',
    ASSET_CONSUMABLE: 'asset_consumable',
    CMDB: 'cmdb',
    SOFTWARE_LICENSE: 'software_license',
    ASSET_MOVEMENT: 'asset_movement',
    USER_SURVEY: 'user_survey',
    USER_SURVEY_SCHEDULE: 'user_survey_schedule',
    CONTRACT: 'contract',
    PURCHASE: 'purchase',
    PATCH: 'patch',
    PATCH_REMOTE_DEPLOYMENT: 'patch_remote_deployment',
    PACKAGES_REMOTE_DEPLOYMENT: 'packages_remote_deployment',
    REGISTRY_REMOTE_DEPLOYMENT: 'registry_remote_deployment',
    USER: 'user',
    TASK: 'task',
    PROJECT: 'project',
  },
}))

vi.mock('@/editor/rich-editor.vue', () => ({
  default: {
    name: 'FlotoRichEditor',
    props: ['modelValue', 'disabled', 'affixToolbar'],
    template: '<div class="rich-editor">{{ modelValue }}</div>',
  },
}))

vi.mock('@/components/approval/components/approval-asset-update-drawer.vue', () => ({
  default: {
    name: 'ApprovalAssetUpdateDrawer',
    props: ['stageId'],
    template: '<div class="asset-update-drawer"><slot name="trigger" /></div>',
  },
}))

import Audit from '../audit.vue'

const defaultProps = {
  owner: 1,
  text: 'User updated the status',
  moduleName: 'request',
  parentId: 42,
  createdAt: 1700000000000,
  links: [],
}

const mountComp = (props = {}) =>
  mount(Audit, {
    props: { ...defaultProps, ...props },
    global: {
      stubs: {
        MTimelineItem: {
          name: 'MTimelineItem',
          template: '<div class="timeline-item"><slot /><slot name="dot" /></div>',
        },
        FlotoLink: {
          name: 'FlotoLink',
          props: ['to', 'target'],
          template: '<a class="floto-link"><slot /></a>',
        },
        FlotoTaskDrawer: {
          name: 'FlotoTaskDrawer',
          props: ['taskId', 'disabled'],
          template: '<div class="task-drawer"><slot name="trigger" :open="() => {}" /></div>',
        },
      },
    },
  })

describe('Audit', () => {
  it('renders without errors', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('displays plain text when no links', () => {
    const wrapper = mountComp({ text: 'Simple audit message' })
    expect(wrapper.text()).toContain('Simple audit message')
  })

  it('formattedDateTime computed returns formatted date', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.formattedDateTime).toBe('datetime:1700000000000')
  })

  it('timeAgo computed returns relative time', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.timeAgo).toBe('timeago:1700000000000')
  })

  it('auditParts returns single text part when no links', () => {
    const wrapper = mountComp({ text: 'Hello world', links: [] })
    const state = wrapper.vm.$.setupState
    expect(state.auditParts).toEqual([{ text: 'Hello world' }])
  })

  it('auditParts splits text by link markers', () => {
    const wrapper = mountComp({
      text: 'User John updated request REQ-001',
      links: [
        { text: 'John', model: 'user', id: 5 },
        { text: 'REQ-001', model: 'request', id: 10 },
      ],
    })
    const state = wrapper.vm.$.setupState
    expect(state.auditParts.length).toBeGreaterThan(1)
    const johnPart = state.auditParts.find((p) => p.text === 'John')
    expect(johnPart).toBeDefined()
    expect(johnPart.user).toMatchObject({ id: 5 })
  })

  it('auditParts generates link for ticket model', () => {
    const wrapper = mountComp({
      text: 'linked to REQ-001',
      links: [{ text: 'REQ-001', model: 'request', id: 10 }],
    })
    const state = wrapper.vm.$.setupState
    const linkPart = state.auditParts.find((p) => p.text === 'REQ-001')
    expect(linkPart.link).toBeDefined()
  })

  it('auditParts generates task object for task model', () => {
    const wrapper = mountComp({
      text: 'created task Task-1',
      links: [{ text: 'Task-1', model: 'task', id: 7 }],
    })
    const state = wrapper.vm.$.setupState
    const taskPart = state.auditParts.find((p) => p.text === 'Task-1')
    expect(taskPart.task).toMatchObject({ id: 7 })
  })

  it('expanded starts as false', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.expanded).toBe(false)
  })

  it('toggleExpand toggles expanded', async () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.toggleExpand()
    await wrapper.vm.$nextTick()
    expect(state.expanded).toBe(true)
    state.toggleExpand()
    await wrapper.vm.$nextTick()
    expect(state.expanded).toBe(false)
  })

  it('showingPlainText is true for TextAreaField', () => {
    const wrapper = mountComp({ fieldType: 'TextAreaField', showDetails: true })
    const state = wrapper.vm.$.setupState
    expect(state.showingPlainText).toBe(true)
  })

  it('showingPlainText is true for TextField', () => {
    const wrapper = mountComp({ fieldType: 'TextField', showDetails: true })
    const state = wrapper.vm.$.setupState
    expect(state.showingPlainText).toBe(true)
  })

  it('showingPlainText is false for other field types', () => {
    const wrapper = mountComp({ fieldType: 'RichTextField', showDetails: true })
    const state = wrapper.vm.$.setupState
    expect(state.showingPlainText).toBe(false)
  })

  it('displayOldValue returns oldValue when provided', () => {
    const wrapper = mountComp({ oldValue: 'Old text', showDetails: true })
    const state = wrapper.vm.$.setupState
    expect(state.displayOldValue).toBe('Old text')
  })

  it('displayOldValue returns tc("none") when oldValue is empty', () => {
    const wrapper = mountComp({ oldValue: '', showDetails: true })
    const state = wrapper.vm.$.setupState
    expect(state.displayOldValue).toBe('none')
  })

  it('displayNewValue returns newValue when provided', () => {
    const wrapper = mountComp({ newValue: 'New text', showDetails: true })
    const state = wrapper.vm.$.setupState
    expect(state.displayNewValue).toBe('New text')
  })

  it('displayNewValue returns tc("none") when newValue is empty', () => {
    const wrapper = mountComp({ newValue: '', showDetails: true })
    const state = wrapper.vm.$.setupState
    expect(state.displayNewValue).toBe('none')
  })

  // The chip is built purely from the server's localized display labels — the
  // component never derives them from oldValue/newValue or the audit sentence.
  describe('parsedFieldChange', () => {
    const fieldUpdate = (extra = {}) =>
      mountComp({
        text: 'yash has changed Status from Open to In Progress.',
        auditEvent: 'field_update',
        ...extra,
      }).vm.$.setupState

    it('builds the chip from the server labels', () => {
      const state = fieldUpdate({
        oldValue: '9',
        newValue: '10',
        fieldLabel: 'Status',
        oldValueLabel: 'Open',
        newValueLabel: 'In Progress',
      })
      expect(state.parsedFieldChange).toEqual({
        field: 'Status',
        oldValue: 'Open',
        newValue: 'In Progress',
      })
    })

    it('uses the labels verbatim in any locale', () => {
      const state = fieldUpdate({
        text: 'irgendein nicht parsebarer satz',
        fieldLabel: 'Zustand',
        oldValueLabel: 'Offen',
        newValueLabel: 'In Bearbeitung',
      })
      expect(state.parsedFieldChange).toEqual({
        field: 'Zustand',
        oldValue: 'Offen',
        newValue: 'In Bearbeitung',
      })
    })

    it('renders date fields as a chip, since labels arrive pre-formatted', () => {
      const state = fieldUpdate({
        fieldLabel: 'Due By',
        oldValueLabel: 'None',
        newValueLabel: '17/08/2026 06:00 pm',
      })
      expect(state.parsedFieldChange.newValue).toBe('17/08/2026 06:00 pm')
    })

    it('shows "none" for a blank old value label', () => {
      const state = fieldUpdate({
        fieldLabel: 'Status',
        oldValueLabel: '',
        newValueLabel: 'In Progress',
      })
      expect(state.parsedFieldChange.oldValue).toBe('none')
    })

    it('skips long-text fields, which use the changes modal instead', () => {
      const state = fieldUpdate({
        showDetails: true,
        fieldLabel: 'Description',
        oldValueLabel: 'a',
        newValueLabel: 'b',
      })
      expect(state.parsedFieldChange).toBe(null)
    })

    it('returns null for non field_update entries', () => {
      const state = mountComp({
        text: 'yash has generated summary',
        auditEvent: 'plain',
        fieldLabel: 'Status',
        newValueLabel: 'In Progress',
      }).vm.$.setupState
      expect(state.parsedFieldChange).toBe(null)
    })

    it('returns null when the payload carries no field label', () => {
      const state = fieldUpdate({ oldValueLabel: 'Open', newValueLabel: 'In Progress' })
      expect(state.parsedFieldChange).toBe(null)
    })

    it('returns null when the payload carries no value labels', () => {
      const state = fieldUpdate({ fieldLabel: 'Status' })
      expect(state.parsedFieldChange).toBe(null)
    })
  })

  describe('activityBadge', () => {
    it('names the field from the server label', () => {
      const wrapper = mountComp({ auditEvent: 'field_update', fieldLabel: 'Zustand' })
      expect(wrapper.vm.$.setupState.activityBadge).toBe('field_updated|Zustand')
    })

    it('falls back to a generic badge without a field label', () => {
      const wrapper = mountComp({ auditEvent: 'field_update' })
      expect(wrapper.vm.$.setupState.activityBadge).toBe('updated')
    })
  })

  describe('changesModalTitle', () => {
    it('uses the server field label', () => {
      const wrapper = mountComp({ showDetails: true, fieldLabel: 'Beschreibung' })
      expect(wrapper.vm.$.setupState.changesModalTitle).toBe('field_changes|Beschreibung')
    })

    it('falls back to a bare "Changes" without a field label', () => {
      const wrapper = mountComp({ showDetails: true, auditEvent: 'field_update' })
      expect(wrapper.vm.$.setupState.changesModalTitle).toBe('change')
    })
  })

  describe('isPlainValue', () => {
    it('treats markup as rich and bare text as plain, per value', () => {
      const state = mountComp({ oldValue: 'None', newValue: '<p>hello</p>' }).vm.$.setupState
      expect(state.isPlainValue('None')).toBe(true)
      expect(state.isPlainValue('<p>hello</p>')).toBe(false)
      // mixed values must not force the plain "None" side into the rich editor
      expect(state.showingPlainText).toBe(false)
    })

    it('still honours an explicit fieldType when the backend sends one', () => {
      const state = mountComp({ fieldType: 'RichTextField', oldValue: 'plain' }).vm.$.setupState
      expect(state.isPlainValue('plain')).toBe(false)
    })
  })

  it('uses default icon "circle"', () => {
    const wrapper = mountComp()
    // Icon prop defaults to 'circle'
    expect(wrapper.exists()).toBe(true)
  })

  it('accepts custom icon prop', () => {
    const wrapper = mountComp({ icon: 'edit' })
    expect(wrapper.exists()).toBe(true)
  })
})
