// Improvement 50439: Wait Until flags a saved reference to a deleted custom field.
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { flushPromises } from '@vue/test-utils'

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
import WaitUntilInput from '../wait-until-input.vue'

const reference = (path) => `$.ReferenceValueRest.{{n1.${path}}}`
const loadedFields = [{ value: 'request.100', label: 'Live', operators: [{ key: 'equal' }] }]

const mountIt = async ({ path = 'request.999', output = { model: 'request' }, ctx = {} } = {}) => {
  const canvasContext = {
    selectedNode: { nodeIdentifier: 'cur', moduleName: 'request' },
    allNodes: [{ nodeIdentifier: 'n1', output }],
    allConnections: [],
    fetchReferenceData: vi.fn(() => Promise.resolve({ qualifications: loadedFields })),
    customFieldsFetchedFor: { request: true },
    supportValueReferenceData: { models: { request: { qualifications: loadedFields } } },
    ...ctx,
  }
  const wrapper = shallowMountWithPlugins(WaitUntilInput, {
    props: {
      modelValue: {
        condition: {
          groups: [
            {
              operands: [{ qualification: reference(path), qualificationOriginType: 'reference' }],
            },
          ],
        },
      },
    },
    global: {
      provide: {
        canvasContext,
        workflowContext: { workflow: { moduleName: 'request', type: 'normal' } },
      },
    },
  })
  await flushPromises()
  return wrapper.vm.$.setupState.dynamicQualificationOptions.find(
    (o) => o.value === reference(path)
  )
}

describe('wait-until-input.vue archived reference field', () => {
  beforeEach(() => vi.clearAllMocks())

  it('flags a field that is gone from the loaded field list', async () => {
    await expect(mountIt()).resolves.toMatchObject({
      isArchivedField: true,
      fieldId: '999',
      lookupModule: 'request',
    })
  })

  it('does not flag a field that is still listed', async () => {
    const option = await mountIt({ path: 'request.100' })
    expect(option.isArchivedField).toBeUndefined()
  })

  it('does not flag a field before custom fields are loaded', async () => {
    const option = await mountIt({
      ctx: { customFieldsFetchedFor: {}, fetchReferenceData: vi.fn(() => Promise.resolve({})) },
    })
    expect(option.isArchivedField).toBeUndefined()
  })

  it.each(['request.subject', 'request.stage[0].999'])(
    'does not flag %s, which is not a custom field path',
    async (path) => {
      const option = await mountIt({ path })
      expect(option.isArchivedField).toBeUndefined()
    }
  )

  it("checks a catalog item's own field list and looks the name up there", async () => {
    await expect(
      mountIt({ output: { model: 'request', serviceCatalogId: 7 } })
    ).resolves.toMatchObject({
      isArchivedField: true,
      catalogItemId: 7,
      lookupModule: 'service_catalog',
    })
  })

  // The shared model lacks type-specific fields, so it cannot prove one was deleted.
  it('does not flag a typed node when its own field list fails to load', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const option = await mountIt({
      output: { model: 'request', serviceCatalogId: 7 },
      ctx: { fetchReferenceData: vi.fn(() => Promise.reject(new Error('500'))) },
    })
    expect(option.isArchivedField).toBeUndefined()
  })
})
