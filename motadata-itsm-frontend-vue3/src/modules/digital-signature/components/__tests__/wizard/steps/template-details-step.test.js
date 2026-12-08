/**
 * Test type: Component — template-details-step.vue
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'

const searchProvidersApiMock = vi.fn()
// The source file imports via '../../../digital-signature-api'. From this test file
// the same module resolves via '@/modules/digital-signature/digital-signature-api'.
vi.mock('@/modules/digital-signature/digital-signature-api', () => ({
  searchProvidersApi: (...args) => searchProvidersApiMock(...args),
}))

vi.mock('@/components/data-picker/service-catalog-picker.vue', () => ({
  default: {
    name: 'ServiceCatalogPicker',
    props: ['modelValue', 'status', 'disabled', 'asInput'],
    template: '<div class="stub-ServiceCatalogPicker" />',
  },
}))

import TemplateDetailsStep from '../../../wizard/steps/template-details-step.vue'

const baseModel = () => ({
  name: '',
  description: '',
  module: 'request',
  provider: undefined,
  providerId: undefined,
  refModel: 'request',
  serviceCatalogId: 0,
})

function build(modelValue = baseModel()) {
  return mount(TemplateDetailsStep, {
    props: { modelValue },
  })
}

describe('template-details-step', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    searchProvidersApiMock.mockResolvedValue({ items: [{ id: 1, name: 'P1' }] })
  })

  it('renders without errors', async () => {
    const wrapper = build()
    await nextTick()
    expect(wrapper.exists()).toBe(true)
  })

  it('on mount, fetchProviders is called and providerOptions is built', async () => {
    const wrapper = build()
    await nextTick()
    await Promise.resolve()
    await nextTick()
    expect(searchProvidersApiMock).toHaveBeenCalledWith(undefined, 1000)
    expect(wrapper.vm.providerOptions).toEqual([{ value: 1, text: 'P1' }])
  })

  it('auto-selects first provider when modelValue.id is missing and no providerId set', async () => {
    const wrapper = build()
    await nextTick()
    await Promise.resolve()
    await nextTick()
    const last = wrapper.emitted('update:modelValue').slice(-1)[0][0]
    expect(last.providerId).toBe(1)
  })

  it('does NOT auto-select when modelValue has an id (edit mode)', async () => {
    const wrapper = build({ ...baseModel(), id: 9 })
    await nextTick()
    await Promise.resolve()
    await nextTick()
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
  })

  it('updateField("name", "T") emits an update with name set', async () => {
    const wrapper = build()
    await nextTick()
    await Promise.resolve()
    await nextTick()
    wrapper.vm.updateField('name', 'T')
    const last = wrapper.emitted('update:modelValue').slice(-1)[0][0]
    expect(last.name).toBe('T')
  })

  it('updateField("module", "change") sets refModel="CHANGE" and clears serviceCatalogId', async () => {
    const wrapper = build({ ...baseModel(), serviceCatalogId: 7 })
    await nextTick()
    await Promise.resolve()
    await nextTick()
    wrapper.vm.updateField('module', 'change')
    const last = wrapper.emitted('update:modelValue').slice(-1)[0][0]
    expect(last.module).toBe('change')
    expect(last.refModel).toBe('CHANGE')
    expect(last.serviceCatalogId).toBe(0)
  })

  it('updateField("module", "service_catalog") preserves serviceCatalogId', async () => {
    const wrapper = build({ ...baseModel(), serviceCatalogId: 7 })
    await nextTick()
    await Promise.resolve()
    await nextTick()
    wrapper.vm.updateField('module', 'service_catalog')
    const last = wrapper.emitted('update:modelValue').slice(-1)[0][0]
    expect(last.refModel).toBe('SERVICE_CATALOG')
    expect(last.serviceCatalogId).toBe(7)
  })

  it('updateField("providerId", "5") coerces to Number on provider', async () => {
    const wrapper = build()
    await nextTick()
    await Promise.resolve()
    await nextTick()
    wrapper.vm.updateField('providerId', '5')
    const last = wrapper.emitted('update:modelValue').slice(-1)[0][0]
    expect(last.provider).toBe(5)
  })

  it('updateField("serviceCatalogId", "12") coerces to Number', async () => {
    const wrapper = build()
    await nextTick()
    await Promise.resolve()
    await nextTick()
    wrapper.vm.updateField('serviceCatalogId', '12')
    const last = wrapper.emitted('update:modelValue').slice(-1)[0][0]
    expect(last.serviceCatalogId).toBe(12)
  })

  it('onModuleChange emits "change-module"', () => {
    const wrapper = build()
    wrapper.vm.onModuleChange()
    expect(wrapper.emitted('change-module')).toBeTruthy()
  })

  it('handleSubmit emits "submit" when validate is truthy', async () => {
    const wrapper = build()
    await nextTick()
    wrapper.vm.formRef = { validate: vi.fn().mockResolvedValue(true) }
    await wrapper.vm.handleSubmit()
    expect(wrapper.emitted('submit')).toBeTruthy()
  })

  it('handleSubmit does NOT emit when validate fails', async () => {
    const wrapper = build()
    await nextTick()
    wrapper.vm.formRef = { validate: vi.fn().mockResolvedValue(false) }
    await wrapper.vm.handleSubmit()
    expect(wrapper.emitted('submit')).toBeUndefined()
  })

  it('exposes validate() function via defineExpose', async () => {
    const wrapper = build()
    await nextTick()
    expect(typeof wrapper.vm.validate).toBe('function')
  })

  it('falls back to empty providers list when API rejects', async () => {
    searchProvidersApiMock.mockRejectedValueOnce(new Error('boom'))
    const wrapper = build()
    await nextTick()
    await Promise.resolve()
    await nextTick()
    expect(wrapper.vm.providers).toEqual([])
  })
})

/** The rendered form: every field's update path, and the conditional service row. */
describe('template-details-step form fields', () => {
  const stubs = {
    FlotoForm: {
      name: 'FlotoForm',
      emits: ['submit'],
      template: '<form><slot /><slot name="submit" /></form>',
    },
    FlotoFormItem: {
      name: 'FlotoFormItem',
      props: {
        modelValue: { type: null, default: undefined },
        label: { type: String, default: '' },
        rules: { type: null, default: undefined },
      },
      emits: ['update:modelValue'],
      template: '<div class="fi"><slot /></div>',
    },
    FlotoModuleSelector: {
      name: 'FlotoModuleSelector',
      props: {
        modelValue: { type: String, default: '' },
        availableModules: { type: Array, default: () => [] },
        disabled: { type: Boolean, default: false },
      },
      emits: ['update:modelValue', 'change'],
      template: '<div class="ms" />',
    },
    FlotoDropdownPicker: {
      name: 'FlotoDropdownPicker',
      props: {
        modelValue: { type: null, default: undefined },
        options: { type: Array, default: () => [] },
        disabled: { type: Boolean, default: false },
      },
      emits: ['update:modelValue'],
      template: '<div class="dp" />',
    },
    MRow: { template: '<div><slot /></div>' },
    MCol: { template: '<div><slot /></div>' },
  }

  /**
   * Mount and let onMounted(fetchProviders) settle. It auto-selects the first
   * provider and emits update:modelValue, so without settling first that
   * emission would be the one lastModel() reads.
   */
  const mountForm = async (modelValue = baseModel()) => {
    const wrapper = mount(TemplateDetailsStep, { props: { modelValue }, global: { stubs } })
    await nextTick()
    await Promise.resolve()
    await nextTick()
    return wrapper
  }

  const itemByLabel = (w, label) =>
    w.findAllComponents({ name: 'FlotoFormItem' }).find((c) => c.props('label') === label)

  const lastModel = (w) => w.emitted('update:modelValue').at(-1)[0]

  beforeEach(() => {
    vi.clearAllMocks()
    searchProvidersApiMock.mockResolvedValue({ items: [{ id: 1, name: 'P1' }] })
  })

  it('updates the name and description from their fields', async () => {
    const wrapper = await mountForm()

    await itemByLabel(wrapper, 'template_name').vm.$emit('update:modelValue', 'NDA')
    expect(lastModel(wrapper).name).toBe('NDA')

    await itemByLabel(wrapper, 'template_description').vm.$emit('update:modelValue', 'desc')
    expect(lastModel(wrapper).description).toBe('desc')
  })

  it('requires a name, module and provider', async () => {
    const wrapper = await mountForm()
    expect(itemByLabel(wrapper, 'template_name').props('rules')).toBe('required')
    expect(itemByLabel(wrapper, 'module').props('rules')).toBe('required')
    expect(itemByLabel(wrapper, 'provider').props('rules')).toBe('required')
  })

  it('offers the five supported modules', async () => {
    const wrapper = await mountForm()
    expect(
      wrapper.findComponent({ name: 'FlotoModuleSelector' }).props('availableModules')
    ).toEqual(['request', 'service_catalog', 'change', 'purchase', 'contract'])
  })

  it('maps the chosen module onto refModel and clears any service catalog', async () => {
    const wrapper = await mountForm({ ...baseModel(), serviceCatalogId: 55 })

    await wrapper
      .findComponent({ name: 'FlotoModuleSelector' })
      .vm.$emit('update:modelValue', 'change')

    expect(lastModel(wrapper)).toMatchObject({
      module: 'change',
      refModel: 'CHANGE',
      serviceCatalogId: 0,
    })
  })

  it('keeps the service catalog when the module stays service_catalog', async () => {
    const wrapper = await mountForm({
      ...baseModel(),
      module: 'service_catalog',
      serviceCatalogId: 55,
    })

    await wrapper
      .findComponent({ name: 'FlotoModuleSelector' })
      .vm.$emit('update:modelValue', 'service_catalog')

    expect(lastModel(wrapper).serviceCatalogId).toBe(55)
  })

  it('falls back to the REQUEST ref model for an unknown module', async () => {
    const wrapper = await mountForm()

    await wrapper
      .findComponent({ name: 'FlotoModuleSelector' })
      .vm.$emit('update:modelValue', 'nope')

    expect(lastModel(wrapper).refModel).toBe('REQUEST')
  })

  it('reports a module change up to the wizard', async () => {
    const wrapper = await mountForm()

    await wrapper.findComponent({ name: 'FlotoModuleSelector' }).vm.$emit('change')

    expect(wrapper.emitted('change-module')).toHaveLength(1)
  })

  it('locks the module and service pickers once the template exists', async () => {
    const wrapper = await mountForm({ ...baseModel(), id: 7, module: 'service_catalog' })
    await nextTick()

    expect(wrapper.findComponent({ name: 'FlotoModuleSelector' }).props('disabled')).toBe(true)
    expect(wrapper.findComponent({ name: 'ServiceCatalogPicker' }).props('disabled')).toBe(true)
  })

  it('keeps the provider picker editable once the template exists', async () => {
    const wrapper = await mountForm({ ...baseModel(), id: 7, providerId: 1 })
    await nextTick()

    expect(wrapper.findComponent({ name: 'FlotoDropdownPicker' }).props('disabled')).toBe(false)
  })

  it('disables the provider picker only while providers are loading', async () => {
    let resolveProviders
    searchProvidersApiMock.mockReturnValueOnce(
      new Promise((resolve) => {
        resolveProviders = resolve
      })
    )
    const wrapper = mount(TemplateDetailsStep, {
      props: { modelValue: { ...baseModel(), id: 7, providerId: 1 } },
      global: { stubs },
    })
    await nextTick()
    expect(wrapper.findComponent({ name: 'FlotoDropdownPicker' }).props('disabled')).toBe(true)

    resolveProviders({ items: [{ id: 1, name: 'P1' }] })
    await nextTick()
    await Promise.resolve()
    await nextTick()
    expect(wrapper.findComponent({ name: 'FlotoDropdownPicker' }).props('disabled')).toBe(false)
  })

  it('lets the provider be changed on an existing template', async () => {
    const wrapper = await mountForm({ ...baseModel(), id: 7, providerId: 1 })

    await wrapper.findComponent({ name: 'FlotoDropdownPicker' }).vm.$emit('update:modelValue', '3')

    expect(lastModel(wrapper)).toMatchObject({ providerId: '3', provider: 3, id: 7 })
  })

  it('mirrors the provider id into a numeric provider field', async () => {
    const wrapper = await mountForm()

    await wrapper.findComponent({ name: 'FlotoDropdownPicker' }).vm.$emit('update:modelValue', '4')

    expect(lastModel(wrapper)).toMatchObject({ providerId: '4', provider: 4 })
  })

  it('clears the provider field when the provider is unset', async () => {
    const wrapper = await mountForm()

    await wrapper.findComponent({ name: 'FlotoDropdownPicker' }).vm.$emit('update:modelValue', '')

    expect(lastModel(wrapper).provider).toBeUndefined()
  })

  it('shows the service row only for a service_catalog template', async () => {
    const other = await mountForm()
    expect(other.findComponent({ name: 'ServiceCatalogPicker' }).exists()).toBe(false)

    const catalog = await mountForm({ ...baseModel(), module: 'service_catalog' })
    expect(catalog.findComponent({ name: 'ServiceCatalogPicker' }).exists()).toBe(true)
  })

  it('requires a non-zero service catalog for a service_catalog template', async () => {
    const wrapper = await mountForm({ ...baseModel(), module: 'service_catalog' })
    expect(itemByLabel(wrapper, 'service_catalog').props('rules')).toBe('required|nonzero')
  })

  it('coerces the chosen service catalog to a number, and 0 when cleared', async () => {
    const wrapper = await mountForm({ ...baseModel(), module: 'service_catalog' })

    await wrapper
      .findComponent({ name: 'ServiceCatalogPicker' })
      .vm.$emit('update:modelValue', '12')
    expect(lastModel(wrapper).serviceCatalogId).toBe(12)

    await wrapper.findComponent({ name: 'ServiceCatalogPicker' }).vm.$emit('update:modelValue', '')
    expect(lastModel(wrapper).serviceCatalogId).toBe(0)
  })

  it('submits only when the form validates', async () => {
    const wrapper = await mountForm()
    wrapper.vm.$.setupState.formRef = { validate: vi.fn().mockResolvedValue(true) }

    await wrapper.findComponent({ name: 'FlotoForm' }).vm.$emit('submit')
    await nextTick()

    expect(wrapper.emitted('submit')).toHaveLength(1)
  })

  it('does not submit when validation fails', async () => {
    const wrapper = await mountForm()
    wrapper.vm.$.setupState.formRef = { validate: vi.fn().mockResolvedValue(false) }

    await wrapper.findComponent({ name: 'FlotoForm' }).vm.$emit('submit')
    await nextTick()

    expect(wrapper.emitted('submit')).toBeUndefined()
  })
})
