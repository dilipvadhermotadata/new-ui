import { describe, it, expect, vi, beforeEach } from 'vitest'
import { reactive } from 'vue'
import { flushPromises } from '@vue/test-utils'
import Moment from 'moment'
import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'

const { searchComputerForDeployRequestApi, searchComputerForPackageDeployRequestApi } = vi.hoisted(
  () => ({
    searchComputerForDeployRequestApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
    searchComputerForPackageDeployRequestApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
  })
)

vi.mock('@/modules/computer/computer-api', () => ({
  searchComputerForDeployRequestApi: (...a) => searchComputerForDeployRequestApi(...a),
  searchComputerForPackageDeployRequestApi: (...a) =>
    searchComputerForPackageDeployRequestApi(...a),
}))
vi.mock('@/utils/table', () => ({
  calculateTableHeight: vi.fn((len) => `${100 + len * 40}px`),
}))

import RemoteDeploymentForm from '../remote-deployment-form.vue'

const baseProps = (over = {}) => ({
  moduleName: 'patch_remote_deployment',
  defaultValue: {},
  ...over,
})

describe('form-components/remote-deployment-form.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with required moduleName', () => {
    const w = shallowMountWithPlugins(RemoteDeploymentForm, { props: baseProps() })
    expect(w.exists()).toBe(true)
  })

  it('initializes remoteDeployment from defaultValue + modelValue', () => {
    const w = shallowMountWithPlugins(RemoteDeploymentForm, {
      props: baseProps({
        defaultValue: { name: 'rd' },
        modelValue: { foo: 'bar' },
      }),
    })
    expect(w.vm.$.setupState.remoteDeployment).toMatchObject({ name: 'rd', foo: 'bar' })
  })

  it('isSelectedConfigItems is truthy when patchIds non-empty', () => {
    const w = shallowMountWithPlugins(RemoteDeploymentForm, {
      props: baseProps({ defaultValue: { patchIds: [1, 2] } }),
    })
    expect(Boolean(w.vm.$.setupState.isSelectedConfigItems)).toBe(true)
  })

  it('isSelectedConfigItems is truthy when packagesIds non-empty', () => {
    const w = shallowMountWithPlugins(RemoteDeploymentForm, {
      props: baseProps({ defaultValue: { packagesIds: [{ configId: 1 }] } }),
    })
    expect(Boolean(w.vm.$.setupState.isSelectedConfigItems)).toBe(true)
  })

  it('isSelectedConfigItems is truthy when registryIds non-empty', () => {
    const w = shallowMountWithPlugins(RemoteDeploymentForm, {
      props: baseProps({ defaultValue: { registryIds: [1] } }),
    })
    expect(Boolean(w.vm.$.setupState.isSelectedConfigItems)).toBe(true)
  })

  it('isSelectedConfigItems is falsy with empty selections', () => {
    const w = shallowMountWithPlugins(RemoteDeploymentForm, { props: baseProps() })
    expect(Boolean(w.vm.$.setupState.isSelectedConfigItems)).toBe(false)
  })

  it('table-height computed values respect respective array lengths', () => {
    const w = shallowMountWithPlugins(RemoteDeploymentForm, {
      props: baseProps({
        defaultValue: {
          patchIds: [1, 2, 3],
          packagesIds: [1, 2],
          registryIds: [1],
          endPointIds: [1, 2, 3, 4],
          computerScopeRests: [1],
        },
      }),
    })
    expect(w.vm.$.setupState.patchTableHeigh).toBe('220px')
    expect(w.vm.$.setupState.packagesTableHeigh).toBe('180px')
    expect(w.vm.$.setupState.registryTableHeigh).toBe('140px')
    expect(w.vm.$.setupState.computerTableHeigh).toBe('260px')
    expect(w.vm.$.setupState.remoteOfficeTableHeigh).toBe('140px')
  })

  it('formValue (withSubmit=true) reads from remoteDeployment, set updates remoteDeployment', () => {
    const w = shallowMountWithPlugins(RemoteDeploymentForm, {
      props: baseProps({ defaultValue: { name: 'X' } }),
    })
    expect(w.vm.$.setupState.formValue.name).toBe('X')
    w.vm.$.setupState.formValue = { name: 'Y' }
    expect(w.vm.$.setupState.remoteDeployment).toMatchObject({ name: 'Y' })
  })

  it('formValue (withSubmit=false) emits "update:modelValue" instead of mutating local state', () => {
    const w = shallowMountWithPlugins(RemoteDeploymentForm, {
      props: baseProps({ withSubmit: false, modelValue: { name: 'P' } }),
    })
    w.vm.$.setupState.formValue = { name: 'Q' }
    // TFS-40289: an additional update is emitted on mount for the expiry
    // pre-fill. Assert the user's assignment was the LAST emission rather
    // than the first, so the test is robust to incidental setter calls.
    const changes = w.emitted('update:modelValue')
    expect(changes[changes.length - 1]).toEqual([{ name: 'Q' }])
    expect(w.emitted('change')).toBeUndefined()
  })

  // BugHunt #240: the scenario/workflow action editor binds this form with v-model.
  it('formValue (withSubmit=false) reads the v-model object passed as modelValue', () => {
    const bound = { deploymentPolicyId: 7, action: 'install' }
    const w = shallowMountWithPlugins(RemoteDeploymentForm, {
      props: baseProps({ withSubmit: false, disableComputerSelection: true, modelValue: bound }),
    })
    expect(w.vm.$.setupState.formValue).toEqual(bound)
  })

  it('deployment policy selected in a v-model bound form reaches the parent and stays shown', async () => {
    const bound = reactive({ action: 'install', configType: 'packages' })
    const w = shallowMountWithPlugins(RemoteDeploymentForm, {
      props: baseProps({
        moduleName: 'packages_remote_deployment',
        withSubmit: false,
        disableComputerSelection: true,
        modelValue: bound,
      }),
    })
    const policyItem = w.findComponent({ name: 'DeploymentPolicyFormItem' })
    policyItem.vm.$emit('update:modelValue', 42)
    await flushPromises()
    expect(bound.deploymentPolicyId).toBe(42)
    expect(w.findComponent({ name: 'DeploymentPolicyFormItem' }).props('modelValue')).toBe(42)
  })

  it('handleFormSubmitted emits "submit" with current formValue', () => {
    const w = shallowMountWithPlugins(RemoteDeploymentForm, {
      props: baseProps({ defaultValue: { name: 'rd' } }),
    })
    w.vm.$.setupState.handleFormSubmitted()
    expect(w.emitted('submit')[0][0]).toMatchObject({ name: 'rd' })
  })

  it('changeAction clears patch/computer/package/scope arrays and refreshes child refs', () => {
    const w = shallowMountWithPlugins(RemoteDeploymentForm, {
      props: baseProps({
        defaultValue: {
          patchIds: [1],
          endPointIds: [2],
          packagesIds: [{ configId: 3 }],
          computerScopeRests: [4],
        },
      }),
    })
    const refresh = vi.fn()
    w.vm.$.setupState.patchSelectionRef = { refresh }
    w.vm.$.setupState.computerSelectionRef = { refresh }
    w.vm.$.setupState.packageSelectionRef = { refresh }
    w.vm.$.setupState.changeAction('install', 'uninstall')
    expect(w.vm.$.setupState.formValue).toMatchObject({
      patchIds: [],
      endPointIds: [],
      packagesIds: [],
      computerScopeRests: [],
    })
    expect(refresh).toHaveBeenCalledTimes(3)
  })

  it('changeAction is a no-op when newValue === preValue', () => {
    const w = shallowMountWithPlugins(RemoteDeploymentForm, {
      props: baseProps({ defaultValue: { patchIds: [1] } }),
    })
    w.vm.$.setupState.changeAction('install', 'install')
    expect(w.vm.$.setupState.formValue.patchIds).toEqual([1])
  })

  it('changePatchIds clears endPointIds and bumps renderCount', () => {
    const w = shallowMountWithPlugins(RemoteDeploymentForm, {
      props: baseProps({ defaultValue: { endPointIds: [9] } }),
    })
    const before = w.vm.$.setupState.renderCount
    w.vm.$.setupState.changePatchIds([1], [])
    expect(w.vm.$.setupState.formValue.endPointIds).toEqual([])
    expect(w.vm.$.setupState.renderCount).toBe(before + 1)
  })

  it('fetchComputerFn forwards filters/criterias/action/patchIds to computer-api', async () => {
    const w = shallowMountWithPlugins(RemoteDeploymentForm, {
      props: baseProps({ defaultValue: { action: 'install', patchIds: [1, 2] } }),
    })
    await w.vm.$.setupState.fetchComputerFn({ name: 'a' }, [], 50, 0)
    expect(searchComputerForDeployRequestApi).toHaveBeenCalledWith(
      { name: 'a' },
      [],
      50,
      0,
      'install',
      { objectIds: [1, 2] }
    )
  })

  it('fetchPackageComputerFn maps packagesIds[*].configId into objectIds', async () => {
    const w = shallowMountWithPlugins(RemoteDeploymentForm, {
      props: baseProps({
        defaultValue: { packagesIds: [{ configId: 9 }, { configId: 10 }] },
      }),
    })
    await w.vm.$.setupState.fetchPackageComputerFn({}, [], 50, 0)
    expect(searchComputerForPackageDeployRequestApi).toHaveBeenCalledWith({}, [], 50, 0, {
      objectIds: [9, 10],
    })
  })

  it('submit (exposed) calls formRef.submit()', () => {
    const formSubmit = vi.fn()
    const w = shallowMountWithPlugins(RemoteDeploymentForm, { props: baseProps() })
    w.vm.$.setupState.formRef = { submit: formSubmit }
    w.vm.submit()
    expect(formSubmit).toHaveBeenCalled()
  })

  it('submit (exposed) tolerates null formRef', () => {
    const w = shallowMountWithPlugins(RemoteDeploymentForm, { props: baseProps() })
    w.vm.$.setupState.formRef = null
    expect(() => w.vm.submit()).not.toThrow()
  })

  it('subjectKeywordSelectorHide focuses subject input when present', () => {
    const w = shallowMountWithPlugins(RemoteDeploymentForm, { props: baseProps() })
    const guid = w.vm.$.setupState.guid
    const input = document.createElement('input')
    input.id = `subject-${guid}`
    input.focus = vi.fn()
    document.body.appendChild(input)
    w.vm.$.setupState.subjectKeywordSelectorHide()
    expect(input.focus).toHaveBeenCalled()
    document.body.removeChild(input)
  })

  it('subjectKeywordSelectorHide tolerates missing subject input', () => {
    const w = shallowMountWithPlugins(RemoteDeploymentForm, { props: baseProps() })
    expect(() => w.vm.$.setupState.subjectKeywordSelectorHide()).not.toThrow()
  })

  it('insertKeywordForSubject is a no-op when subject input is not in DOM', () => {
    const w = shallowMountWithPlugins(RemoteDeploymentForm, { props: baseProps() })
    expect(() => w.vm.$.setupState.insertKeywordForSubject({ keyword: 'XYZ' })).not.toThrow()
  })

  it('insertKeywordForSubject splices the keyword into the subject input value', async () => {
    const w = shallowMountWithPlugins(RemoteDeploymentForm, {
      props: baseProps({ defaultValue: { displayName: 'Hello world' } }),
    })
    const guid = w.vm.$.setupState.guid
    const input = document.createElement('input')
    input.id = `subject-${guid}`
    input.value = 'Hello world'
    input.selectionStart = 5
    input.focus = vi.fn()
    document.body.appendChild(input)
    w.vm.$.setupState.insertKeywordForSubject({ keyword: '@@' })
    expect(w.vm.$.setupState.formValue.displayName).toContain('@@')
    document.body.removeChild(input)
  })

  // ── TFS-40289: Default Expiry Date + duration pill (PD) ────────────────
  describe('TFS-40289 default expiry + pill', () => {
    const ONE_DAY_MS = 24 * 60 * 60 * 1000

    it('pre-fills expireTime to now+15d on mount when neither installAfterTime nor expireTime is set', () => {
      const before = Date.now()
      const w = shallowMountWithPlugins(RemoteDeploymentForm, {
        props: baseProps({ defaultValue: { name: 'rd' } }),
      })
      const after = Date.now()
      const expireTime = w.vm.$.setupState.formValue.expireTime
      expect(expireTime).toBeGreaterThanOrEqual(before + 15 * ONE_DAY_MS - 100)
      expect(expireTime).toBeLessThanOrEqual(after + 15 * ONE_DAY_MS + 100)
    })

    it('pre-fills expireTime to installAfterTime+15d when installAfterTime is set', () => {
      const installAfter = Date.now() + 5 * ONE_DAY_MS
      const w = shallowMountWithPlugins(RemoteDeploymentForm, {
        props: baseProps({ defaultValue: { installAfterTime: installAfter } }),
      })
      expect(w.vm.$.setupState.formValue.expireTime).toBe(installAfter + 15 * ONE_DAY_MS)
    })

    it('does NOT clobber an existing expireTime on mount (edit-mode safety)', () => {
      const existing = Date.now() + 30 * ONE_DAY_MS
      const w = shallowMountWithPlugins(RemoteDeploymentForm, {
        props: baseProps({ modelValue: { expireTime: existing, name: 'edited' } }),
      })
      expect(w.vm.$.setupState.formValue.expireTime).toBe(existing)
    })

    it('does NOT pre-fill when disableComputerSelection is true (field is hidden)', () => {
      const w = shallowMountWithPlugins(RemoteDeploymentForm, {
        props: baseProps({ disableComputerSelection: true }),
      })
      expect(w.vm.$.setupState.formValue.expireTime).toBeUndefined()
    })

    it('recalculates expireTime when installAfterTime changes after mount', async () => {
      const w = shallowMountWithPlugins(RemoteDeploymentForm, {
        props: baseProps(),
      })
      const newInstallAfter = Date.now() + 7 * ONE_DAY_MS
      w.vm.$.setupState.formValue = {
        ...w.vm.$.setupState.formValue,
        installAfterTime: newInstallAfter,
      }
      await flushPromises()
      expect(w.vm.$.setupState.formValue.expireTime).toBe(newInstallAfter + 15 * ONE_DAY_MS)
    })

    it('does NOT recalc expireTime on installAfter change after a manual expiry edit', async () => {
      const w = shallowMountWithPlugins(RemoteDeploymentForm, {
        props: baseProps(),
      })
      // Admin hand-picks an expiry date.
      const manualExpiry = Date.now() + 40 * ONE_DAY_MS
      w.vm.$.setupState.onExpireTimeManualChange()
      w.vm.$.setupState.formValue = {
        ...w.vm.$.setupState.formValue,
        expireTime: manualExpiry,
      }
      await flushPromises()
      // A later Install After change must leave the chosen expiry untouched.
      w.vm.$.setupState.formValue = {
        ...w.vm.$.setupState.formValue,
        installAfterTime: Date.now() + 7 * ONE_DAY_MS,
      }
      await flushPromises()
      expect(w.vm.$.setupState.formValue.expireTime).toBe(manualExpiry)
    })

    it('does NOT recalc expireTime on installAfter change in edit mode (pre-existing expiry)', async () => {
      const existing = Date.now() + 30 * ONE_DAY_MS
      const w = shallowMountWithPlugins(RemoteDeploymentForm, {
        props: baseProps({ modelValue: { expireTime: existing, name: 'edited' } }),
      })
      w.vm.$.setupState.formValue = {
        ...w.vm.$.setupState.formValue,
        installAfterTime: Date.now() + 7 * ONE_DAY_MS,
      }
      await flushPromises()
      expect(w.vm.$.setupState.formValue.expireTime).toBe(existing)
    })

    it('leaves expireTime alone when installAfterTime is cleared (avoids surprising overwrite)', async () => {
      const installAfter = Date.now() + 5 * ONE_DAY_MS
      const w = shallowMountWithPlugins(RemoteDeploymentForm, {
        props: baseProps({ defaultValue: { installAfterTime: installAfter } }),
      })
      const expiryBeforeClear = w.vm.$.setupState.formValue.expireTime
      w.vm.$.setupState.formValue = {
        ...w.vm.$.setupState.formValue,
        installAfterTime: null,
      }
      await flushPromises()
      expect(w.vm.$.setupState.formValue.expireTime).toBe(expiryBeforeClear)
    })

    it('expiryPillDays returns null when expireTime is cleared', async () => {
      const w = shallowMountWithPlugins(RemoteDeploymentForm, {
        props: baseProps(),
      })
      w.vm.$.setupState.formValue = {
        ...w.vm.$.setupState.formValue,
        expireTime: null,
      }
      await flushPromises()
      expect(w.vm.$.setupState.expiryPillDays).toBeNull()
    })

    it('expiryPillDays uses calendar-date difference, ignoring the time portion', async () => {
      const w = shallowMountWithPlugins(RemoteDeploymentForm, {
        props: baseProps(),
      })
      // Spec example: now 04:00 PM, expiry next calendar day 10:00 AM → 1 day.
      const expiry = Moment().startOf('day').add(1, 'day').add(10, 'hours').valueOf()
      w.vm.$.setupState.formValue = {
        ...w.vm.$.setupState.formValue,
        expireTime: expiry,
      }
      await flushPromises()
      expect(w.vm.$.setupState.expiryPillDays).toBe(1)
    })

    it('expiryPillDays returns 0 when expiry is later today (same calendar day)', async () => {
      const w = shallowMountWithPlugins(RemoteDeploymentForm, {
        props: baseProps(),
      })
      const expiry = Moment().startOf('day').add(23, 'hours').valueOf()
      w.vm.$.setupState.formValue = {
        ...w.vm.$.setupState.formValue,
        expireTime: expiry,
      }
      await flushPromises()
      expect(w.vm.$.setupState.expiryPillDays).toBe(0)
    })

    it('expiryPillDays returns 0 (not negative) when expiry is in the past', async () => {
      const w = shallowMountWithPlugins(RemoteDeploymentForm, {
        props: baseProps(),
      })
      w.vm.$.setupState.formValue = {
        ...w.vm.$.setupState.formValue,
        expireTime: Date.now() - 2 * ONE_DAY_MS,
      }
      await flushPromises()
      expect(w.vm.$.setupState.expiryPillDays).toBe(0)
    })

    it('expiryPillDays shows the default 15-day gap on first visit (no Install After)', () => {
      const w = shallowMountWithPlugins(RemoteDeploymentForm, {
        props: baseProps({ defaultValue: { name: 'rd' } }),
      })
      // Default expiry = now + 15d, base = now → 15-day calendar gap.
      expect(w.vm.$.setupState.expiryPillDays).toBe(15)
    })

    it('expiryPillDays stays 15 (gap from Install After) when Install After changes', async () => {
      const w = shallowMountWithPlugins(RemoteDeploymentForm, {
        props: baseProps(),
      })
      const newInstallAfter = Moment().startOf('day').add(7, 'days').add(6, 'hours').valueOf()
      w.vm.$.setupState.formValue = {
        ...w.vm.$.setupState.formValue,
        installAfterTime: newInstallAfter,
      }
      await flushPromises()
      // Expiry auto-tracks to Install After + 15d → gap is 15.
      expect(w.vm.$.setupState.expiryPillDays).toBe(15)
    })

    it('expiryPillDays shows the overridden gap between Install After and a manual expiry', async () => {
      const w = shallowMountWithPlugins(RemoteDeploymentForm, {
        props: baseProps(),
      })
      const installAfter = Moment().startOf('day').add(2, 'days').add(18, 'hours').valueOf()
      // Admin manually overrides expiry to a 20-day gap (different time of day).
      const manualExpiry = Moment().startOf('day').add(22, 'days').add(9, 'hours').valueOf()
      w.vm.$.setupState.onExpireTimeManualChange()
      w.vm.$.setupState.formValue = {
        ...w.vm.$.setupState.formValue,
        installAfterTime: installAfter,
        expireTime: manualExpiry,
      }
      await flushPromises()
      // Calendar gap = day(22) - day(2) = 20, time portions ignored.
      expect(w.vm.$.setupState.expiryPillDays).toBe(20)
    })
  })

  // Computer→Endpoint rename: the selection block only renders once a config
  // item is picked (isSelectedConfigItems), hence the patchIds seed.
  describe('endpoint terminology', () => {
    it('passes item-label="endpoint" to ComputerSelectionComponent', () => {
      const w = shallowMountWithPlugins(RemoteDeploymentForm, {
        props: baseProps({ defaultValue: { patchIds: [1, 2] } }),
      })
      const selection = w.findComponent({ name: 'ComputerSelectionComponent' })
      expect(selection.exists()).toBe(true)
      expect(selection.props('itemLabel')).toBe('endpoint')
    })
  })
})
