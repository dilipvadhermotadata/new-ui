import { describe, it, expect, vi } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (k) => k),
  getRootPluaralTranslator: vi.fn(() => (k) => k),
  getModuleTranslator: vi.fn(() => (k) => k),
  getModulePluaralTranslator: vi.fn(() => (k) => k),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import DeployPackageActionInput from '../deploy-package-action-input.vue'

const provide = {
  canvasContext: { selectedNode: {}, allNodes: [], dynamicModels: {} },
  workflowContext: { workflow: { moduleName: 'request' }, subModuleName: '' },
}

const mountWith = (modelValue) =>
  shallowMountWithPlugins(DeployPackageActionInput, {
    props: { moduleName: 'request', modelValue },
    global: { provide },
  })

describe('deploy-package "Notify to" origin type', () => {
  // The origin is not persisted, so it has to be recognised from the stored value.
  // Reopening on Direct binds a reference string to the technician picker, which
  // renders an empty, unclickable field.
  it('reopens a saved reference on the Reference origin', () => {
    const w = mountWith({
      action: 'install',
      notifiedTechnicians: ['$.ReferenceValueRest.{{n1.request.technicianId}}'],
    })
    expect(w.vm.$.setupState.notifiedTechniciansValueOriginType).toBe('reference')
  })

  it('keeps a directly picked technician on the Direct origin', () => {
    const w = mountWith({ action: 'install', notifiedTechnicians: [12, 34] })
    expect(w.vm.$.setupState.notifiedTechniciansValueOriginType).toBe('direct')
  })

  it('defaults to Direct when nothing is set', () => {
    const w = mountWith({ action: 'install' })
    expect(w.vm.$.setupState.notifiedTechniciansValueOriginType).toBe('direct')
  })
})
