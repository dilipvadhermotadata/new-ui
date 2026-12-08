import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { defineComponent, h } from 'vue'
import { slotStub, crudContainerStub } from '@tests/helpers/slot-stub'
import { emitModel } from '@tests/helpers/emit-model'

const ctl = vi.hoisted(() => ({ auth: { isPortalLogin: false }, pref: {}, modules: [] }))
const mocks = vi.hoisted(() => ({
  getRoute: vi.fn(),
  getMyApprovalsApi: vi.fn(),
  getApprovalSettingApi: vi.fn(),
  updateApproverApi: vi.fn(),
  exportDataApi: vi.fn(),
  openForm: vi.fn(),
  closeForm: vi.fn(),
}))

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k }) }))
vi.mock('vue-router', () => ({
  useRoute: () => ({ name: 'my-approval', path: '/my-approval', meta: {} }),
  useRouter: () => ({ afterEach: vi.fn() }),
}))
vi.mock('@state/auth/authStore', () => ({ useAuthStore: () => ctl.auth }))
vi.mock('@state/license/helpers', () => ({
  useLicenseComputed: () => ({
    availableModules: {
      get value() {
        return ctl.modules
      },
    },
  }),
}))
vi.mock('@state/preference/preferenceStore', () => ({ usePreferenceStore: () => ctl.pref }))
vi.mock('@state/modulesStore', () => ({
  useModulesStore: () => ({ getRoute: (...a) => mocks.getRoute(...a) }),
}))
vi.mock('@state/page/pageStore', () => ({
  usePageStore: () => ({ getPageProperty: () => undefined, fetchOnce: vi.fn(), destroy: vi.fn() }),
}))
vi.mock('@components/approval/approval-api', () => ({
  updateApproverApi: (...a) => mocks.updateApproverApi(...a),
}))
vi.mock('@modules/approval/approval-api', () => ({
  getApprovalSettingApi: (...a) => mocks.getApprovalSettingApi(...a),
}))
vi.mock('../../my-approval-api', () => ({
  getMyApprovalsApi: (...a) => mocks.getMyApprovalsApi(...a),
}))
vi.mock('@modules/ticket/ticket-api', () => ({
  exportDataApi: (...a) => mocks.exportDataApi(...a),
}))
vi.mock('@utils/password', () => ({ getEncryptedPassword: (p) => `enc(${p})` }))
vi.mock('@filters/datetime', () => ({ default: (v) => `date:${v}` }))

vi.mock('@components/approval/components/approval-status-icon.vue', async () => {
  const { defineComponent: d, h: hh } = await import('vue')
  return {
    __esModule: true,
    default: d({ name: 'StatusIcon', props: ['status'], setup: (p) => () => hh('i', p.status) }),
  }
})
vi.mock('@components/note-rules/note-rules.vue', async () => {
  const { defineComponent: d, h: hh } = await import('vue')
  return {
    __esModule: true,
    default: d({
      name: 'NoteRules',
      props: ['createFn'],
      setup(_, { expose }) {
        expose({ openForm: () => mocks.openForm(), closeForm: () => mocks.closeForm() })
        return () => hh('div')
      },
    }),
  }
})
const decisionBtn = vi.hoisted(() => (name) => async () => {
  const { defineComponent: d, h: hh } = await import('vue')
  return {
    __esModule: true,
    default: d({
      name,
      props: ['item', 'approvalSettings'],
      emits: ['refresh'],
      setup:
        (_, { slots }) =>
        () =>
          hh('div', { class: `btn-${name}` }, [
            slots.trigger?.({ onUpdate: () => mocks.decision(name) }),
            slots.header?.(),
          ]),
    }),
  }
})
vi.mock('../../components/approve-btn.vue', decisionBtn('ApproveBtn'))
vi.mock('../../components/reject-btn.vue', decisionBtn('RejectBtn'))
vi.mock('../../components/refer-back-btn.vue', decisionBtn('ReferBackBtn'))
vi.mock('@components/export/export-drawer.vue', async () => {
  const { defineComponent: d, h: hh } = await import('vue')
  return {
    __esModule: true,
    default: d({
      name: 'ExportDrawer',
      props: {
        moduleName: String,
        defaultSelectedColumns: Array,
        createFn: Function,
        allowPdf: Boolean,
      },
      setup: () => () => hh('div'),
    }),
  }
})
vi.mock('@components/approval/components/approval-asset-update-drawer.vue', async () => {
  const { defineComponent: d, h: hh } = await import('vue')
  return {
    __esModule: true,
    default: d({
      name: 'ApprovalAssetUpdateDrawer',
      props: ['stageId'],
      setup: () => () => hh('div'),
    }),
  }
})
vi.mock('@components/resource/resource-list-title.vue', async () => {
  const { defineComponent: d, h: hh } = await import('vue')
  return {
    __esModule: true,
    default: d({
      name: 'ResourceListTitle',
      props: ['name', 'view', 'link'],
      setup: (p) => () => hh('span', p.name),
    }),
  }
})

import MyApprovalList from '../list.vue'

const item = (over = {}) => ({
  approverId: 7,
  approvalId: 70,
  name: 'APR-1',
  module: 'request',
  approvalRequesterName: 'Asha',
  createdAt: 1234,
  status: 'pending',
  ...over,
})

describe('MyApprovalList behaviour', () => {
  const wrappers = []
  const mountIt = async (items = [item()], props = {}) => {
    const crud = crudContainerStub({ items })
    const w = mount(MyApprovalList, {
      props,
      global: {
        stubs: {
          FlotoCrudContainer: crud.stub,
          FlotoPageHeader: slotStub('FlotoPageHeader'),
          MTooltip: slotStub('MTooltip'),
          FlotoSearchBar: defineComponent({
            name: 'FlotoSearchBar',
            props: ['modelValue', 'moduleName'],
            emits: ['update:modelValue', 'change'],
            setup: () => () => h('div'),
          }),
          FlotoLink: defineComponent({
            name: 'FlotoLink',
            props: ['to', 'disabled'],
            setup:
              (_, { slots }) =>
              () =>
                h('a', slots.default?.()),
          }),
        },
        config: { errorHandler: (e) => ctl.errors.push(e) },
      },
    })
    wrappers.push(w)
    await flushPromises()
    return { w, crud }
  }

  beforeEach(() => {
    ctl.errors = []
    ctl.auth = { isPortalLogin: false }
    ctl.pref = { theme: 'default', attachmentPassword: 'pref-pw' }
    ctl.modules = ['request', 'asset', 'cmdb']
    Object.values(mocks).forEach((f) => f.mockReset?.())
    mocks.decision = vi.fn()
    mocks.getRoute.mockImplementation((name, o) => ({ name, ...o }))
    mocks.getMyApprovalsApi.mockResolvedValue({ items: [] })
    mocks.getApprovalSettingApi.mockResolvedValue({})
    mocks.updateApproverApi.mockResolvedValue({})
    mocks.exportDataApi.mockResolvedValue({ ok: 1 })
  })
  afterEach(() => wrappers.splice(0).forEach((w) => w.unmount()))

  describe('rows', () => {
    it('renders name link, type, requester, created time and status', async () => {
      const { w } = await mountIt([
        item({ module: 'request' }),
        item({ approverId: 8, module: null }),
      ])
      const titles = w.findAllComponents({ name: 'ResourceListTitle' })
      expect(titles[0].props()).toMatchObject({ name: 'APR-1', view: undefined })
      expect(titles[0].props('link')).toEqual({
        name: 'view',
        params: { id: 7 },
        query: { moduleName: 'request' },
      })
      const text = w.text()
      expect(text).toContain('Asha')
      expect(text).toContain('date:1234')
      expect(text).toContain('request')
      expect(text).toContain('---')
      expect(w.findComponent({ name: 'StatusIcon' }).props('status')).toBe('pending')
    })

    it('uses a custom view route when given', async () => {
      const { w } = await mountIt([item()], { viewRouteName: 'portal-view' })
      expect(w.findComponent({ name: 'ResourceListTitle' }).props('link').name).toBe('portal-view')
    })

    it('forwards selection changes from the table', async () => {
      const { w } = await mountIt()
      await w.findComponent({ name: 'FlotoCrudContainer' }).vm.$emit('selection-change', [1])
      expect(w.emitted('selection-change')).toEqual([[[1]]])
    })
  })

  describe('row actions', () => {
    it('pending approvals offer approve, reject and refer back', async () => {
      const { w } = await mountIt()
      expect(w.findComponent({ name: 'ApproveBtn' }).exists()).toBe(true)
      expect(w.findComponent({ name: 'RejectBtn' }).exists()).toBe(true)
      expect(w.findComponent({ name: 'ReferBackBtn' }).exists()).toBe(true)
      expect(w.findComponent({ name: 'ApproveBtn' }).text()).toContain('APR-1')
    })

    it.each(['approved', 'rejected', 'ignored', 'referred_back'])(
      '%s approvals only offer view',
      async (status) => {
        const { w } = await mountIt([item({ status })])
        expect(w.findComponent({ name: 'ApproveBtn' }).exists()).toBe(false)
        expect(w.findComponent({ name: 'RejectBtn' }).exists()).toBe(false)
        expect(w.findComponent({ name: 'ReferBackBtn' }).exists()).toBe(false)
        expect(w.findComponent({ name: 'FlotoLink' }).exists()).toBe(true)
      }
    )

    it('decision buttons trigger their own flow and refresh the list when done', async () => {
      const { w, crud } = await mountIt()
      const buttons = w.findAll(
        '.btn-ApproveBtn .stub-MButton, .btn-RejectBtn .stub-MButton, .btn-ReferBackBtn .stub-MButton'
      )
      for (const b of buttons) await b.trigger('click')
      expect(mocks.decision.mock.calls.map((c) => c[0])).toEqual([
        'ApproveBtn',
        'RejectBtn',
        'ReferBackBtn',
      ])
      for (const name of ['ApproveBtn', 'RejectBtn', 'ReferBackBtn']) {
        await w.findComponent({ name }).vm.$emit('refresh')
      }
      expect(crud.exposed.refresh).toHaveBeenCalledTimes(3)
    })

    it('maker-checker approvals get the asset update drawer for their stage', async () => {
      const { w } = await mountIt([item({ makerCheckerApproval: true })])
      expect(w.findComponent({ name: 'ApprovalAssetUpdateDrawer' }).props('stageId')).toBe(70)
      const without = await mountIt()
      expect(without.w.findComponent({ name: 'ApprovalAssetUpdateDrawer' }).exists()).toBe(false)
    })

    it.each([
      ['licensed module', 'request', false],
      ['unlicensed module', 'purchase', true],
      ['asset sub-module maps to asset', 'asset_hardware', false],
      ['asset movement maps to asset', 'asset_movement', false],
      ['CI transition maps to cmdb', 'ci_field_transition_history', false],
      ['knowledge is always allowed', 'knowledge', false],
      ['user is always allowed', 'user', false],
    ])('view link disabled for %s (%s) -> %s', async (_, module, disabled) => {
      const { w } = await mountIt([item({ module })])
      expect(w.findComponent({ name: 'FlotoLink' }).props('disabled')).toBe(disabled)
    })

    it('treats a missing license list as nothing licensed', async () => {
      ctl.modules = null
      const { w } = await mountIt([item({ module: 'request' })])
      expect(w.findComponent({ name: 'FlotoLink' }).props('disabled')).toBe(true)
    })
  })

  describe('status tabs and search', () => {
    it('switching the tab changes the filter and refetches', async () => {
      const { w, crud } = await mountIt()
      await emitModel(w, 'MTab', 'approved', { event: 'update:activeKey' })
      await w.findComponent({ name: 'MTab' }).vm.$emit('change')
      expect(crud.spies.refreshList).toHaveBeenCalled()
      await w.vm.fetchMyApprovals(10, 0)
      const criteria = mocks.getMyApprovalsApi.mock.calls.at(-1)[1]
      expect(JSON.stringify(criteria.quals.at(-1))).toContain('approved')
      expect(JSON.stringify(criteria.quals.at(-1))).toContain('approverStatus')
    })

    it('renders one tab per approval status with its icon', async () => {
      const { w } = await mountIt()
      expect(w.findAllComponents({ name: 'MTabPane' })).toHaveLength(5)
      expect(w.vm.getTabIcon('referred_back')).toBe('undo')
      expect(w.vm.getTabIcon('pending')).toBe('pending')
      expect(w.vm.getTabIcon('whatever')).toBe('circle')
    })

    it('search bar changes refresh the list', async () => {
      const { w, crud } = await mountIt()
      await w.findComponent({ name: 'FlotoSearchBar' }).vm.$emit('change')
      expect(crud.spies.refreshList).toHaveBeenCalled()
    })

    it('the sticky tab flag follows the affix', async () => {
      const { w } = await mountIt()
      await w.findComponent({ name: 'MAffix' }).vm.$emit('change', true)
      expect(w.vm.affixed).toBe(true)
    })

    it('fetch passes portal flag, criteria, paging and sort; pending is the default tab', async () => {
      ctl.auth = { isPortalLogin: true }
      const { w } = await mountIt()
      await w.vm.fetchMyApprovals(25, 50, { key: 'createdTime' })
      const [portal, criteria, limit, offset, sort] = mocks.getMyApprovalsApi.mock.calls.at(-1)
      expect([portal, limit, offset, sort]).toEqual([true, 25, 50, { key: 'createdTime' }])
      expect(JSON.stringify(criteria.quals.at(-1))).toContain('pending')
    })

    it('repeated fetches do not accumulate status quals', async () => {
      const { w } = await mountIt()
      await w.vm.fetchMyApprovals(10, 0)
      await w.vm.fetchMyApprovals(10, 0)
      const quals = mocks.getMyApprovalsApi.mock.calls.at(-1)[1].quals
      expect(quals.filter((q) => JSON.stringify(q).includes('approverStatus'))).toHaveLength(1)
    })
  })

  describe('refresh and header', () => {
    it('the refresh button refreshes the list', async () => {
      const { w, crud } = await mountIt()
      await w.find('[aria-label="refresh"]').trigger('click')
      expect(crud.spies.refreshList).toHaveBeenCalled()
    })

    it('export is offered only to technicians with rows', async () => {
      expect((await mountIt()).w.findComponent({ name: 'ExportDrawer' }).exists()).toBe(true)
      expect((await mountIt([])).w.findComponent({ name: 'ExportDrawer' }).exists()).toBe(false)
      ctl.auth = { isPortalLogin: true }
      expect((await mountIt()).w.findComponent({ name: 'ExportDrawer' }).exists()).toBe(false)
    })

    it('export drawer gets the module, every column and PDF support', async () => {
      const { w } = await mountIt()
      const drawer = w.findComponent({ name: 'ExportDrawer' })
      expect(drawer.props('moduleName')).toBe('approval')
      expect(drawer.props('defaultSelectedColumns')).toEqual([
        'name',
        'module',
        'approvalRequesterName',
        'subject',
        'status',
        'createdTime',
        'actions',
      ])
      expect(drawer.props('allowPdf')).toBe(true)
    })
  })

  describe('export', () => {
    const data = { exportFormat: 'pdf', enabled: false, columns: ['name', 'status'] }
    const exportWith = async (extra = {}, props = {}) => {
      const { w } = await mountIt([item()], props)
      return w.findComponent({ name: 'ExportDrawer' }).props('createFn')({ ...data, ...extra })
    }

    it('posts format, ordered columns, the status filter and the table sort', async () => {
      expect(await exportWith()).toEqual({ ok: 1 })
      const [payload, second, sorted] = mocks.exportDataApi.mock.calls[0]
      expect(payload).toMatchObject({
        model: 'approval',
        exportFormat: 'pdf',
        enabled: false,
        attachmentPassword: '',
        columns: [
          { propKey: 'name', orderNumber: 1 },
          { propKey: 'status', orderNumber: 2 },
        ],
      })
      expect(payload.qualification.type).toBe('FlatQualificationRest')
      expect(JSON.stringify(payload.qualification.quals.at(-1))).toContain('pending')
      expect(second).toBeUndefined()
      expect(sorted).toBeNull()
    })

    it.each([
      ['custom password', { enabled: true, protectedPassword: 'own' }, 'enc(own)'],
      ['stored password', { enabled: true }, 'enc(pref-pw)'],
      ['protection off', { enabled: false, protectedPassword: 'own' }, ''],
    ])('attachment password: %s', async (_, extra, expected) => {
      await exportWith(extra)
      expect(mocks.exportDataApi.mock.calls[0][0].attachmentPassword).toBe(expected)
    })

    it('a supplied default qualification replaces the built one', async () => {
      const defaultQualifications = { type: 'FlatQualificationRest', quals: [{ d: 1 }] }
      await exportWith({}, { defaultQualifications })
      expect(mocks.exportDataApi.mock.calls[0][0].qualification).toEqual(defaultQualifications)
    })
  })

  describe('approver status updates', () => {
    it('updates directly then refreshes the list', async () => {
      const { w, crud } = await mountIt()
      await w.vm.updateApproverStatus({ id: 1, status: 'approved' })
      expect(mocks.updateApproverApi).toHaveBeenCalledWith({ id: 1, status: 'approved' })
      expect(crud.exposed.refresh).toHaveBeenCalled()
    })

    it('rejecting without the note requirement goes straight through', async () => {
      const { w } = await mountIt()
      await w.vm.updateApproverStatus({ id: 1, status: 'rejected' })
      expect(mocks.openForm).not.toHaveBeenCalled()
      expect(mocks.updateApproverApi).toHaveBeenCalled()
    })

    it('rejecting with a required note opens the note drawer and saves after it', async () => {
      mocks.getApprovalSettingApi.mockResolvedValue({ noteRequiredToReject: true })
      const { w, crud } = await mountIt()
      const done = w.vm.updateApproverStatus({ id: 1, status: 'rejected' })
      expect(mocks.openForm).toHaveBeenCalled()
      expect(mocks.updateApproverApi).not.toHaveBeenCalled()
      await w.findComponent({ name: 'NoteRules' }).props('createFn')({ note: 'why' })
      await done
      expect(mocks.updateApproverApi).toHaveBeenCalledWith({
        note: 'why',
        id: 1,
        status: 'rejected',
      })
      expect(mocks.closeForm).toHaveBeenCalled()
      expect(crud.exposed.refresh).toHaveBeenCalled()
      expect(w.vm.pendingChanges).toBeNull()
    })

    it('a failed save after the note rejects the pending update', async () => {
      mocks.getApprovalSettingApi.mockResolvedValue({ noteRequiredToReject: true })
      const { w } = await mountIt()
      const done = w.vm.updateApproverStatus({ id: 1, status: 'rejected' })
      const assertion = expect(done).rejects.toBeUndefined()
      mocks.updateApproverApi.mockRejectedValue(new Error('x'))
      await w.findComponent({ name: 'NoteRules' }).props('createFn')({ note: 'why' })
      await assertion
      expect(mocks.closeForm).not.toHaveBeenCalled()
    })

    it('other statuses never ask for a note', async () => {
      mocks.getApprovalSettingApi.mockResolvedValue({ noteRequiredToReject: true })
      const { w } = await mountIt()
      await w.vm.updateApproverStatus({ id: 1, status: 'approved' })
      expect(mocks.openForm).not.toHaveBeenCalled()
    })
  })

  describe('settings', () => {
    it('hands the loaded approval settings to the decision buttons', async () => {
      mocks.getApprovalSettingApi.mockResolvedValue({ noteRequiredToReject: true })
      const { w } = await mountIt()
      expect(w.findComponent({ name: 'ApproveBtn' }).props('approvalSettings')).toEqual({
        noteRequiredToReject: true,
      })
    })

    it('survives a settings failure and keeps the list usable', async () => {
      const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
      mocks.getApprovalSettingApi.mockRejectedValue(new Error('down'))
      const { w } = await mountIt()
      expect(w.findComponent({ name: 'ApproveBtn' }).props('approvalSettings')).toEqual({})
      expect(spy).toHaveBeenCalledWith('Failed to fetch approval settings:', expect.any(Error))
      spy.mockRestore()
    })
  })
})
