import { reactive } from 'vue'
import { PICKER_ROUTES } from '@sb/fixtures/pickers'
import { withPickerStores } from '@sb/picker-stores'

const DUE = Date.now() + 26 * 3600 * 1000

/** label, component tag, extra props (as a template attribute string), initial value */
const FIELDS = [
  ['Priority', 'FlotoPriorityPicker', 'as-input', 3],
  ['Urgency', 'FlotoUrgencyPicker', 'as-input', 2],
  ['Impact', 'FlotoImpactPicker', 'as-input', 2],
  ['Status', 'FlotoStatusPicker', 'module-name="request" as-input', 1],
  ['Source', 'FlotoSourcePicker', 'as-input', 1],
  ['Category', 'FlotoCategoryPicker', 'module-name="request" as-input', undefined],
  ['Service Category', 'FlotoServiceCategoryPicker', 'as-input', undefined],
  ['Department', 'FlotoDepartmentPicker', 'as-input', undefined],
  ['Location', 'FlotoLocationPicker', 'as-input', undefined],
  ['Technician', 'FlotoTechnicianPicker', 'as-input', 101],
  ['Technician Group', 'FlotoTechnicianGroupPicker', '', 1],
  ['User Group', 'FlotoUserGroupPicker', '', undefined],
  ['Requester', 'FlotoRequesterPicker', 'as-input', undefined],
  ['Requester Group', 'FlotoRequesterGroupPicker', 'as-input', undefined],
  ['Requester Email', 'FlotoRequesterEmail', '', undefined],
  ['Role', 'FlotoRolePicker', 'as-input', undefined],
  ['Support Level', 'FlotoSupportLevelPicker', 'as-input', 'tier1'],
  ['Business Service', 'FlotoBusinessServicePicker', 'as-input', undefined],
  ['Business Hours', 'FlotoBusinessHourPicker', '', undefined],
  ['Template', 'FlotoTemplatePicker', 'module-name="request" as-input', undefined],
  ['Announcement', 'FlotoAnnouncementPicker', 'as-input', undefined],
  ['Approval Status', 'FlotoApprovalStatusPicker', 'as-input', undefined],
  ['Change Type', 'FlotoChangeTypePicker', 'as-input', undefined],
  ['Reason Type', 'FlotoReasonTypePicker', 'as-input', undefined],
  ['Risk Type', 'FlotoRiskTypePicker', 'as-input', undefined],
  ['Target Environment', 'FlotoTargetEnvironmentPicker', '', undefined],
  ['Transition Model', 'FlotoTransitionModelPicker', 'module-name="change" as-input', undefined],
  ['Project Type', 'FlotoProjectTypePicker', 'as-input', undefined],
  ['Task Type', 'FlotoTaskTypePicker', 'as-input', undefined],
  ['Asset Type', 'FlotoAssetTypePicker', 'as-input', undefined],
  ['CI Type', 'FlotoCITypePicker', 'as-input', undefined],
  ['UC Escalation Level', 'FlotoUCEscalationLevelPicker', 'as-input', undefined],
  ['UC Response Escalation Level', 'FlotoUCResponseEscalationLevelPicker', 'as-input', undefined],
  ['Time Zone', 'FlotoTimeZonePicker', '', 'Asia/Kolkata'],
  ['Date', 'FlotoDatePicker', '', undefined],
  ['Time', 'FlotoTimePicker', '', undefined],
  ['Day / Time', 'FlotoDaytimePicker', '', 0],
  ['Estimated Time', 'FlotoEstimatedTimePicker', 'as-input', 0],
  ['Due Date', 'FlotoDueDatePicker', 'module-name="request" :status-id="1"', DUE],
  ['Email', 'FlotoEmailPicker', '', []],
  ['Tags', 'FlotoTagsPicker', '', ['vpn', 'laptop']],
  ['Tags Input', 'FlotoTagsInput', '', ['finance']],
]

/**
 * Every data picker in one labelled, form-like grid — a quick visual audit of
 * the whole family (trigger sizes, placeholders, alignment) for designers.
 * Each picker is the real product component fed by mocked server data.
 */
export default {
  title: 'App Components/Pickers/All Pickers',
  decorators: [withPickerStores],
  parameters: { layout: 'padded', mockApi: PICKER_ROUTES },
}

export const Overview = {
  render: () => ({
    setup() {
      const values = reactive(Object.fromEntries(FIELDS.map(([label, , , v]) => [label, v])))
      return { values }
    },
    template: `
      <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:20px 24px;max-width:1100px">
        ${FIELDS.map(
          ([label, tag, extra]) => `
        <div style="display:flex;flex-direction:column;gap:6px;min-width:0" data-picker="${label}">
          <span class="sb-label" style="font-weight:600">${label}</span>
          <${tag} ${extra} v-model="values['${label}']" />
        </div>`
        ).join('')}
      </div>`,
  }),
}
