import { describe, it, expect, vi, beforeEach } from 'vitest'
import { defineComponent, h, inject, nextTick } from 'vue'
import { mount, flushPromises } from '@vue/test-utils'

vi.mock('vue-router', () => ({
  useRoute: () => ({ name: 'test' }),
}))

vi.mock('@utils/emitter', () => ({
  default: { on: vi.fn(), off: vi.fn(), emit: vi.fn() },
}))

vi.mock('@modules/form-rules/form-rules-api', () => ({
  getFormRulesApi: vi.fn().mockResolvedValue({ items: [] }),
}))

vi.mock('@data/form', () => ({
  flattenFields: (f) => f || [],
  mandatorySystemFields: [],
  getFieldIds: () => [],
}))

const executeQualificationMock = vi.fn(() => true)
vi.mock('@data/qualification-execution', () => ({
  executeQualification: (...args) => executeQualificationMock(...args),
  performActions: vi.fn(() => ({})),
}))

vi.mock('@modules/ticket/ticket-api', () => ({
  getApi: vi.fn().mockResolvedValue({}),
}))

vi.mock('@state/preference/preferenceStore', () => ({
  usePreferenceStore: () => ({}),
}))

vi.mock('@state/form/helpers', () => ({
  useFormComputed: () => new Proxy({}, { get: () => () => [] }),
}))

vi.mock('@utils/auth', () => ({
  isLoggedIn: () => true,
}))

vi.mock('@state/auth/helpers', () => ({
  useAuthComputed: () => ({ isPortalLogin: { value: false } }),
}))

vi.mock('@data/form-rules', () => ({
  eventTypeMap: { change: 'on_field_change' },
  formRulesSupportedModules: ['request', 'change', 'task', 'problem', 'asset'],
  formRulesTabMap: () => ({}),
}))

vi.mock('@modules/service-catalog/utils/requester-field-data', () => ({
  changeExteranSystemField: () => [],
  assetExteranSystemField: () => [],
  linkAssetIdsField: () => ({ id: 'linkAssetIds' }),
  linkCiIdsField: () => ({ id: 'linkCiIds' }),
}))

vi.mock('@modules/users/users-api', () => ({
  getGlobalUserApi: vi.fn().mockResolvedValue({}),
}))

vi.mock('@modules/form/custom-script-api', () => ({
  searchCustomScriptApi: vi.fn().mockResolvedValue({ items: [] }),
}))

vi.mock('@constants', () => ({
  default: {
    REQUEST: 'request',
    SERVICE_CATALOG: 'service_catalog',
    CHANGE: 'change',
    ASSET: 'asset',
    TASK: 'task',
    PROBLEM: 'problem',
  },
}))

import FormRulesProvider from '../form-rules-provider.vue'

// Child component that injects formRulesContext and reports it to a capture fn,
// so tests can drive executeFormRules / read updatedResource directly.
function makeContextProbe(onCapture) {
  return defineComponent({
    name: 'ContextProbe',
    setup() {
      const ctx = inject('formRulesContext')
      if (ctx) onCapture(ctx)
      return () => h('div', 'probe')
    },
  })
}

async function mountProvider(moduleName = 'request') {
  let capturedCtx = null
  const Probe = makeContextProbe((ctx) => {
    capturedCtx = ctx
  })
  const wrapper = mount(FormRulesProvider, {
    props: { moduleName },
    slots: { default: () => h(Probe) },
  })
  // Slot lives behind v-if="showContent" — flipped only after getFormRules() and
  // getCustomScripts() chains both resolve. Loop a few flushes until probe captures ctx.
  for (let i = 0; i < 10; i++) {
    await flushPromises()
    await nextTick()
    if (capturedCtx) {
      return { wrapper, ctx: capturedCtx }
    }
  }
  throw new Error('FormRulesProvider slot never rendered — showContent stayed false')
}

describe('FormRulesProvider', () => {
  beforeEach(() => {
    executeQualificationMock.mockClear()
  })

  it('renders without errors', () => {
    const wrapper = mount(FormRulesProvider, {
      props: { moduleName: 'request' },
      slots: { default: '<div>content</div>' },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct default props', () => {
    const wrapper = mount(FormRulesProvider, {
      props: { moduleName: 'request' },
    })
    expect(wrapper.props('parentResourceId')).toBeUndefined()
    expect(wrapper.props('customFields')).toBeUndefined()
    expect(wrapper.props('checkAnyRuleExistOrNot')).toBe(false)
  })

  // Regression coverage for the form-rule qualification bug where backend added a new
  // `request.sourceId` qualification and the consumer form's qualification evaluator
  // was getting `sourceId: undefined` because `pickResourceFieldValue` stripped it.
  describe('pickResourceFieldValue (via executeFormRules)', () => {
    it('preserves sourceId on the resource passed to qualification evaluation (request module)', async () => {
      const { ctx } = await mountProvider('request')
      expect(ctx).toBeTruthy()

      await ctx.executeFormRules({
        id: 42,
        sourceId: 5,
        requestType: 'incident',
        priorityId: 9,
      })

      // updatedResource is what gets handed to executeQualification — must include sourceId.
      expect(ctx.updatedResource.sourceId).toBe(5)
      expect(ctx.updatedResource.id).toBe(42)
      expect(ctx.updatedResource.requestType).toBe('incident')
    })

    it('does NOT preserve sourceId for non-Request modules (scoped to Request)', async () => {
      // sourceId allow-listing is intentionally scoped to the Request module.
      // For other modules (e.g. Change), the picked resource must NOT carry sourceId
      // unless their own form-fields array explicitly includes it.
      const { ctx } = await mountProvider('change')

      await ctx.executeFormRules({
        id: 7,
        sourceId: 3,
        changeManager: 'alice',
      })

      expect(ctx.updatedResource).not.toHaveProperty('sourceId')
      expect(ctx.updatedResource.changeManager).toBe('alice')
    })

    it('strips unrelated keys that are not in the allow-list', async () => {
      const { ctx } = await mountProvider('request')

      await ctx.executeFormRules({
        id: 1,
        sourceId: 2,
        someUnrelatedField: 'should-be-dropped',
      })

      expect(ctx.updatedResource.sourceId).toBe(2)
      expect(ctx.updatedResource).not.toHaveProperty('someUnrelatedField')
    })

    it('preserves sourceId for the on_form_load event (Google Chat default scenario)', async () => {
      // Scenario: form rule event = On Form Load, qualification = Source IN [Google Chat].
      // When the Request create form loads with formValue.sourceId already set to the
      // Google Chat source ID, the picked resource handed to the evaluator must carry
      // that sourceId — otherwise the rule sees sourceId=undefined and skips the action.
      const GOOGLE_CHAT_ID = 7
      const { ctx } = await mountProvider('request')

      await ctx.executeFormRules(
        { id: undefined, sourceId: GOOGLE_CHAT_ID, requestType: 'incident' },
        { eventType: 'on_form_load' }
      )

      expect(ctx.updatedResource.sourceId).toBe(GOOGLE_CHAT_ID)
    })

    it('omits sourceId from the picked resource when the form has no source value (no crash)', async () => {
      const { ctx } = await mountProvider('request')

      await ctx.executeFormRules({ id: 1, requesterId: 99 })

      // Pick silently ignores missing keys — sourceId should be absent, not null/undefined.
      expect(ctx.updatedResource).not.toHaveProperty('sourceId')
      expect(ctx.updatedResource.requesterId).toBe(99)
    })
  })
})
