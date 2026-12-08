import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { ref } from 'vue'

const availableModulesRef = ref([])
const fetchStatusMock = vi.fn()

vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({ availableModules: availableModulesRef }),
}))

vi.mock('@/state/status/helpers', () => ({
  useStatusMethods: () => ({ fetch: fetchStatusMock }),
}))

vi.mock('@/data/approval', () => ({
  ApprovalTypeOptions: () => [
    { label: 'unanimous', value: 'unanimous' },
    { label: 'majority', value: 'majority' },
    { label: 'first_approval', value: 'first_approval' },
    { label: 'anyone', value: 'anyone' },
  ],
}))

import ApprovalSettingsForm from '../../components/approval-settings-form.vue'

const buildSettings = (overrides = {}) => ({
  approvalType: 'unanimous',
  allowToCreateManualApproval: false,
  noteRequiredToReject: false,
  allowAddNoteOnApprovingRejectingApproval: false,
  skipRequesterAsApprover: false,
  allowToUpdateSRFieldAfterApproval: false,
  responseRequiredFromAllApprovers: false,
  decisionTypesForResponseRequiredFromAllApprovers: [],
  ...overrides,
})

const mountSettings = ({ settings = {}, resetForm = vi.fn() } = {}) =>
  mount(ApprovalSettingsForm, {
    props: { settings: buildSettings(settings), resetForm },
    global: {
      stubs: {
        FlotoFormItem: {
          name: 'FlotoFormItem',
          props: ['label', 'rules', 'modelValue'],
          emits: ['update:modelValue'],
          template: '<div class="stub-FlotoFormItem"><slot /></div>',
        },
        FlotoStatusPicker: {
          name: 'FlotoStatusPicker',
          props: ['modelValue', 'excludedStatus', 'moduleName', 'asInput'],
          emits: ['update:modelValue'],
          template: '<div class="stub-FlotoStatusPicker" :data-module-name="moduleName"></div>',
        },
        FlotoDropdownPicker: {
          name: 'FlotoDropdownPicker',
          props: ['modelValue', 'options', 'multiple', 'asInput', 'searchable'],
          emits: ['update:modelValue'],
          template: '<div class="stub-FlotoDropdownPicker"></div>',
        },
        MRadioGroup: {
          name: 'MRadioGroup',
          props: ['modelValue', 'asButton', 'options'],
          emits: ['update:modelValue'],
          template: '<div class="stub-MRadioGroup" :data-options-count="options.length"></div>',
        },
        MSwitch: {
          props: ['checked', 'size'],
          emits: ['change'],
          template:
            '<div class="stub-MSwitch" :data-checked="checked" @click="$emit(`change`, !checked)"></div>',
        },
        MDivider: { template: '<hr class="stub-MDivider" />' },
        MRow: { template: '<div class="stub-MRow"><slot /></div>' },
        MCol: { template: '<div class="stub-MCol"><slot /></div>' },
      },
    },
  })

describe('ApprovalSettingsForm', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    availableModulesRef.value = []
  })

  describe('rendering', () => {
    it('renders without errors', () => {
      const wrapper = mountSettings()
      expect(wrapper.exists()).toBe(true)
    })

    it('renders 5 base switches when service_catalog is not licensed', () => {
      const wrapper = mountSettings()
      expect(wrapper.findAll('.stub-MSwitch')).toHaveLength(5)
    })

    it('approval type radio group filters out first_approval and adds last', () => {
      const wrapper = mountSettings()
      // ApprovalTypeOptions has 4 items, drops first_approval, adds last → 4 items
      expect(wrapper.find('.stub-MRadioGroup').attributes('data-options-count')).toBe('4')
    })
  })

  describe('license-driven sections', () => {
    it('hides request status block when REQUEST not licensed', () => {
      availableModulesRef.value = []
      const wrapper = mountSettings()
      const requestPickers = wrapper
        .findAll('.stub-FlotoStatusPicker')
        .filter((el) => el.attributes('data-module-name') === 'request')
      expect(requestPickers.length).toBe(0)
    })

    it('shows 4 request status pickers when REQUEST licensed', () => {
      availableModulesRef.value = ['request']
      const wrapper = mountSettings()
      const requestPickers = wrapper
        .findAll('.stub-FlotoStatusPicker')
        .filter((el) => el.attributes('data-module-name') === 'request')
      expect(requestPickers.length).toBe(4)
    })

    it('shows 4 problem status pickers when PROBLEM licensed', () => {
      availableModulesRef.value = ['problem']
      const wrapper = mountSettings()
      const problemPickers = wrapper
        .findAll('.stub-FlotoStatusPicker')
        .filter((el) => el.attributes('data-module-name') === 'problem')
      expect(problemPickers.length).toBe(4)
    })

    it('shows 4 asset status pickers when ASSET licensed', () => {
      availableModulesRef.value = ['asset']
      const wrapper = mountSettings()
      const assetPickers = wrapper
        .findAll('.stub-FlotoStatusPicker')
        .filter((el) => el.attributes('data-module-name') === 'asset')
      expect(assetPickers.length).toBe(4)
    })

    it('shows 4 cmdb status pickers when CMDB licensed', () => {
      availableModulesRef.value = ['cmdb']
      const wrapper = mountSettings()
      const cmdbPickers = wrapper
        .findAll('.stub-FlotoStatusPicker')
        .filter((el) => el.attributes('data-module-name') === 'cmdb')
      expect(cmdbPickers.length).toBe(4)
    })

    it('shows SR-fields switch only when service_catalog licensed', () => {
      availableModulesRef.value = []
      let wrapper = mountSettings({ settings: { allowToUpdateSRFieldAfterApproval: false } })
      // count switches before service catalog
      const baseCount = wrapper.findAll('.stub-MSwitch').length
      availableModulesRef.value = ['service_catalog']
      wrapper = mountSettings({ settings: { allowToUpdateSRFieldAfterApproval: false } })
      expect(wrapper.findAll('.stub-MSwitch').length).toBe(baseCount + 1)
    })
  })

  describe('decisionType dropdown', () => {
    it('hides decision-type picker when responseRequiredFromAllApprovers false', () => {
      const wrapper = mountSettings({ settings: { responseRequiredFromAllApprovers: false } })
      expect(wrapper.find('.stub-FlotoDropdownPicker').exists()).toBe(false)
    })

    it('shows decision-type picker when responseRequiredFromAllApprovers true', () => {
      const wrapper = mountSettings({ settings: { responseRequiredFromAllApprovers: true } })
      expect(wrapper.find('.stub-FlotoDropdownPicker').exists()).toBe(true)
    })
  })

  describe('lifecycle', () => {
    it('fetches statuses on mount only for licensed modules', () => {
      availableModulesRef.value = ['request', 'asset']
      mountSettings()
      expect(fetchStatusMock).toHaveBeenCalledWith('request')
      expect(fetchStatusMock).toHaveBeenCalledWith('asset')
      expect(fetchStatusMock).not.toHaveBeenCalledWith('problem')
      expect(fetchStatusMock).not.toHaveBeenCalledWith('ci')
    })

    it('skips fetch entirely when no relevant modules licensed', () => {
      availableModulesRef.value = ['service_catalog']
      mountSettings()
      expect(fetchStatusMock).not.toHaveBeenCalled()
    })
  })

  describe('handleResponseRequiredChange', () => {
    it('sets responseRequiredFromAllApprovers and calls resetForm with empty decisionTypes', async () => {
      const resetFormMock = vi.fn()
      const settings = buildSettings({ responseRequiredFromAllApprovers: false })
      const wrapper = mountSettings({ settings, resetForm: resetFormMock })
      // responseRequiredFromAllApprovers switch is the last one (no service_catalog)
      const switches = wrapper.findAll('.stub-MSwitch')
      const responseSwitch = switches[switches.length - 1]
      await responseSwitch.trigger('click')
      await wrapper.vm.$nextTick()
      expect(resetFormMock).toHaveBeenCalledWith(
        expect.objectContaining({ decisionTypesForResponseRequiredFromAllApprovers: [] })
      )
    })

    it('passes the toggled value (true) in the resetForm payload', async () => {
      const resetFormMock = vi.fn()
      const wrapper = mountSettings({
        settings: { responseRequiredFromAllApprovers: false },
        resetForm: resetFormMock,
      })
      const switches = wrapper.findAll('.stub-MSwitch')
      await switches[switches.length - 1].trigger('click')
      await wrapper.vm.$nextTick()
      const calledWith = resetFormMock.mock.calls[0][0]
      // The switch emits !false = true; resetForm receives the updated settings
      expect(calledWith.responseRequiredFromAllApprovers).toBe(true)
    })
  })
  describe('v-model bindings', () => {
    it('MRadioGroup: update:modelValue writes settings.approvalType', async () => {
      const wrapper = mountSettings({ settings: { approvalType: 'unanimous' } })
      await wrapper.findComponent({ name: 'MRadioGroup' }).vm.$emit('update:modelValue', 'last')
      expect(wrapper.props('settings').approvalType).toBe('last')
    })

    it('FlotoDropdownPicker: update:modelValue writes settings.decisionTypesForResponseRequiredFromAllApprovers', async () => {
      const wrapper = mountSettings({ settings: { responseRequiredFromAllApprovers: true } })
      await wrapper
        .findComponent({ name: 'FlotoDropdownPicker' })
        .vm.$emit('update:modelValue', ['unanimous', 'last'])
      expect(wrapper.props('settings').decisionTypesForResponseRequiredFromAllApprovers).toEqual([
        'unanimous',
        'last',
      ])
    })

    it('decision-type FlotoFormItem: update:modelValue writes the same field as its picker', async () => {
      const wrapper = mountSettings({ settings: { responseRequiredFromAllApprovers: true } })
      const formItem = wrapper
        .findAllComponents({ name: 'FlotoFormItem' })
        .find((c) => c.attributes('id') === 'decision-type-picker')
      await formItem.vm.$emit('update:modelValue', ['majority'])
      expect(wrapper.props('settings').decisionTypesForResponseRequiredFromAllApprovers).toEqual([
        'majority',
      ])
    })

    const statusFieldsByModule = {
      request: [
        'requestStatus',
        'requestApprovedStatus',
        'requestRejectedStatus',
        'requestReferredBackStatus',
      ],
      problem: [
        'problemStatus',
        'problemApprovedStatus',
        'problemRejectedStatus',
        'problemReferredBackStatus',
      ],
      asset: [
        'assetStatus',
        'assetApprovedStatus',
        'assetRejectedStatus',
        'assetReferredBackStatus',
      ],
      cmdb: ['ciStatus', 'ciApprovedStatus', 'ciRejectedStatus', 'ciReferredBackStatus'],
    }

    Object.entries(statusFieldsByModule).forEach(([moduleName, fields]) => {
      it(`FlotoStatusPicker ${moduleName}: update:modelValue writes each of the 4 status fields`, async () => {
        availableModulesRef.value = [moduleName]
        const wrapper = mountSettings()
        const pickers = wrapper
          .findAllComponents({ name: 'FlotoStatusPicker' })
          .filter((p) => p.attributes('data-module-name') === moduleName)
        expect(pickers).toHaveLength(fields.length)
        for (let i = 0; i < fields.length; i += 1) {
          await pickers[i].vm.$emit('update:modelValue', `${moduleName}-status-${i}`)
        }
        fields.forEach((field, i) => {
          expect(wrapper.props('settings')[field]).toBe(`${moduleName}-status-${i}`)
        })
      })
    })
  })

  describe('switch change handlers', () => {
    const switchFields = [
      'allowToCreateManualApproval',
      'noteRequiredToReject',
      'allowAddNoteOnApprovingRejectingApproval',
      'skipRequesterAsApprover',
    ]

    switchFields.forEach((field, index) => {
      it(`MSwitch @change writes settings.${field}`, async () => {
        const wrapper = mountSettings({ settings: { [field]: false } })
        await wrapper.findAll('.stub-MSwitch')[index].trigger('click')
        expect(wrapper.props('settings')[field]).toBe(true)
      })
    })

    it('MSwitch @change writes settings.allowToUpdateSRFieldAfterApproval when service_catalog is licensed', async () => {
      availableModulesRef.value = ['service_catalog']
      const wrapper = mountSettings({ settings: { allowToUpdateSRFieldAfterApproval: false } })
      await wrapper.findAll('.stub-MSwitch')[4].trigger('click')
      expect(wrapper.props('settings').allowToUpdateSRFieldAfterApproval).toBe(true)
    })
  })
})
