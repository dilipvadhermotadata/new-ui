import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ref } from 'vue'
import { shallowMount, flushPromises } from '@vue/test-utils'

const h = vi.hoisted(() => ({
  replace: vi.fn(),
  getModuleRoute: vi.fn(),
  getApi: vi.fn(),
  updateApi: vi.fn(),
  deleteApi: vi.fn(),
  approve: vi.fn(),
  decline: vi.fn(),
  panelInfo: vi.fn(),
  setPanelName: vi.fn(),
  modules: { value: ['vuln'] },
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => `t:${k}`, tc: (k) => `tc:${k}`, __t: (k) => `__${k}` }),
}))
vi.mock('vue-router', () => ({ useRouter: () => ({ replace: h.replace }) }))
vi.mock('@state/modulesStore', () => ({
  useModulesStore: () => ({ getModuleRoute: (...a) => h.getModuleRoute(...a) }),
}))
vi.mock('@state/license/helpers', () => ({
  useLicenseComputed: () => ({ availableModules: h.modules }),
}))
vi.mock('@/composables/useOpenPanels', () => ({
  useOpenPanels: () => ({ setPanelName: h.setPanelName }),
}))
vi.mock('@/composables/usePanelTabInfo', async (importOriginal) => ({
  ...(await importOriginal()),
  usePanelTabInfo: (...a) => h.panelInfo(...a),
}))
vi.mock('@constants', () => ({ default: { VULN: 'vuln' } }))
vi.mock('../../patch-api', () => ({
  getApi: (...a) => h.getApi(...a),
  updateApi: (...a) => h.updateApi(...a),
  manualpatchDeleteApi: (...a) => h.deleteApi(...a),
  bulkApprovePatchApi: (...a) => h.approve(...a),
  bulkDeclinePatchApi: (...a) => h.decline(...a),
}))

import PatchDetail from '../detail.vue'

const mountDetail = (props = {}, slots = {}) =>
  shallowMount(PatchDetail, {
    props: { moduleName: 'patch', resourceId: 1, ...props },
    slots,
    global: {
      stubs: {
        FlotoContentLoader: { template: '<div><slot /></div>' },
        PatchDetailV2: {
          name: 'PatchDetailV2',
          props: [
            'disabled',
            'resource',
            'sourceView',
            'allowedTabs',
            'activeTabKey',
            'tabComponent',
            'tabComponentProps',
            'tabRenderKey',
          ],
          emits: ['update:active-tab-key', 'update:model-value', 'refresh', 'edit'],
          template: '<div><slot name="before-title" /><slot name="actions" /></div>',
        },
        FlotoBackButton: { name: 'FlotoBackButton', props: ['to'], template: '<i />' },
        PatchApproveBtn: {
          name: 'PatchApproveBtn',
          props: ['handleApproveFn'],
          emits: ['refresh'],
          template: '<i />',
        },
        PatchDeclineBtn: {
          name: 'PatchDeclineBtn',
          props: ['handleDeclineFn'],
          emits: ['refresh'],
          template: '<i />',
        },
        ActionMenu: {
          name: 'ActionMenu',
          props: ['disabled'],
          emits: ['archive', 'update', 'refresh'],
          template: '<i />',
        },
        FlotoLoadError: {
          name: 'FlotoLoadError',
          props: ['authorizationError'],
          template: '<i />',
        },
        ConfirmPublishPatchModal: {
          name: 'ConfirmPublishPatchModal',
          emits: ['confirm', 'cancel'],
          template: '<i />',
        },
        FlotoDrawerForm: {
          name: 'FlotoDrawerForm',
          props: ['open'],
          emits: ['cancel', 'submit'],
          template: '<div><slot name="header" /><slot /></div>',
        },
        FlotoFormItem: true,
        FlotoRichEditor: true,
        FlotoDatePicker: true,
        MTooltip: { template: '<div><slot name="trigger" /></div>' },
        MButton: { template: '<button><slot /></button>' },
        MIcon: true,
      },
    },
  })

const v2 = (w) => w.findComponent({ name: 'PatchDetailV2' })
const tabIds = (w) =>
  v2(w)
    .props('allowedTabs')
    .map((t) => t.id)
const mapper = () => h.panelInfo.mock.calls.at(-1)[2]

beforeEach(() => {
  vi.clearAllMocks()
  h.modules.value = ['vuln']
  h.getModuleRoute.mockImplementation((m, r) => ({ m, r }))
  h.getApi.mockResolvedValue({ id: 1, name: 'P-1', platform: 'windows' })
  h.updateApi.mockResolvedValue({})
  h.deleteApi.mockResolvedValue()
  h.approve.mockResolvedValue('ok')
  h.decline.mockResolvedValue('ok')
})

describe('patch detail panel meta', () => {
  it('registers for the module', () => {
    mountDetail()
    expect(h.panelInfo.mock.calls[0][0]()).toBe('patch')
  })

  it.each([
    [
      'known values use option labels',
      { severity: 'critical', approvalStatus: 'approved', category: 'tools' },
      ['Critical', 'Approved', 'Tools'],
      undefined,
    ],
    [
      'unknown values fall back to the raw key',
      { severity: 'weird', approvalStatus: 'odd', category: 'zzz' },
      ['weird', 'odd', 'zzz'],
      true,
    ],
    ['empty record yields no entries', {}, [], undefined],
    ['partial record', { category: 'tools' }, ['Tools'], undefined],
  ])('%s', (_n, record, labels, note) => {
    mountDetail()
    const meta = mapper()(record).meta
    expect(meta.entries.map((e) => e.label)).toEqual(labels)
    expect(Boolean(meta.note)).toBe(Boolean(note))
  })

  it.each([
    ['not_approved', true],
    ['declined', false],
    ['approved', false],
    [undefined, false],
  ])('approval %s -> pending note=%s', (approvalStatus, note) => {
    mountDetail()
    expect(Boolean(mapper()({ approvalStatus }).meta.note)).toBe(note)
  })
})

describe('patch detail load and back link', () => {
  it('loads patch and passes it to the shell with the overview tab', async () => {
    const w = mountDetail()
    await flushPromises()
    expect(h.getApi).toHaveBeenCalledWith(1)
    expect(v2(w).props('resource')).toMatchObject({ id: 1 })
    expect(v2(w).props('activeTabKey')).toBe('overview')
    expect(v2(w).props('tabComponentProps')).toEqual({
      visibleTabIds: expect.arrayContaining(['endpoint', 'installation', 'activity']),
    })
  })

  it.each([
    [
      { isPage: true, sourceView: 'patch' },
      { m: 'patch', r: '' },
    ],
    [
      { isPage: true, sourceView: 'vulnerability' },
      { m: 'vulnerability-patch-view', r: '' },
    ],
    [{ isPage: true, backLink: { name: 'x' } }, { name: 'x' }],
  ])('props %j -> back link', async (props, to) => {
    const w = mountDetail(props)
    await flushPromises()
    expect(w.findComponent({ name: 'FlotoBackButton' }).props('to')).toEqual(to)
  })

  it('inside a panel (isPage=false) shows the default slot instead of a back button', async () => {
    const w = mountDetail({ isPage: false }, { default: '<i class="slot" />' })
    await flushPromises()
    expect(w.findComponent({ name: 'FlotoBackButton' }).exists()).toBe(false)
    expect(w.find('.slot').exists()).toBe(true)
  })

  it.each([
    [{ response: { status: 403 } }, true],
    [{ response: { status: 500 } }, false],
    [{}, false],
  ])('load failure %j shows error (authorization=%s) and redirects', async (err, auth) => {
    h.getApi.mockRejectedValue(err)
    const w = mountDetail()
    await flushPromises()
    expect(Boolean(w.findComponent({ name: 'FlotoLoadError' }).props('authorizationError'))).toBe(
      auth
    )
    expect(h.replace).toHaveBeenCalledWith({ m: 'patch', r: '' })
    expect(v2(w).exists()).toBe(false)
  })

  it('reloads when resource id changes', async () => {
    const w = mountDetail()
    await flushPromises()
    await w.setProps({ resourceId: 5 })
    expect(h.getApi).toHaveBeenLastCalledWith(5)
  })
})

describe('patch detail tabs', () => {
  it.each([
    ['windows', ['vuln'], true, true],
    ['windows', [], false, true],
    ['linux', ['vuln'], false, false],
    [undefined, [], false, false],
  ])(
    'platform %s licensed=%j -> vuln=%s superseded=%s',
    async (platform, modules, vuln, superseded) => {
      h.modules.value = modules
      h.getApi.mockResolvedValue({ id: 1, platform })
      const w = mountDetail()
      await flushPromises()
      expect(tabIds(w).includes('vulnerabilities')).toBe(vuln)
      expect(tabIds(w).includes('superseded')).toBe(superseded)
      expect(tabIds(w)[0]).toBe('overview')
    }
  )

  it('selects tab component by active key', async () => {
    const w = mountDetail()
    await flushPromises()
    const overview = v2(w).props('tabComponent')
    v2(w).vm.$emit('update:active-tab-key', 'endpoint')
    await flushPromises()
    expect(v2(w).props('tabComponent')).not.toBe(overview)
    expect(v2(w).props('tabComponentProps')).toEqual({})
    v2(w).vm.$emit('update:active-tab-key', 'nope')
    await flushPromises()
    expect(v2(w).props('tabComponent')).toBeUndefined()
  })
})

describe('patch detail action buttons', () => {
  it.each([
    [{ status: 'draft' }, true, false, false],
    [{ status: 'published', approvalStatus: 'not_approved' }, false, true, true],
    [{ approvalStatus: 'declined' }, false, true, false],
    [{ approvalStatus: 'approved' }, false, false, true],
    [{ approvalStatus: 'not_approved', category: 'definition_updates' }, false, false, false],
    [{ approvalStatus: 'declined', category: 'definition_updates' }, false, false, false],
    [{}, false, false, false],
  ])('patch %j -> publish=%s approve=%s decline=%s', async (extra, publish, approve, decline) => {
    h.getApi.mockResolvedValue({ id: 1, ...extra })
    const w = mountDetail()
    await flushPromises()
    expect(w.find('#patch-publish-btn').exists()).toBe(publish)
    expect(w.findComponent({ name: 'PatchApproveBtn' }).exists()).toBe(approve)
    expect(w.findComponent({ name: 'PatchDeclineBtn' }).exists()).toBe(decline)
  })

  it.each([
    [
      'approved non-manual',
      { approvalStatus: 'approved', source: 'auto', downloadStatus: 'success' },
      true,
    ],
    [
      'approved manual published',
      {
        approvalStatus: 'approved',
        source: 'manual',
        status: 'published',
        downloadStatus: 'success',
      },
      true,
    ],
    [
      'approved manual draft',
      { approvalStatus: 'approved', source: 'manual', status: 'draft', downloadStatus: 'success' },
      false,
    ],
    [
      'download pending non-manual',
      { approvalStatus: 'not_approved', source: 'auto', downloadStatus: 'pending' },
      true,
    ],
    [
      'download pending manual',
      { approvalStatus: 'not_approved', source: 'manual', downloadStatus: 'pending' },
      false,
    ],
    [
      'nothing',
      { approvalStatus: 'not_approved', source: 'auto', downloadStatus: 'success' },
      false,
    ],
  ])('action menu: %s -> %s', async (_n, extra, shown) => {
    h.getApi.mockResolvedValue({ id: 1, ...extra })
    const w = mountDetail()
    await flushPromises()
    expect(w.findComponent({ name: 'ActionMenu' }).exists()).toBe(shown)
  })

  it('approve/decline buttons get handlers hitting the bulk APIs with the patch id', async () => {
    h.getApi.mockResolvedValue({ id: 9, approvalStatus: 'not_approved' })
    const w = mountDetail()
    await flushPromises()
    await w.findComponent({ name: 'PatchApproveBtn' }).props('handleApproveFn')()
    await w.findComponent({ name: 'PatchDeclineBtn' }).props('handleDeclineFn')()
    expect(h.approve).toHaveBeenCalledWith([9])
    expect(h.decline).toHaveBeenCalledWith([9])
  })

  it('approve/decline completion refreshes the patch', async () => {
    h.getApi.mockResolvedValue({ id: 9, approvalStatus: 'not_approved' })
    const w = mountDetail()
    await flushPromises()
    w.findComponent({ name: 'PatchApproveBtn' }).vm.$emit('refresh')
    w.findComponent({ name: 'PatchDeclineBtn' }).vm.$emit('refresh')
    await flushPromises()
    expect(h.getApi).toHaveBeenCalledTimes(3)
  })

  it('actions slot override replaces the default action area', async () => {
    const w = mountDetail({}, { actions: '<b class="mine" />' })
    await flushPromises()
    expect(w.find('.mine').exists()).toBe(true)
    expect(w.find('button').exists()).toBe(false)
  })

  it('archive deletes the manual patch then emits delete', async () => {
    h.getApi.mockResolvedValue({ id: 3, approvalStatus: 'approved', source: 'auto' })
    const w = mountDetail()
    await flushPromises()
    w.findComponent({ name: 'ActionMenu' }).vm.$emit('archive')
    await flushPromises()
    expect(h.deleteApi).toHaveBeenCalledWith(3)
    expect(w.emitted('delete')).toHaveLength(1)
  })
})

describe('patch detail publish flow', () => {
  const draft = { id: 4, type: 'patch', status: 'draft' }

  it('publish asks for confirmation first and does not call the API', async () => {
    h.getApi.mockResolvedValue(draft)
    const w = mountDetail()
    await flushPromises()
    await w.find('#patch-publish-btn').trigger('click')
    expect(w.findComponent({ name: 'ConfirmPublishPatchModal' }).exists()).toBe(true)
    expect(h.updateApi).not.toHaveBeenCalled()
  })

  it('confirming publishes, closes the modal and notifies onChange', async () => {
    h.getApi.mockResolvedValue(draft)
    h.updateApi.mockResolvedValue({ status: 'published' })
    const onChange = vi.fn()
    const w = mountDetail({ onChange })
    await flushPromises()
    await w.find('#patch-publish-btn').trigger('click')
    w.findComponent({ name: 'ConfirmPublishPatchModal' }).vm.$emit('confirm')
    await flushPromises()
    expect(h.updateApi).toHaveBeenCalledWith({ id: 4, type: 'patch', status: 'published' })
    expect(w.findComponent({ name: 'ConfirmPublishPatchModal' }).exists()).toBe(false)
    expect(onChange).toHaveBeenCalledWith({ status: 'published' })
    expect(v2(w).props('resource').status).toBe('published')
  })

  it('cancelling closes the modal without saving', async () => {
    h.getApi.mockResolvedValue(draft)
    const w = mountDetail()
    await flushPromises()
    await w.find('#patch-publish-btn').trigger('click')
    w.findComponent({ name: 'ConfirmPublishPatchModal' }).vm.$emit('cancel')
    await flushPromises()
    expect(w.findComponent({ name: 'ConfirmPublishPatchModal' }).exists()).toBe(false)
    expect(h.updateApi).not.toHaveBeenCalled()
  })

  it('non-publish status changes save directly', async () => {
    const w = mountDetail()
    await flushPromises()
    h.updateApi.mockResolvedValue({ status: 'draft' })
    v2(w).vm.$emit('update:model-value', { status: 'draft' })
    await flushPromises()
    expect(h.updateApi).toHaveBeenCalled()
    expect(w.findComponent({ name: 'ConfirmPublishPatchModal' }).exists()).toBe(false)
  })

  it('empty change refreshes instead of saving; refresh without loader keeps tab key', async () => {
    const w = mountDetail()
    await flushPromises()
    const before = v2(w).props('tabRenderKey')
    v2(w).vm.$emit('update:model-value', {})
    await flushPromises()
    expect(h.updateApi).not.toHaveBeenCalled()
    expect(h.getApi).toHaveBeenCalledTimes(2)
    expect(v2(w).props('tabRenderKey')).toBe(before)
  })

  it('refresh with the active tab re-renders it', async () => {
    const w = mountDetail()
    await flushPromises()
    const before = v2(w).props('tabRenderKey')
    v2(w).vm.$emit('refresh', ['overview'])
    await flushPromises()
    expect(v2(w).props('tabRenderKey')).toBe(before + 1)
    v2(w).vm.$emit('refresh', ['endpoint'])
    await flushPromises()
    expect(v2(w).props('tabRenderKey')).toBe(before + 1)
  })
})

describe('patch detail subject editing', () => {
  const full = {
    id: 2,
    name: 'P',
    title: 'T',
    description: 'D',
    kbId: 'KB1',
    releaseDate: 5,
    supportUrl: 'u',
    extra: 'x',
  }

  it('edit opens the drawer pre-filled with the editable fields only', async () => {
    h.getApi.mockResolvedValue(full)
    const w = mountDetail()
    await flushPromises()
    v2(w).vm.$emit('edit')
    await flushPromises()
    const drawer = w.findComponent({ name: 'FlotoDrawerForm' })
    expect(drawer.props('open')).toBe(true)
    expect(w.vm.$.setupState.editValueModel).toEqual({
      title: 'T',
      description: 'D',
      kbId: 'KB1',
      releaseDate: 5,
      supportUrl: 'u',
    })
    expect(drawer.text()).toContain('t:edit_name')
  })

  it('submit saves the edit, closes and clears the form; cancel just closes', async () => {
    h.getApi.mockResolvedValue(full)
    h.updateApi.mockResolvedValue({ title: 'T2' })
    const w = mountDetail()
    await flushPromises()
    v2(w).vm.$emit('edit')
    await flushPromises()
    const drawer = () => w.findComponent({ name: 'FlotoDrawerForm' })
    drawer().vm.$emit('submit')
    await flushPromises()
    expect(h.updateApi).toHaveBeenCalledWith(expect.objectContaining({ id: 2, title: 'T' }))
    expect(drawer().props('open')).toBe(false)
    expect(w.vm.$.setupState.editValueModel).toEqual({})
    v2(w).vm.$emit('edit')
    await flushPromises()
    drawer().vm.$emit('cancel')
    await flushPromises()
    expect(drawer().props('open')).toBe(false)
  })

  it('read-only (disabled) patches render no edit drawer', async () => {
    const w = mountDetail({ disabled: true })
    await flushPromises()
    expect(w.findComponent({ name: 'FlotoDrawerForm' }).exists()).toBe(false)
    expect(v2(w).props('disabled')).toBe(true)
  })
})

describe('patch detail keep-alive reactivation', () => {
  it('re-registers the panel name and title only when the patch has a name', async () => {
    const { KeepAlive, h: vh, nextTick } = await import('vue')
    const Wrapper = {
      props: ['on'],
      render() {
        return vh(
          KeepAlive,
          null,
          this.on ? [vh(PatchDetail, { moduleName: 'patch', resourceId: 1, key: 'a' })] : []
        )
      },
    }
    const { mount } = await import('@vue/test-utils')
    const stubs = {
      FlotoContentLoader: { template: '<div><slot /></div>' },
      PatchDetailV2: true,
    }
    h.getApi.mockResolvedValue({ id: 1, name: 'P-1', title: 'Hello' })
    const w = mount(Wrapper, { props: { on: true }, global: { stubs } })
    await flushPromises()
    h.setPanelName.mockClear()
    await w.setProps({ on: false })
    await nextTick()
    await w.setProps({ on: true })
    await flushPromises()
    expect(h.setPanelName).toHaveBeenCalledWith(1, 'patch', 'P-1', 'Hello')
  })
})
