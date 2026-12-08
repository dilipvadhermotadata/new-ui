import { describe, it, expect, vi, beforeEach } from 'vitest'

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
import constants from '@/constants'
import RequestSignatureActionNode from '../request-signature-action-node.vue'
import RequestSignatureActionInput from '../request-signature-action-input.vue'

// Build provide where the workflow module and the selected-node module can
// differ, so we can assert which one wins in the `moduleName` computed.
// `nodeModuleName` is passed through verbatim — pass `null` to model a node
// that provides no module name (a default param would coerce `undefined`).
const buildProvide = ({ workflowContext = undefined, nodeModuleName = 'request' } = {}) => ({
  canvasContext: {
    selectedNode: { moduleName: nodeModuleName, attributes: { nodeActionPropKey: 'sign_doc' } },
    ensurePickerData: vi.fn(),
    allNodes: [],
  },
  workflowContext,
})

const mount = (provide, props = {}) =>
  shallowMountWithPlugins(RequestSignatureActionNode, {
    props: { modelValue: { actions: [{}] }, ...props },
    global: { provide },
  })

describe('request-signature-action-node.vue — moduleName resolution (TFS-42185)', () => {
  beforeEach(() => vi.clearAllMocks())

  it('prefers workflowContext.workflow.moduleName over the selected node moduleName', () => {
    const w = mount(
      buildProvide({
        workflowContext: { workflow: { moduleName: 'change' }, subModuleName: '' },
        nodeModuleName: 'request',
      })
    )
    expect(w.vm.$.setupState.moduleName).toBe('change')
  })

  it('falls back to node.moduleName when workflow.moduleName is undefined', () => {
    const w = mount(
      buildProvide({
        workflowContext: { workflow: {}, subModuleName: '' },
        nodeModuleName: 'request',
      })
    )
    expect(w.vm.$.setupState.moduleName).toBe('request')
  })

  it('falls back to node.moduleName when workflow is undefined', () => {
    const w = mount(
      buildProvide({
        workflowContext: { subModuleName: '' },
        nodeModuleName: 'asset',
      })
    )
    expect(w.vm.$.setupState.moduleName).toBe('asset')
  })

  it('falls back to node.moduleName when workflowContext is not provided at all', () => {
    const w = mount(buildProvide({ workflowContext: undefined, nodeModuleName: 'problem' }))
    expect(w.vm.$.setupState.moduleName).toBe('problem')
  })

  it('is undefined when neither workflow nor node provide a moduleName', () => {
    const w = mount(
      buildProvide({
        workflowContext: { workflow: {}, subModuleName: '' },
        nodeModuleName: null,
      })
    )
    expect(w.vm.$.setupState.moduleName).toBeFalsy()
  })

  it('forwards the resolved moduleName as the module-name prop to the input child', () => {
    const w = mount(
      buildProvide({
        workflowContext: { workflow: { moduleName: 'change' }, subModuleName: '' },
        nodeModuleName: 'request',
      })
    )
    const child = w.findComponent(RequestSignatureActionInput)
    expect(child.exists()).toBe(true)
    expect(child.props('moduleName')).toBe('change')
  })

  describe('selectedExecutionReferenceOutput takes priority over context', () => {
    it('resolves to the service_catalog constant when serviceCatalogId is present', () => {
      const w = mount(
        buildProvide({
          workflowContext: { workflow: { moduleName: 'change' }, subModuleName: '' },
          nodeModuleName: 'request',
        }),
        { selectedExecutionReferenceOutput: { serviceCatalogId: 42 } }
      )
      expect(w.vm.$.setupState.moduleName).toBe(constants.SERVICE_CATALOG)
    })

    it('serviceCatalogId wins even when assetModel/model are also present', () => {
      const w = mount(
        buildProvide({
          workflowContext: { workflow: { moduleName: 'change' }, subModuleName: '' },
        }),
        {
          selectedExecutionReferenceOutput: {
            serviceCatalogId: 7,
            assetModel: 'asset',
            model: 'incident',
          },
        }
      )
      expect(w.vm.$.setupState.moduleName).toBe(constants.SERVICE_CATALOG)
    })

    it('uses assetModel when there is no serviceCatalogId', () => {
      const w = mount(
        buildProvide({
          workflowContext: { workflow: { moduleName: 'change' }, subModuleName: '' },
          nodeModuleName: 'request',
        }),
        { selectedExecutionReferenceOutput: { assetModel: 'asset' } }
      )
      expect(w.vm.$.setupState.moduleName).toBe('asset')
    })

    it('uses model when there is no serviceCatalogId or assetModel', () => {
      const w = mount(
        buildProvide({
          workflowContext: { workflow: { moduleName: 'change' }, subModuleName: '' },
          nodeModuleName: 'request',
        }),
        { selectedExecutionReferenceOutput: { model: 'incident' } }
      )
      expect(w.vm.$.setupState.moduleName).toBe('incident')
    })

    it('assetModel wins over model', () => {
      const w = mount(buildProvide({ workflowContext: { workflow: {}, subModuleName: '' } }), {
        selectedExecutionReferenceOutput: { assetModel: 'asset', model: 'incident' },
      })
      expect(w.vm.$.setupState.moduleName).toBe('asset')
    })

    it('falls back to workflow/node context when the reference output is empty', () => {
      const w = mount(
        buildProvide({
          workflowContext: { workflow: { moduleName: 'change' }, subModuleName: '' },
          nodeModuleName: 'request',
        }),
        { selectedExecutionReferenceOutput: {} }
      )
      expect(w.vm.$.setupState.moduleName).toBe('change')
    })

    it('forwards the reference-derived moduleName to the input child', () => {
      const w = mount(
        buildProvide({
          workflowContext: { workflow: { moduleName: 'change' }, subModuleName: '' },
        }),
        { selectedExecutionReferenceOutput: { serviceCatalogId: 1 } }
      )
      const child = w.findComponent(RequestSignatureActionInput)
      expect(child.props('moduleName')).toBe(constants.SERVICE_CATALOG)
    })
  })
})
