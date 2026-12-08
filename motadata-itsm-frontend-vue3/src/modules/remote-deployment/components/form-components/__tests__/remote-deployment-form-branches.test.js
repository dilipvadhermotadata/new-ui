import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import Moment from 'moment'
import constants from '@/constants'

const h = vi.hoisted(() => ({
  searchDeploy: vi.fn(),
  searchPackage: vi.fn(),
  refresh: { patch: vi.fn(), pkg: vi.fn(), computer: vi.fn() },
  submit: vi.fn(),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k, p) => (p ? `t:${k}:${p.count}` : `t:${k}`), tc: (k) => `tc:${k}` }),
}))
vi.mock('@/modules/computer/computer-api', () => ({
  searchComputerForDeployRequestApi: (...a) => h.searchDeploy(...a),
  searchComputerForPackageDeployRequestApi: (...a) => h.searchPackage(...a),
}))
vi.mock('@/utils/table', () => ({ calculateTableHeight: (n) => n * 10 + 1 }))
vi.mock('../../../helpers/options-map', () => ({
  configurationTypeOptions: () => [{ value: 'install' }],
}))

const NOW = new Date('2026-05-10T10:00:00').getTime()
const DAY = 24 * 60 * 60 * 1000

const stubs = {
  FlotoContentLoader: { template: '<div><slot /></div>' },
  FlotoForm: {
    name: 'FlotoForm',
    emits: ['submit'],
    methods: { submit: (...a) => h.submit(...a) },
    template: '<form><slot /></form>',
  },
  FlotoFormItem: {
    name: 'FlotoFormItem',
    props: ['id', 'rules'],
    template: '<div :data-id="id"><slot name="before-input" /><slot /></div>',
  },
  MRow: { template: '<div><slot /></div>' },
  MCol: { name: 'MCol', props: ['size'], template: '<div><slot /></div>' },
  MDivider: true,
  MRadioGroup: { name: 'MRadioGroup', props: ['modelValue', 'options'], template: '<i />' },
  MSwitch: true,
  FlotoTechnicianPicker: true,
  FlotoDatePicker: {
    name: 'FlotoDatePicker',
    props: ['modelValue', 'minDate', 'maxDate'],
    emits: ['update:modelValue', 'change'],
    template: '<i />',
  },
  KeywordSelector: {
    name: 'KeywordSelector',
    props: ['moduleName', 'availableKeywords'],
    emits: ['selected', 'hide'],
    template: '<i />',
  },
  PatchSelectionComponent: {
    name: 'PatchSelectionComponent',
    props: ['patchActionType'],
    methods: { refresh: (...a) => h.refresh.patch(...a) },
    template: '<i />',
  },
  PackagesSelectionComponent: {
    name: 'PackagesSelectionComponent',
    methods: { refresh: (...a) => h.refresh.pkg(...a) },
    template: '<i />',
  },
  RegistrySelectionComponent: { name: 'RegistrySelectionComponent', template: '<i />' },
  ComputerSelectionComponent: {
    name: 'ComputerSelectionComponent',
    props: ['moduleName', 'includePlatformQual', 'fetchFn'],
    methods: { refresh: (...a) => h.refresh.computer(...a) },
    template: '<i />',
  },
  DeploymentTargetComponent: true,
  TargetPreviewDrawer: {
    name: 'TargetPreviewDrawer',
    props: ['target', 'moduleName'],
    template: '<i />',
  },
  DeploymentPolicyFormItem: true,
}

const mountForm = (props = {}, attachTo) =>
  shallowMount(RemoteDeploymentForm, {
    props: { moduleName: constants.PATCH_REMOTE_DEPLOYMENT, ...props },
    global: { stubs },
    attachTo,
  })

import RemoteDeploymentForm from '../remote-deployment-form.vue'

const find = (w, name) => w.findComponent({ name })
const formItem = (w, id) =>
  w.findAllComponents({ name: 'FlotoFormItem' }).find((c) => c.props('id') === id)
const state = (w) => w.vm.$.setupState

beforeEach(() => {
  vi.clearAllMocks()
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(NOW)
  h.searchDeploy.mockResolvedValue({ items: [] })
  h.searchPackage.mockResolvedValue({ items: [] })
})
afterEach(() => vi.useRealTimers())

describe('remote deployment form sections per module', () => {
  it.each([
    [
      constants.PATCH_REMOTE_DEPLOYMENT,
      ['patch-ids-input'],
      ['packages-ids-input', 'registry-ids-input'],
      true,
    ],
    [
      constants.PACKAGES_REMOTE_DEPLOYMENT,
      ['packages-ids-input'],
      ['patch-ids-input', 'registry-ids-input'],
      true,
    ],
    [
      constants.REGISTRY_REMOTE_DEPLOYMENT,
      ['registry-ids-input'],
      ['patch-ids-input', 'packages-ids-input'],
      false,
    ],
  ])('%s shows %j only; action radio=%s', (moduleName, shown, hidden, action) => {
    const w = mountForm({ moduleName })
    shown.forEach((id) => expect(formItem(w, id)).toBeTruthy())
    hidden.forEach((id) => expect(formItem(w, id)).toBeFalsy())
    expect(!!formItem(w, 'action-radio')).toBe(action)
  })

  it.each([
    [{ action: 'install' }, 'missing_patches'],
    [{ action: 'uninstall' }, 'installed_patches'],
    [{}, 'installed_patches'],
  ])('patch selector for %j uses action type %s', (value, type) => {
    const w = mountForm({ defaultValue: value })
    expect(find(w, 'PatchSelectionComponent').props('patchActionType')).toBe(type)
  })

  it.each([
    [{}, 4, true],
    [{ disableComputerSelection: true }, 6, false],
  ])('props %j -> policy column size %s, date pickers=%s', (props, size, pickers) => {
    const w = mountForm(props)
    expect(w.findAllComponents({ name: 'FlotoDatePicker' }).length > 0).toBe(pickers)
    expect(w.findAllComponents({ name: 'MCol' }).some((c) => c.props('size') === size)).toBe(true)
  })

  it.each([
    [undefined, false],
    [0, false],
    [3, true],
  ])('retry count shown only when retry is enabled (%s)', (flag, shown) => {
    const w = mountForm({ defaultValue: { enableRetryForFail: flag } })
    expect(!!formItem(w, 'retry-count-input')).toBe(shown)
  })
})

describe('remote deployment form target selection', () => {
  const withItems = (extra) => ({ defaultValue: { patchIds: [1], ...extra } })

  it.each([
    [{}, false],
    [{ patchIds: [1] }, true],
    [{ packagesIds: [{ configId: 1 }] }, true],
    [{ registryIds: [2] }, true],
  ])('selection %j -> target section=%s', (value, shown) => {
    const w = mountForm({ defaultValue: value })
    expect(!!formItem(w, 'agent-ids-input')).toBe(shown)
    expect(!!formItem(w, 'computer-scope-rests-input')).toBe(shown)
  })

  it('hides the target section when computer selection is disabled', () => {
    const w = mountForm({ ...withItems(), disableComputerSelection: true })
    expect(formItem(w, 'agent-ids-input')).toBeFalsy()
  })

  it.each([
    [{}, false],
    [{ endPointIds: [1] }, true],
    [{ computerScopeRests: [2] }, true],
  ])('target preview drawer for %j visible=%s', (value, visible) => {
    const w = mountForm(withItems(value))
    expect(find(w, 'TargetPreviewDrawer').exists()).toBe(visible)
  })

  it.each([
    ['packages', constants.PACKAGES_COMPUTERS],
    ['patch', constants.PATCH_COMPUTERS],
    [undefined, constants.PATCH_COMPUTERS],
  ])('configType %s previews %s', (configType, mod) => {
    const w = mountForm(withItems({ endPointIds: [1], configType }))
    expect(find(w, 'TargetPreviewDrawer').props('moduleName')).toBe(mod)
    expect(find(w, 'TargetPreviewDrawer').props('target')).toEqual({
      endPointIds: [1],
      computerScopeRests: undefined,
    })
  })

  it.each([
    ['patch', undefined, false],
    ['registry', undefined, true],
    ['packages', constants.PACKAGES_COMPUTERS, true],
  ])('configType %s -> computer picker module=%s platformQual=%s', (configType, mod, qual) => {
    const w = mountForm(withItems({ configType }))
    const picker = find(w, 'ComputerSelectionComponent')
    expect(picker.props('moduleName')).toBe(mod)
    expect(picker.props('includePlatformQual')).toBe(qual)
  })

  it('patch config type fetches endpoints for the chosen action and patches', async () => {
    const w = mountForm(withItems({ configType: 'patch', action: 'install', patchIds: [7, 8] }))
    const fn = find(w, 'ComputerSelectionComponent').props('fetchFn')
    await fn('f', 'c', 10, 20)
    expect(h.searchDeploy).toHaveBeenCalledWith('f', 'c', 10, 20, 'install', { objectIds: [7, 8] })
  })

  it('packages config type fetches endpoints for the chosen package config ids', async () => {
    const w = mountForm({
      moduleName: constants.PACKAGES_REMOTE_DEPLOYMENT,
      defaultValue: { configType: 'packages', packagesIds: [{ configId: 'a' }, { configId: 'b' }] },
    })
    await find(w, 'ComputerSelectionComponent').props('fetchFn')('f', 'c', 10, 0)
    expect(h.searchPackage).toHaveBeenCalledWith('f', 'c', 10, 0, { objectIds: ['a', 'b'] })
  })

  it('registry config type uses the picker default fetch', () => {
    const w = mountForm({
      moduleName: constants.REGISTRY_REMOTE_DEPLOYMENT,
      defaultValue: { configType: 'registry', registryIds: [1] },
    })
    expect(find(w, 'ComputerSelectionComponent').props('fetchFn')).toBeUndefined()
  })
})

describe('remote deployment form selection watchers', () => {
  it('changing the action clears selections and refreshes the pickers', async () => {
    const w = mountForm({
      defaultValue: {
        action: 'install',
        patchIds: [1],
        endPointIds: [2],
        packagesIds: [3],
        computerScopeRests: [4],
      },
    })
    state(w).formValue = { ...state(w).formValue, action: 'uninstall' }
    await flushPromises()
    expect(state(w).formValue).toMatchObject({
      action: 'uninstall',
      patchIds: [],
      endPointIds: [],
      packagesIds: [],
      computerScopeRests: [],
    })
    expect(h.refresh.patch).toHaveBeenCalled()
    expect(h.refresh.computer).toHaveBeenCalled()
  })

  it('changing the patch list drops chosen endpoints, refreshes the endpoint picker and remounts the patch picker', async () => {
    const w = mountForm({ defaultValue: { patchIds: [1], endPointIds: [9] } })
    const before = state(w).renderCount
    state(w).formValue = { ...state(w).formValue, patchIds: [1, 2] }
    await flushPromises()
    expect(state(w).formValue.endPointIds).toEqual([])
    expect(h.refresh.computer).toHaveBeenCalled()
    expect(state(w).renderCount).toBe(before + 1)
  })

  it('changing the package list behaves the same way', async () => {
    const w = mountForm({
      moduleName: constants.PACKAGES_REMOTE_DEPLOYMENT,
      defaultValue: { packagesIds: [{ configId: 1 }], endPointIds: [9] },
    })
    state(w).formValue = { ...state(w).formValue, packagesIds: [] }
    await flushPromises()
    expect(state(w).formValue.endPointIds).toEqual([])
  })

  it('changing the action also refreshes the package picker in a packages form', async () => {
    const w = mountForm({
      moduleName: constants.PACKAGES_REMOTE_DEPLOYMENT,
      defaultValue: { action: 'install' },
    })
    state(w).formValue = { ...state(w).formValue, action: 'uninstall' }
    await flushPromises()
    expect(h.refresh.pkg).toHaveBeenCalled()
    expect(h.refresh.patch).not.toHaveBeenCalled()
  })
})

describe('remote deployment form expiry', () => {
  const picker = (w, i) => w.findAllComponents({ name: 'FlotoDatePicker' })[i]

  it('pre-fills expiry 15 days after today on the create flow', async () => {
    const w = mountForm()
    await flushPromises()
    expect(state(w).formValue.expireTime).toBe(Moment(NOW).add(15, 'days').valueOf())
    expect(w.find('[data-testid="pd-auto-expire-pill"]').text()).toBe('t:expires_in_days_count:15')
  })

  it('pre-fills relative to Install After when one is already chosen', () => {
    const install = NOW + 3 * DAY
    const w = mountForm({ defaultValue: { installAfterTime: install } })
    expect(state(w).formValue.expireTime).toBe(Moment(install).add(15, 'days').valueOf())
  })

  it('keeps an existing expiry untouched and marks it as deliberate', async () => {
    const expire = NOW + 2 * DAY
    const w = mountForm({ defaultValue: { expireTime: expire } })
    expect(state(w).formValue.expireTime).toBe(expire)
    state(w).formValue = { ...state(w).formValue, installAfterTime: NOW + DAY }
    await flushPromises()
    expect(state(w).formValue.expireTime).toBe(expire)
  })

  it('does not pre-fill when computer selection is disabled', () => {
    const w = mountForm({ disableComputerSelection: true })
    expect(state(w).formValue.expireTime).toBeUndefined()
  })

  it('moving Install After re-bases an auto-filled expiry', async () => {
    const w = mountForm()
    const install = NOW + 5 * DAY
    picker(w, 0).vm.$emit('update:modelValue', install)
    state(w).formValue = { ...state(w).formValue, installAfterTime: install }
    await flushPromises()
    expect(state(w).formValue.expireTime).toBe(Moment(install).add(15, 'days').valueOf())
  })

  it('a manually chosen expiry survives later Install After changes', async () => {
    const w = mountForm()
    picker(w, 1).vm.$emit('change')
    const chosen = NOW + 40 * DAY
    state(w).formValue = { ...state(w).formValue, expireTime: chosen }
    state(w).formValue = { ...state(w).formValue, installAfterTime: NOW + DAY }
    await flushPromises()
    expect(state(w).formValue.expireTime).toBe(chosen)
  })

  it('clearing Install After leaves expiry alone', async () => {
    const w = mountForm({ defaultValue: { installAfterTime: NOW + DAY } })
    const expire = state(w).formValue.expireTime
    state(w).formValue = { ...state(w).formValue, installAfterTime: null }
    await flushPromises()
    expect(state(w).formValue.expireTime).toBe(expire)
  })

  it.each([
    [NOW + 2 * DAY, undefined, 2],
    [NOW - 3 * DAY, undefined, 0],
    [NOW + 10 * DAY, NOW + 4 * DAY, 6],
  ])('expiry %s with install %s shows %s days (never negative)', (expire, install, days) => {
    const w = mountForm({ defaultValue: { expireTime: expire, installAfterTime: install } })
    expect(w.find('[data-testid="pd-auto-expire-pill"]').text()).toBe(
      `t:expires_in_days_count:${days}`
    )
  })

  it('date pickers bound each other: expiry min is install-after (else today), install max is expiry', () => {
    const install = NOW + DAY
    const w = mountForm({ defaultValue: { installAfterTime: install, expireTime: NOW + 9 * DAY } })
    expect(picker(w, 1).props('minDate')).toBe(install)
    expect(picker(w, 0).props('maxDate')).toBe(NOW + 9 * DAY)
    const w2 = mountForm({ defaultValue: { expireTime: NOW + 9 * DAY } })
    expect(picker(w2, 1).props('minDate')).toBe(NOW)
  })
})

describe('remote deployment form value ownership', () => {
  it('withSubmit=false reads from modelValue and reports changes upward', () => {
    const w = mountForm({ withSubmit: false, modelValue: { displayName: 'P' } })
    expect(state(w).formValue.displayName).toBe('P')
    const calls = w.emitted('update:modelValue')
    expect(calls.at(-1)[0]).toMatchObject({ displayName: 'P' })
  })

  it('modelValue overrides defaultValue when withSubmit=true', () => {
    const w = mountForm({
      defaultValue: { displayName: 'D', action: 'install' },
      modelValue: { displayName: 'V' },
    })
    expect(state(w).formValue).toMatchObject({ displayName: 'V', action: 'install' })
  })

  it('FlotoForm submit emits the current value; exposed submit delegates to the form', () => {
    const w = mountForm({ defaultValue: { displayName: 'N' } })
    find(w, 'FlotoForm').vm.$emit('submit')
    expect(w.emitted('submit')[0][0]).toMatchObject({ displayName: 'N' })
    w.vm.submit()
    expect(h.submit).toHaveBeenCalled()
  })
})

describe('remote deployment form keywords', () => {
  it.each([
    [{ allowedKeyword: true }, true],
    [{ allowedKeyword: false }, false],
  ])('props %j -> keyword selector=%s', (props, shown) => {
    expect(find(mountForm(props), 'KeywordSelector').exists()).toBe(shown)
  })

  it('forwards workflow module and keywords to the selector', () => {
    const w = mountForm({ allowedKeyword: true, workflowModule: 'wf', availableKeywords: { a: 1 } })
    expect(find(w, 'KeywordSelector').props()).toMatchObject({
      moduleName: 'wf',
      availableKeywords: { a: 1 },
    })
  })

  describe('with a real input in the document', () => {
    let host
    beforeEach(() => {
      host = document.createElement('div')
      document.body.appendChild(host)
    })
    afterEach(() => host.remove())

    const addInput = (w, value, caret) => {
      const input = document.createElement('input')
      input.id = `subject-${state(w).guid}`
      input.value = value
      document.body.appendChild(input)
      input.setSelectionRange(caret, caret)
      return input
    }

    it('inserts the chosen keyword at the caret, padded by spaces', async () => {
      const w = mountForm({ allowedKeyword: true }, host)
      const input = addInput(w, 'HelloWorld', 5)
      find(w, 'KeywordSelector').vm.$emit('selected', { keyword: '{{x}}' })
      await flushPromises()
      expect(state(w).formValue.displayName).toBe('Hello {{x}} World')
      input.remove()
    })

    it('ignores a selection when the subject input is not in the document', () => {
      const w = mountForm({ allowedKeyword: true, defaultValue: { displayName: 'keep' } }, host)
      find(w, 'KeywordSelector').vm.$emit('selected', { keyword: 'k' })
      expect(state(w).formValue.displayName).toBe('keep')
    })

    it('hiding the selector returns focus to the subject input when present', () => {
      const w = mountForm({ allowedKeyword: true }, host)
      const input = addInput(w, 'x', 0)
      find(w, 'KeywordSelector').vm.$emit('hide')
      expect(document.activeElement).toBe(input)
      input.remove()
      expect(() => find(w, 'KeywordSelector').vm.$emit('hide')).not.toThrow()
    })
  })
})
