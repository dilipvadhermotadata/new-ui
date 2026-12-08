import { describe, it, expect, vi, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'

const authState = vi.hoisted(() => ({ portal: false }))
const getModuleRoute = vi.hoisted(() => vi.fn((mod, action, opts) => ({ mod, action, ...opts })))

vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({
    isPortalLogin: {
      get value() {
        return authState.portal
      },
    },
  }),
}))

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({ getModuleRoute }),
}))

vi.mock('@/filters/datetime', () => ({ default: (v) => `datetime:${v}` }))
vi.mock('@/filters/timeago', () => ({ default: (v) => `timeago:${v}` }))

vi.mock('@/components/approval/components/approval-asset-update-drawer.vue', () => ({
  default: { name: 'ApprovalAssetUpdateDrawer', props: ['stageId'], template: '<div />' },
}))

import Audit from '../audit.vue'

const wrappers = []
const mountAudit = (props = {}) => {
  const w = mount(Audit, {
    props: {
      owner: 1,
      text: 'plain',
      moduleName: 'request',
      parentId: 1,
      createdAt: 1700000000000,
      ...props,
    },
    global: {
      stubs: {
        MTimelineItem: { template: '<div><slot /><slot name="dot" /></div>' },
        FlotoUserDrawer: { name: 'FlotoUserDrawer', props: ['userId', 'user'], template: '<i />' },
        FlotoLink: { name: 'FlotoLink', props: ['to'], template: '<a><slot /></a>' },
        FlotoAnchorLink: { name: 'FlotoAnchorLink', template: '<a><slot /></a>' },
        FlotoTaskDrawer: { name: 'FlotoTaskDrawer', props: ['taskId'], template: '<i />' },
        FlotoRichEditor: { name: 'FlotoRichEditor', props: ['modelValue'], template: '<i />' },
        MModal: { name: 'MModal', props: ['open'], template: '<div><slot /></div>' },
      },
    },
  })
  wrappers.push(w)
  return w
}
const partFor = (w, text) => w.vm.$.setupState.auditParts.find((p) => p.text === text)

afterEach(() => {
  wrappers.splice(0).forEach((w) => w.unmount())
  authState.portal = false
  getModuleRoute.mockReset()
  getModuleRoute.mockImplementation((mod, action, opts) => ({ mod, action, ...opts }))
})

describe('Audit link resolution', () => {
  it.each([
    ['request', 'ticket', 'view', { id: 9, ticketType: 'request' }],
    ['asset_hardware', 'asset', 'view', { id: 9, assetType: 'asset_hardware' }],
    ['cmdb', 'cmdb', 'view', { id: 9, ciType: 'cmdb' }],
    ['software_license', 'software-license', 'view', { id: 9 }],
    ['asset_movement', 'asset-management', 'movement-view', { id: 9 }],
    ['user_survey', 'user-survey', 'view', { id: 9 }],
    ['user_survey_schedule', 'user-survey', 'edit-schedule-survey', { id: 9 }],
    ['contract', 'contract', 'view', { id: 9 }],
    ['purchase', 'purchase', 'view', { id: 9 }],
    ['patch', 'patch', 'view', { id: 9 }],
    ['project', 'project', 'view', { id: 9 }],
    [
      'patch_remote_deployment',
      'remote-deployment',
      'view',
      { id: 9, configType: 'patch_remote_deployment' },
    ],
  ])('%s links to %s/%s', (model, mod, action, params) => {
    const w = mountAudit({ text: 'see X', links: [{ text: 'X', model, id: 9 }] })
    expect(partFor(w, 'X').link).toEqual({ mod, action, params })
    expect(w.findComponent({ name: 'FlotoLink' }).props('to')).toEqual({ mod, action, params })
  })

  it.each([
    ['user', 'user'],
    ['task', 'task'],
    ['maker_checker', 'assetAudit'],
    ['asset_geo_location_history', 'geolocationAudit'],
  ])('%s yields a %s part without a route', (model, key) => {
    const w = mountAudit({ text: 'see X', links: [{ text: 'X', model, id: 9 }] })
    expect(partFor(w, 'X')[key]).toMatchObject({ id: 9, name: 'X' })
    expect(getModuleRoute).not.toHaveBeenCalled()
  })

  it('passes extraData through for geolocation history', () => {
    const w = mountAudit({
      text: 'see X',
      links: [{ text: 'X', model: 'asset_geo_location_history', id: 9, extraData: ['1', '2'] }],
    })
    expect(partFor(w, 'X').geolocationAudit.extraData).toEqual(['1', '2'])
  })

  it('renders request_integration as an external anchor with its href', () => {
    const w = mountAudit({
      text: 'see X',
      links: [{ text: 'X', model: 'request_integration', id: 9, externalLink: 'https://x.io' }],
    })
    expect(partFor(w, 'X').externalLink).toBe('https://x.io')
  })

  it.each(['user_survey', 'user_survey_schedule'])(
    '%s with an external link shows a tooltip instead of a route',
    (model) => {
      const w = mountAudit({
        text: 'see X',
        links: [{ text: 'X', model, id: 9, externalLink: 'https://s.io' }],
      })
      expect(partFor(w, 'X')).toEqual({ text: 'X', tooltip: 'https://s.io' })
      expect(getModuleRoute).not.toHaveBeenCalled()
    }
  )

  it('leaves unknown models as plain text', () => {
    const w = mountAudit({ text: 'see X', links: [{ text: 'X', model: 'nope', id: 9 }] })
    expect(partFor(w, 'X')).toEqual({ text: 'X' })
  })

  it('degrades to plain text when route building throws', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    getModuleRoute.mockImplementation(() => {
      throw new Error('no route')
    })
    const w = mountAudit({ text: 'see X', links: [{ text: 'X', model: 'request', id: 9 }] })
    expect(partFor(w, 'X')).toEqual({ text: 'X' })
    expect(warn).toHaveBeenCalled()
    warn.mockRestore()
  })

  it('never links for portal users', () => {
    authState.portal = true
    const w = mountAudit({ text: 'see X', links: [{ text: 'X', model: 'request', id: 9 }] })
    expect(partFor(w, 'X')).toEqual({ text: 'X' })
    expect(getModuleRoute).not.toHaveBeenCalled()
  })

  it('drops the leading mention of the actor already shown in the header', () => {
    const w = mountAudit({
      owner: 5,
      text: 'John did it',
      links: [{ text: 'John', model: 'user', id: 5 }],
    })
    expect(w.vm.$.setupState.descriptionParts.map((p) => p.text.trim())).toEqual(['did it'])
  })

  it('keeps a leading mention of someone else', () => {
    const w = mountAudit({
      owner: 5,
      text: 'John did it',
      links: [{ text: 'John', model: 'user', id: 6 }],
    })
    expect(w.vm.$.setupState.descriptionParts[0].user.id).toBe(6)
  })
})

describe('Audit header and changes modal', () => {
  it.each([
    ['create', 'created'],
    ['delete', 'deleted'],
    ['approval_created', 'ask_for_approval'],
    ['field_update', 'updated'],
    ['other', ''],
  ])('badge for %s event', (auditEvent, badge) => {
    const w = mountAudit({ auditEvent })
    const el = w.find('.audit-activity-badge')
    expect(el.exists()).toBe(Boolean(badge))
    if (badge) expect(el.text()).toBe(badge)
  })

  it('reflects the field label in the field_update badge', () => {
    const w = mountAudit({ auditEvent: 'field_update', fieldLabel: 'Status' })
    expect(w.find('.audit-activity-badge').text()).toBe('field_updated')
  })

  it.each([
    ['Status', 'field_changes'],
    ['', 'change'],
  ])('modal title for fieldLabel "%s" uses %s', (fieldLabel, key) => {
    const w = mountAudit({ fieldLabel })
    expect(w.vm.$.setupState.changesModalTitle).toBe(key)
  })

  it('shows "View changes" only for long-text entries and opens the modal on click', async () => {
    expect(mountAudit().findAllComponents({ name: 'FlotoAnchorLink' })).toHaveLength(0)
    const w = mountAudit({ showDetails: true })
    expect(w.findComponent({ name: 'MModal' }).props('open')).toBe(false)
    await w.findComponent({ name: 'FlotoAnchorLink' }).trigger('click')
    expect(w.findComponent({ name: 'MModal' }).props('open')).toBe(true)
  })

  it('renders the action slot with a separator', () => {
    const w = mount(Audit, {
      props: { owner: 1, text: 't', moduleName: 'm', parentId: 1, createdAt: 1 },
      slots: { action: '<button class="act">Undo</button>' },
      global: {
        stubs: {
          MTimelineItem: { template: '<div><slot /></div>' },
          FlotoUserDrawer: true,
          FlotoDotSeparator: { name: 'FlotoDotSeparator', template: '<i />' },
        },
      },
    })
    wrappers.push(w)
    expect(w.find('.act').exists()).toBe(true)
    expect(w.findAllComponents({ name: 'FlotoDotSeparator' })).toHaveLength(1)
  })

  it.each([
    ['TextField', '<b>x</b>', true],
    ['TextAreaField', '<b>x</b>', true],
    ['RichTextField', 'x', false],
    ['', '<b>x</b>', false],
    ['', 'x', true],
  ])('fieldType "%s" value %s: plain=%s', (fieldType, value, plain) => {
    const w = mountAudit({ fieldType })
    expect(w.vm.$.setupState.isPlainValue(value)).toBe(plain)
  })

  it('renders markup values in the rich editor and keeps plain ones as text', () => {
    const w = mountAudit({ oldValue: 'None', newValue: '<p>Rich</p>', showDetails: true })
    expect(w.findAllComponents({ name: 'FlotoRichEditor' })).toHaveLength(1)
    expect(w.find('.audit-value-old').text()).toBe('None')
  })

  it('keeps editor models in sync when props change', async () => {
    const w = mountAudit({ oldValue: '<p>a</p>', newValue: '<p>b</p>' })
    await w.setProps({ oldValue: '<p>c</p>', newValue: '<p>d</p>' })
    const editors = w.findAllComponents({ name: 'FlotoRichEditor' })
    expect(editors.map((e) => e.props('modelValue'))).toEqual(['<p>c</p>', '<p>d</p>'])
  })

  describe('wheel scrolling inside the comparison boxes', () => {
    const box = (w) => w.find('.audit-value-old')
    const setScroll = (el, scrollTop, scrollHeight, clientHeight) => {
      Object.defineProperty(el, 'scrollTop', { value: scrollTop, configurable: true })
      Object.defineProperty(el, 'scrollHeight', { value: scrollHeight, configurable: true })
      Object.defineProperty(el, 'clientHeight', { value: clientHeight, configurable: true })
    }
    const wheel = async (w, deltaY) => {
      const ev = new WheelEvent('wheel', { deltaY, bubbles: true, cancelable: true })
      const stop = vi.spyOn(ev, 'stopPropagation')
      box(w).element.dispatchEvent(ev)
      return stop
    }

    it.each([
      ['scrolling down mid-way', 100, 50, 300, 100, true],
      ['scrolling down at the bottom', 100, 200, 300, 100, false],
      ['scrolling up mid-way', -100, 50, 300, 100, true],
      ['scrolling up at the top', -100, 0, 300, 100, false],
    ])('%s stops propagation: %s', async (_n, deltaY, top, height, client, stops) => {
      const w = mountAudit({ showDetails: true })
      setScroll(box(w).element, top, height, client)
      const stop = await wheel(w, deltaY)
      expect(stop.mock.calls.length > 0).toBe(stops)
    })
  })
})
