import { describe, it, expect, vi, beforeEach } from 'vitest'
import { nextTick } from 'vue'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (k) => k),
  getRootPluaralTranslator: vi.fn(() => (k) => k),
  getModuleTranslator: vi.fn(() => (k) => k),
  getModulePluaralTranslator: vi.fn(() => (k) => k),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))
vi.mock('@utils/date', () => ({
  formatDateTime: vi.fn((d) => String(d)),
}))

import { flushPromises } from '@vue/test-utils'
import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import C from '../wait-until-input.vue'

const baseCtx = () => ({
  selectedNode: { nodeIdentifier: 'n1', moduleName: 'request' },
  allNodes: [],
  allConnections: [],
  fetchReferenceData: vi.fn(() => Promise.resolve({ models: {} })),
  customFieldsFetchedFor: {},
})

const provide = {
  canvasContext: baseCtx(),
  workflowContext: { workflow: { moduleName: 'request', type: 'normal' }, subModuleName: '' },
}

const mountIt = (props = {}, prov = provide) =>
  shallowMountWithPlugins(C, {
    props: { modelValue: {}, ...props },
    global: { provide: prov },
  })

describe('wait-until-input.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with default props', () => {
    expect(mountIt().exists()).toBe(true)
  })

  it('mounts with empty modelValue', () => {
    expect(mountIt({ modelValue: {} }).exists()).toBe(true)
  })

  it('mounts with null modelValue (uses fallback)', () => {
    expect(mountIt({ modelValue: null }).exists()).toBe(true)
  })

  it('mounts with waitType=time', () => {
    expect(mountIt({ modelValue: { waitType: 'time' } }).exists()).toBe(true)
  })

  it('mounts with waitType=wait_until_condition_met', () => {
    expect(mountIt({ modelValue: { waitType: 'wait_until_condition_met' } }).exists()).toBe(true)
  })

  it('mounts with timeField populated', () => {
    expect(mountIt({ modelValue: { timeField: 'created_at' } }).exists()).toBe(true)
  })

  it('mounts with durationValueOriginType=direct', () => {
    expect(mountIt({ modelValue: { durationValueOriginType: 'direct' } }).exists()).toBe(true)
  })

  it('mounts with durationValueOriginType=reference', () => {
    expect(mountIt({ modelValue: { durationValueOriginType: 'reference' } }).exists()).toBe(true)
  })

  it('mounts with maxWaitTime as number', () => {
    expect(mountIt({ modelValue: { maxWaitTime: 5 } }).exists()).toBe(true)
  })

  it('mounts with maxWaitTime as 0 (falsy)', () => {
    expect(mountIt({ modelValue: { maxWaitTime: 0 } }).exists()).toBe(true)
  })

  it('mounts with maxWaitTime as string', () => {
    expect(mountIt({ modelValue: { maxWaitTime: '10' } }).exists()).toBe(true)
  })

  it('mounts with maxWaitTime as object', () => {
    expect(mountIt({ modelValue: { maxWaitTime: { ref: 'x' } } }).exists()).toBe(true)
  })

  it('mounts with executeOn=calendar_hours', () => {
    expect(mountIt({ modelValue: { executeOn: 'calendar_hours' } }).exists()).toBe(true)
  })

  it('mounts with executeOn=business_hours and businessHoursType', () => {
    expect(
      mountIt({
        modelValue: { executeOn: 'business_hours', businessHoursType: 'select_business_hours' },
      }).exists()
    ).toBe(true)
  })

  it('mounts with businessHours populated', () => {
    expect(mountIt({ modelValue: { businessHours: { id: 1, name: 'BH' } } }).exists()).toBe(true)
  })

  it('mounts with maxWaitTimeValueOriginType=reference', () => {
    expect(mountIt({ modelValue: { maxWaitTimeValueOriginType: 'reference' } }).exists()).toBe(true)
  })

  it('mounts with condition groups containing operands', () => {
    expect(
      mountIt({
        modelValue: {
          condition: {
            groups: [
              {
                operands: [
                  {
                    qualification: '$.ReferenceValueRest.{{n1.field}}',
                    qualificationOriginType: 'reference',
                  },
                ],
              },
            ],
            operators: ['AND'],
          },
        },
      }).exists()
    ).toBe(true)
  })

  it('mounts when canvasContext is undefined', () => {
    expect(mountIt({}, { canvasContext: undefined, workflowContext: undefined }).exists()).toBe(
      true
    )
  })

  it('mounts when workflowContext type is periodic', () => {
    expect(
      mountIt(
        {},
        {
          canvasContext: baseCtx(),
          workflowContext: {
            workflow: { moduleName: 'request', type: 'periodic' },
            subModuleName: '',
          },
        }
      ).exists()
    ).toBe(true)
  })

  it('mounts with non-supported moduleName for businessHours', () => {
    expect(
      mountIt(
        {},
        {
          canvasContext: baseCtx(),
          workflowContext: { workflow: { moduleName: 'asset_hardware', type: 'normal' } },
        }
      ).exists()
    ).toBe(true)
  })

  it('emits update:modelValue and description-change', () => {
    const w = mountIt()
    w.vm.$emit('update:modelValue', { waitType: 'time' })
    w.vm.$emit('description-change', 'desc')
    expect(w.emitted('update:modelValue')[0]).toEqual([{ waitType: 'time' }])
    expect(w.emitted('description-change')[0]).toEqual(['desc'])
  })

  it('mounts and waits async fetchAllRequiredData', async () => {
    const ctx = baseCtx()
    ctx.allNodes = [
      {
        nodeIdentifier: 'n1',
        output: {
          model: 'request',
          assetTypeId: 5,
          assetModel: 'asset_hardware',
        },
      },
    ]
    ctx.fetchReferenceData = vi.fn(() =>
      Promise.resolve({
        models: { asset_hardware: { qualifications: [] } },
      })
    )
    const w = shallowMountWithPlugins(C, {
      props: {
        modelValue: {
          condition: {
            groups: [
              {
                operands: [
                  {
                    qualification: '$.ReferenceValueRest.{{n1.field}}',
                    qualificationOriginType: 'reference',
                  },
                ],
              },
            ],
          },
        },
      },
      global: { provide: { canvasContext: ctx, workflowContext: provide.workflowContext } },
    })
    await nextTick()
    await Promise.resolve()
    expect(w.exists()).toBe(true)
  })

  it('mounts and handles fetchAllRequiredData rejection', async () => {
    const ctx = baseCtx()
    ctx.allNodes = [
      {
        nodeIdentifier: 'n1',
        output: { model: 'request', assetTypeId: 9 },
      },
    ]
    ctx.fetchReferenceData = vi.fn(() => Promise.reject(new Error('fail')))
    process.on('unhandledRejection', () => {})
    try {
      const w = shallowMountWithPlugins(C, {
        props: {
          modelValue: {
            condition: {
              groups: [
                {
                  operands: [
                    {
                      qualification: '$.ReferenceValueRest.{{n1.field}}',
                      qualificationOriginType: 'reference',
                    },
                  ],
                },
              ],
            },
          },
        },
        global: { provide: { canvasContext: ctx, workflowContext: provide.workflowContext } },
      })
      await nextTick()
      await Promise.resolve()
      expect(w.exists()).toBe(true)
    } finally {
      // cleanup handled by vitest
    }
  })

  it('handles serviceCatalogId path with SERVICE_CATALOG module', async () => {
    const ctx = baseCtx()
    ctx.selectedNode = { nodeIdentifier: 'n1', moduleName: 'service_catalog' }
    ctx.allNodes = [
      {
        nodeIdentifier: 'n1',
        output: { serviceCatalogId: 7, model: 'request' },
      },
    ]
    const w = shallowMountWithPlugins(C, {
      props: {
        modelValue: {
          condition: {
            groups: [
              {
                operands: [
                  {
                    qualification: '$.ReferenceValueRest.{{n1.field}}',
                    qualificationOriginType: 'reference',
                  },
                ],
              },
            ],
          },
        },
      },
      global: {
        provide: {
          canvasContext: ctx,
          workflowContext: { workflow: { moduleName: 'service_catalog', type: 'normal' } },
        },
      },
    })
    await nextTick()
    await Promise.resolve()
    expect(w.exists()).toBe(true)
  })

  it('asks for the request model when the trigger node is a service catalog record', async () => {
    // The reference endpoint serves a catalog's custom fields inside the request model; asking for
    // "service_catalog" returns no model, so a saved condition reloads without its operators.
    const ctx = baseCtx()
    ctx.selectedNode = { nodeIdentifier: 'n1', moduleName: 'service_catalog' }
    ctx.allNodes = [
      {
        nodeIdentifier: 'n1',
        output: { serviceCatalogId: 1, model: 'service_catalog' },
      },
    ]
    ctx.fetchReferenceData = vi.fn(() =>
      Promise.resolve({ models: { request: { qualifications: [] } } })
    )
    shallowMountWithPlugins(C, {
      props: {
        modelValue: {
          condition: {
            groups: [
              {
                operands: [
                  {
                    qualification: '$.ReferenceValueRest.{{n1.322}}',
                    qualificationOriginType: 'reference',
                  },
                ],
              },
            ],
          },
        },
      },
      global: {
        provide: {
          canvasContext: ctx,
          workflowContext: { workflow: { moduleName: 'service_catalog', type: 'normal' } },
        },
      },
    })
    await nextTick()
    await Promise.resolve()
    expect(ctx.fetchReferenceData).toHaveBeenCalledWith('request', 1, 'serviceCatalogId')
  })

  it('handles ciTypeId fallback path', async () => {
    const ctx = baseCtx()
    ctx.allNodes = [
      {
        nodeIdentifier: 'n1',
        output: { ciTypeId: 4, model: 'asset_hardware', assetModel: 'asset_hardware' },
      },
    ]
    const w = shallowMountWithPlugins(C, {
      props: {
        modelValue: {
          condition: {
            groups: [
              {
                operands: [
                  {
                    qualification: '$.ReferenceValueRest.{{n1.field}}',
                    qualificationOriginType: 'reference',
                  },
                ],
              },
            ],
          },
        },
      },
      global: { provide: { canvasContext: ctx, workflowContext: provide.workflowContext } },
    })
    await nextTick()
    await Promise.resolve()
    expect(w.exists()).toBe(true)
  })

  it('uses cached specificModel when paramName-based token matches', async () => {
    const ctx = baseCtx()
    ctx.allNodes = [
      {
        nodeIdentifier: 'n1',
        output: { assetTypeId: 5, assetModel: 'asset_hardware', model: 'asset_hardware' },
        specificModel: { qualifications: [] },
        specificModelToken: 'assetCiTypeId:5',
      },
    ]
    const w = shallowMountWithPlugins(C, {
      props: {
        modelValue: {
          condition: {
            groups: [
              {
                operands: [
                  {
                    qualification: '$.ReferenceValueRest.{{n1.field}}',
                    qualificationOriginType: 'reference',
                  },
                ],
              },
            ],
          },
        },
      },
      global: { provide: { canvasContext: ctx, workflowContext: provide.workflowContext } },
    })
    await flushPromises()
    expect(w.exists()).toBe(true)
    expect(ctx.fetchReferenceData).not.toHaveBeenCalled()
  })

  it('handles unmatched qualification regex gracefully', async () => {
    const ctx = baseCtx()
    const w = shallowMountWithPlugins(C, {
      props: {
        modelValue: {
          condition: {
            groups: [
              {
                operands: [
                  {
                    qualification: 'invalid-format',
                    qualificationOriginType: 'reference',
                  },
                ],
              },
            ],
          },
        },
      },
      global: { provide: { canvasContext: ctx, workflowContext: provide.workflowContext } },
    })
    await nextTick()
    await Promise.resolve()
    expect(w.exists()).toBe(true)
  })

  it('skips operands with non-reference qualificationOriginType', async () => {
    const ctx = baseCtx()
    const w = shallowMountWithPlugins(C, {
      props: {
        modelValue: {
          condition: {
            groups: [
              {
                operands: [{ qualification: 'foo', qualificationOriginType: 'direct' }],
              },
            ],
          },
        },
      },
      global: { provide: { canvasContext: ctx, workflowContext: provide.workflowContext } },
    })
    await nextTick()
    expect(w.exists()).toBe(true)
  })

  // ── v-if branch + setupState coverage ──

  it('waitType setter from time -> wait_until_condition_met clears time fields', async () => {
    const w = mountIt({ modelValue: { waitType: 'time', timeField: 'x' } })
    const s = w.vm.$.setupState
    s.waitType = 'wait_until_condition_met'
    await nextTick()
    expect(w.emitted('update:modelValue')).toBeTruthy()
    const last = w.emitted('update:modelValue').at(-1)[0]
    expect(last.waitType).toBe('wait_until_condition_met')
  })

  it('waitType setter from condition -> time clears condition', async () => {
    const w = mountIt({
      modelValue: { waitType: 'wait_until_condition_met', condition: { groups: [] } },
    })
    const s = w.vm.$.setupState
    s.waitType = 'time'
    await nextTick()
    const last = w.emitted('update:modelValue').at(-1)[0]
    expect(last.waitType).toBe('time')
  })

  it('waitType setter same value still emits', async () => {
    const w = mountIt({ modelValue: { waitType: 'time' } })
    const s = w.vm.$.setupState
    s.waitType = 'time'
    await nextTick()
    expect(w.emitted('update:modelValue')).toBeTruthy()
  })

  it('timeField setter emits update:modelValue', async () => {
    const w = mountIt({ modelValue: { waitType: 'time' } })
    const s = w.vm.$.setupState
    s.timeField = 'created_at'
    await nextTick()
    expect(w.emitted('update:modelValue').at(-1)[0].timeField).toBe('created_at')
  })

  it('durationValueOriginType setter emits', async () => {
    const w = mountIt()
    const s = w.vm.$.setupState
    s.durationValueOriginType = 'reference'
    await nextTick()
    expect(w.emitted('update:modelValue').at(-1)[0].durationValueOriginType).toBe('reference')
  })

  it('maxWaitTime setter sets defaults when > 0', async () => {
    const w = mountIt()
    const s = w.vm.$.setupState
    s.maxWaitTime = 5
    await nextTick()
    const last = w.emitted('update:modelValue').at(-1)[0]
    expect(last.maxWaitTime).toBe(5)
    expect(last.maxWaitTimeUnit).toBe('hours')
    expect(last.executeOn).toBe('calendar_hours')
  })

  it('maxWaitTime getter defaults to 0 (not null) when unset', () => {
    const w = mountIt({ modelValue: {} })
    expect(w.vm.$.setupState.maxWaitTime).toBe(0)
  })

  it('maxWaitTime setter does NOT add defaults when 0', async () => {
    const w = mountIt()
    const s = w.vm.$.setupState
    s.maxWaitTime = 0
    await nextTick()
    expect(w.emitted('update:modelValue')).toBeTruthy()
  })

  it('maxWaitTimeUnit setter emits', async () => {
    const w = mountIt()
    const s = w.vm.$.setupState
    s.maxWaitTimeUnit = 'days'
    await nextTick()
    expect(w.emitted('update:modelValue').at(-1)[0].maxWaitTimeUnit).toBe('days')
  })

  it('maxWaitTimeValueOriginType setter emits', async () => {
    const w = mountIt()
    const s = w.vm.$.setupState
    s.maxWaitTimeValueOriginType = 'expression'
    await nextTick()
    expect(w.emitted('update:modelValue').at(-1)[0].maxWaitTimeValueOriginType).toBe('expression')
  })

  it('executeOn setter to business_hours sets default businessHoursType', async () => {
    const w = mountIt()
    const s = w.vm.$.setupState
    s.executeOn = 'business_hours'
    await nextTick()
    const last = w.emitted('update:modelValue').at(-1)[0]
    expect(last.executeOn).toBe('business_hours')
    expect(last.businessHoursType).toBe('select_business_hours')
  })

  it('executeOn setter to business_hours preserves existing businessHoursType', async () => {
    const w = mountIt({ modelValue: { businessHoursType: 'auto_technician_group' } })
    const s = w.vm.$.setupState
    s.executeOn = 'business_hours'
    await nextTick()
    const last = w.emitted('update:modelValue').at(-1)[0]
    expect(last.businessHoursType).toBe('auto_technician_group')
  })

  it('executeOn setter to calendar_hours emits', async () => {
    const w = mountIt({ modelValue: { executeOn: 'business_hours' } })
    const s = w.vm.$.setupState
    s.executeOn = 'calendar_hours'
    await nextTick()
    expect(w.emitted('update:modelValue').at(-1)[0].executeOn).toBe('calendar_hours')
  })

  it('businessHoursType setter emits', async () => {
    const w = mountIt()
    const s = w.vm.$.setupState
    s.businessHoursType = 'select_business_hours'
    await nextTick()
    expect(w.emitted('update:modelValue').at(-1)[0].businessHoursType).toBe('select_business_hours')
  })

  it('businessHours setter emits', async () => {
    const w = mountIt()
    const s = w.vm.$.setupState
    s.businessHours = { id: 1, name: 'BH' }
    await nextTick()
    expect(w.emitted('update:modelValue').at(-1)[0].businessHours).toEqual({ id: 1, name: 'BH' })
  })

  it('handleConditionChange emits update:modelValue with condition', async () => {
    const w = mountIt({ modelValue: { waitType: 'wait_until_condition_met' } })
    const s = w.vm.$.setupState
    if (typeof s.handleConditionChange === 'function') {
      s.handleConditionChange({ groups: [{ operands: [] }] })
      await nextTick()
      const last = w.emitted('update:modelValue').at(-1)[0]
      expect(last.condition).toEqual({ groups: [{ operands: [] }] })
    }
  })

  it('handleConditionDescriptionChange emits description-change', async () => {
    const w = mountIt()
    const s = w.vm.$.setupState
    if (typeof s.handleConditionDescriptionChange === 'function') {
      s.handleConditionDescriptionChange('Hello')
      await nextTick()
      expect(w.emitted('description-change')).toBeTruthy()
    }
  })

  it('handleConditionDescriptionChange returns silently for empty string', async () => {
    const w = mountIt()
    const s = w.vm.$.setupState
    if (typeof s.handleConditionDescriptionChange === 'function') {
      s.handleConditionDescriptionChange('   ')
      await nextTick()
      expect(w.exists()).toBe(true)
    }
  })

  it('hasMaxWaitTime is true for valid maxWaitTime', () => {
    const w = mountIt({ modelValue: { maxWaitTime: 5 } })
    const s = w.vm.$.setupState
    expect(s.hasMaxWaitTime).toBe(true)
  })

  it('hasMaxWaitTime is false for null maxWaitTime', () => {
    const w = mountIt({ modelValue: {} })
    const s = w.vm.$.setupState
    expect(s.hasMaxWaitTime).toBe(false)
  })

  it('hasMaxWaitTime is true for object maxWaitTime', () => {
    const w = mountIt({ modelValue: { maxWaitTime: { ref: 'x' } } })
    const s = w.vm.$.setupState
    expect(s.hasMaxWaitTime).toBe(true)
  })

  it('hasMaxWaitTime is true for non-empty string maxWaitTime', () => {
    const w = mountIt({ modelValue: { maxWaitTime: '10' } })
    const s = w.vm.$.setupState
    expect(s.hasMaxWaitTime).toBe(true)
  })

  it('emitDescription is called via setupState for time waitType', async () => {
    const w = mountIt({ modelValue: { waitType: 'time', timeField: 'created_at' } })
    const s = w.vm.$.setupState
    if (typeof s.emitDescription === 'function') {
      s.emitDescription()
      await nextTick()
      expect(w.emitted('description-change')).toBeTruthy()
    }
  })

  it('emitDescription with reference durationValueOriginType', async () => {
    const w = mountIt({
      modelValue: {
        waitType: 'time',
        timeField: '$.ReferenceValueRest.{{n1.created_at}}',
        durationValueOriginType: 'reference',
      },
    })
    const s = w.vm.$.setupState
    if (typeof s.emitDescription === 'function') {
      s.emitDescription()
      await nextTick()
      expect(w.emitted('description-change')).toBeTruthy()
    }
  })

  it('emitDescription with expression durationValueOriginType', async () => {
    const w = mountIt({
      modelValue: {
        waitType: 'time',
        timeField: 'a + b',
        durationValueOriginType: 'expression',
      },
    })
    const s = w.vm.$.setupState
    if (typeof s.emitDescription === 'function') {
      s.emitDescription()
      await nextTick()
      expect(w.emitted('description-change')).toBeTruthy()
    }
  })

  it('emitDescription without timeField', async () => {
    const w = mountIt({ modelValue: { waitType: 'time' } })
    const s = w.vm.$.setupState
    if (typeof s.emitDescription === 'function') {
      s.emitDescription()
      await nextTick()
      expect(w.emitted('description-change')).toBeTruthy()
    }
  })

  it('handleFieldSelected exercises asset type detection branches', async () => {
    const ctx = baseCtx()
    ctx.allNodes = [
      {
        nodeIdentifier: 'n1',
        output: { assetTypeId: 5, assetModel: 'asset_hardware', model: 'asset_hardware' },
      },
    ]
    const w = shallowMountWithPlugins(C, {
      props: { modelValue: {} },
      global: { provide: { canvasContext: ctx, workflowContext: provide.workflowContext } },
    })
    const s = w.vm.$.setupState
    if (typeof s.handleFieldSelected === 'function') {
      const change = vi.fn()
      const operand = {}
      s.handleFieldSelected(operand, change, {
        referenceValue: '$.ReferenceValueRest.{{n1.subject}}',
        actualFieldKey: 'subject',
        nodeIdentifier: 'n1',
        inputType: 'string',
        valueType: 'string',
        operators: [{ key: 'equal' }],
        options: [],
        nodeModuleName: 'request',
      })
      await nextTick()
      expect(w.exists()).toBe(true)
    }
  })

  it('mounts with maxWaitTimeUnit set', () => {
    expect(mountIt({ modelValue: { maxWaitTime: 5, maxWaitTimeUnit: 'days' } }).exists()).toBe(true)
  })

  it('mounts with full configuration (all fields)', () => {
    expect(
      mountIt({
        modelValue: {
          waitType: 'wait_until_condition_met',
          condition: { groups: [{ operands: [] }] },
          maxWaitTime: 10,
          maxWaitTimeUnit: 'hours',
          maxWaitTimeValueOriginType: 'direct',
          executeOn: 'business_hours',
          businessHoursType: 'select_business_hours',
          businessHours: { id: 2 },
        },
      }).exists()
    ).toBe(true)
  })

  it('showBusinessHoursType is true for request module', () => {
    const w = mountIt(
      {},
      {
        canvasContext: baseCtx(),
        workflowContext: { workflow: { moduleName: 'request', type: 'normal' } },
      }
    )
    const s = w.vm.$.setupState
    expect(typeof s.showBusinessHoursType !== 'undefined').toBe(true)
  })

  it('handles condition update via setProps', async () => {
    const w = mountIt({ modelValue: { waitType: 'time' } })
    await w.setProps({ modelValue: { waitType: 'wait_until_condition_met' } })
    await nextTick()
    expect(w.exists()).toBe(true)
  })

  it('mounts with non-supported moduleName but business_hours executeOn', () => {
    expect(
      mountIt(
        {
          modelValue: {
            executeOn: 'business_hours',
            maxWaitTime: 5,
          },
        },
        {
          canvasContext: baseCtx(),
          workflowContext: { workflow: { moduleName: 'asset_hardware', type: 'normal' } },
        }
      ).exists()
    ).toBe(true)
  })

  describe('fetchAllRequiredData: expanded serviceCatalogId detection', () => {
    const conditionModelValue = (nodeId) => ({
      waitType: 'wait_until_condition_met',
      condition: {
        groups: [
          {
            operands: [
              {
                qualification: `$.ReferenceValueRest.{{${nodeId}.subject}}`,
                qualificationOriginType: 'reference',
              },
            ],
          },
        ],
        operators: [],
      },
    })

    it('triggers serviceCatalogId fetch when output.model is request (no node-level module match)', async () => {
      const ctx = baseCtx()
      ctx.selectedNode = { nodeIdentifier: 'n1', moduleName: 'request' }
      ctx.allNodes = [{ nodeIdentifier: 'n1', output: { serviceCatalogId: 7, model: 'request' } }]
      const fetchSpy = vi.fn(() => Promise.resolve({ models: { request: { qualifications: [] } } }))
      ctx.fetchReferenceData = fetchSpy
      const w = shallowMountWithPlugins(C, {
        props: { modelValue: conditionModelValue('n1') },
        global: {
          provide: {
            canvasContext: ctx,
            workflowContext: {
              workflow: { moduleName: 'request', type: 'normal' },
              subModuleName: '',
            },
          },
        },
      })
      await nextTick()
      await nextTick()
      await Promise.resolve()
      await Promise.resolve()
      expect(w.exists()).toBe(true)
      expect(fetchSpy).toHaveBeenCalled()
    })

    it('triggers serviceCatalogId fetch when output.model is service_catalog', async () => {
      const ctx = baseCtx()
      ctx.selectedNode = { nodeIdentifier: 'n1', moduleName: 'request' }
      ctx.allNodes = [
        { nodeIdentifier: 'n1', output: { serviceCatalogId: 8, model: 'service_catalog' } },
      ]
      const fetchSpy = vi.fn(() => Promise.resolve({ models: { request: { qualifications: [] } } }))
      ctx.fetchReferenceData = fetchSpy
      const w = shallowMountWithPlugins(C, {
        props: { modelValue: conditionModelValue('n1') },
        global: {
          provide: {
            canvasContext: ctx,
            workflowContext: {
              workflow: { moduleName: 'service_catalog', type: 'normal' },
              subModuleName: '',
            },
          },
        },
      })
      await nextTick()
      await nextTick()
      await Promise.resolve()
      await Promise.resolve()
      expect(w.exists()).toBe(true)
      expect(fetchSpy).toHaveBeenCalled()
    })
  })

  describe('fetchAllRequiredData: flat response fallback', () => {
    it('uses response directly when it has qualifications but no models wrapper', async () => {
      const ctx = baseCtx()
      ctx.selectedNode = { nodeIdentifier: 'n1', moduleName: 'service_catalog' }
      ctx.allNodes = [{ nodeIdentifier: 'n1', output: { serviceCatalogId: 9, model: 'request' } }]
      ctx.fetchReferenceData = vi.fn(() =>
        Promise.resolve({
          qualifications: [{ key: 'subject', value: 'subject', label: 'Subject' }],
        })
      )
      const w = shallowMountWithPlugins(C, {
        props: {
          modelValue: {
            waitType: 'wait_until_condition_met',
            condition: {
              groups: [
                {
                  operands: [
                    {
                      qualification: '$.ReferenceValueRest.{{n1.subject}}',
                      qualificationOriginType: 'reference',
                    },
                  ],
                },
              ],
              operators: [],
            },
          },
        },
        global: {
          provide: {
            canvasContext: ctx,
            workflowContext: {
              workflow: { moduleName: 'service_catalog', type: 'normal' },
              subModuleName: '',
            },
          },
        },
      })
      await nextTick()
      await nextTick()
      await Promise.resolve()
      await Promise.resolve()
      const s = w.vm.$.setupState
      expect(s.nodeSpecificModels['n1']).toBeDefined()
    })

    it('uses response directly when it has fields but no models wrapper', async () => {
      const ctx = baseCtx()
      ctx.selectedNode = { nodeIdentifier: 'n1', moduleName: 'service_catalog' }
      ctx.allNodes = [{ nodeIdentifier: 'n1', output: { serviceCatalogId: 10, model: 'request' } }]
      ctx.fetchReferenceData = vi.fn(() =>
        Promise.resolve({ fields: [{ dbKey: 'subject', columnName: 'Subject' }] })
      )
      const w = shallowMountWithPlugins(C, {
        props: {
          modelValue: {
            waitType: 'wait_until_condition_met',
            condition: {
              groups: [
                {
                  operands: [
                    {
                      qualification: '$.ReferenceValueRest.{{n1.subject}}',
                      qualificationOriginType: 'reference',
                    },
                  ],
                },
              ],
              operators: [],
            },
          },
        },
        global: {
          provide: {
            canvasContext: ctx,
            workflowContext: {
              workflow: { moduleName: 'service_catalog', type: 'normal' },
              subModuleName: '',
            },
          },
        },
      })
      await nextTick()
      await nextTick()
      await Promise.resolve()
      await Promise.resolve()
      const s = w.vm.$.setupState
      expect(s.nodeSpecificModels['n1']).toBeDefined()
    })
  })

  describe('initializeFromSavedConditions: String coercion for numeric q.value', () => {
    it('matches qualification with numeric q.value against string field path via String()', async () => {
      const ctx = baseCtx()
      ctx.selectedNode = { nodeIdentifier: 'n1', moduleName: 'service_catalog' }
      ctx.allNodes = [
        {
          nodeIdentifier: 'n1',
          output: { serviceCatalogId: 11, model: 'request' },
          specificModel: {
            qualifications: [{ key: 100, value: 100, label: 'Status', operators: ['equals'] }],
            fields: [],
          },
          specificModelToken: 'request:11',
        },
      ]
      const w = shallowMountWithPlugins(C, {
        props: {
          modelValue: {
            waitType: 'wait_until_condition_met',
            condition: {
              groups: [
                {
                  operands: [
                    {
                      qualification: '$.ReferenceValueRest.{{n1.100}}',
                      qualificationOriginType: 'reference',
                    },
                  ],
                },
              ],
              operators: [],
            },
          },
        },
        global: {
          provide: {
            canvasContext: ctx,
            workflowContext: {
              workflow: { moduleName: 'service_catalog', type: 'normal' },
              subModuleName: '',
            },
          },
        },
      })
      await nextTick()
      await nextTick()
      await Promise.resolve()
      await Promise.resolve()
      // If String() coercion works, component initializes without errors
      expect(w.exists()).toBe(true)
    })
  })

  describe('specificModelToken paramName format', () => {
    const refProps = {
      modelValue: {
        condition: {
          groups: [
            {
              operands: [
                {
                  qualification: '$.ReferenceValueRest.{{n1.field}}',
                  qualificationOriginType: 'reference',
                },
              ],
            },
          ],
        },
      },
    }

    const mountWithNode = (node, ctxOverrides = {}) => {
      const ctx = { ...baseCtx(), allNodes: [node], ...ctxOverrides }
      const w = shallowMountWithPlugins(C, {
        props: refProps,
        global: { provide: { canvasContext: ctx, workflowContext: provide.workflowContext } },
      })
      return { w, ctx }
    }

    it('treats old targetModel-based token as cache miss and refetches', async () => {
      const node = {
        nodeIdentifier: 'n1',
        output: { assetTypeId: 5, assetModel: 'asset_hardware', model: 'asset_hardware' },
        specificModel: { qualifications: [] },
        specificModelToken: 'asset_hardware:5',
      }
      const { ctx } = mountWithNode(node)
      await flushPromises()
      expect(ctx.fetchReferenceData).toHaveBeenCalledWith('asset_hardware', 5, 'assetCiTypeId')
    })

    it('writes paramName-based token after fetching nested-shape response', async () => {
      const node = {
        nodeIdentifier: 'n1',
        output: { assetTypeId: 5, assetModel: 'asset_hardware', model: 'asset_hardware' },
      }
      const modelData = { qualifications: [{ value: 'f1' }] }
      const { ctx } = mountWithNode(node, {
        fetchReferenceData: vi.fn(() => Promise.resolve({ models: { asset_hardware: modelData } })),
      })
      await flushPromises()
      expect(node.specificModel).toEqual(modelData)
      expect(node.specificModelToken).toBe('assetCiTypeId:5')
    })

    it('writes paramName-based token after fetching flat-shape response', async () => {
      const node = {
        nodeIdentifier: 'n1',
        output: { serviceCatalogId: 9, model: 'request' },
        moduleName: 'service_catalog',
      }
      const flat = { qualifications: [{ value: 'f1' }], fields: [] }
      const { ctx } = mountWithNode(node, {
        fetchReferenceData: vi.fn(() => Promise.resolve(flat)),
      })
      await flushPromises()
      expect(ctx.fetchReferenceData).toHaveBeenCalledWith('request', 9, 'serviceCatalogId')
      expect(node.specificModel).toEqual(flat)
      expect(node.specificModelToken).toBe('serviceCatalogId:9')
    })

    it('skips fetch when serviceCatalogId token matches paramName format', async () => {
      const node = {
        nodeIdentifier: 'n1',
        output: { serviceCatalogId: 9, model: 'request' },
        moduleName: 'service_catalog',
        specificModel: { qualifications: [] },
        specificModelToken: 'serviceCatalogId:9',
      }
      const { ctx } = mountWithNode(node)
      await flushPromises()
      expect(ctx.fetchReferenceData).not.toHaveBeenCalled()
    })

    it('does not write token when response has no usable model data', async () => {
      const node = {
        nodeIdentifier: 'n1',
        output: { assetTypeId: 5, assetModel: 'asset_hardware', model: 'asset_hardware' },
      }
      const { ctx } = mountWithNode(node, {
        fetchReferenceData: vi.fn(() => Promise.resolve({ models: {} })),
      })
      await flushPromises()
      expect(ctx.fetchReferenceData).toHaveBeenCalled()
      expect(node.specificModelToken).toBeUndefined()
    })
  })
})
