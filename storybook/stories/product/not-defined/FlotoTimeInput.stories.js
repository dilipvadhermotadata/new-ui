/**
 * <FlotoTimeInput>: used in the product but NOT DEFINED anywhere, so it renders nothing.
 * Time spent on a ticket, written by a workflow (a duration). FlotoEstimatedTimePicker is the existing duration field.
 * Page built by ./_not-defined.js. Matched in the catalogue by its tag name: FlotoTimeInput
 */
import { h, resolveComponent } from 'vue'
import DsTextField from '../../_proposed/DsTextField.vue'
import DsSelect from '../../_proposed/DsSelect.vue'
import { PICKER_ROUTES } from '@sb/fixtures/pickers'
import { withPickerStores } from '@sb/picker-stores'
import { notDefinedStories } from './_not-defined'

const nd = notDefinedStories({
  tag: 'FlotoTimeInput',
  title: 'App Components/Not Defined in the Product/Time Input',
  intent: "Time spent on a ticket, written by a workflow (a duration). FlotoEstimatedTimePicker is the existing duration field.",
  snippet: "<FlotoTimeInput\n  v-model=\"formData.timeSpent\"\n  :available-keywords=\"availableKeywords\"\n  :module-name=\"moduleName\"\n  :sub-module-name=\"subModuleName\"\n  :keyword-placement=\"keywordPlacement\"\n/>",
  where: "components/workflow/nodes/action/ticket-work-action/ticket-work-action-input.vue:44",
  args: { modelValue: 5400000, availableKeywords: [], moduleName: 'request', subModuleName: undefined, keywordPlacement: 'bottom' },
  argTypes: { modelValue: { control: 'number', description: 'Duration in ms.' } },
  
  closest: { name: 'FlotoEstimatedTimePicker', render: (a) => h(resolveComponent('FlotoEstimatedTimePicker'), { modelValue: a.modelValue, asInput: true }) },
  suggested: (a) => h('div', { style: 'display:flex;gap:8px' }, [h('div', { style: 'flex:1' }, [h(DsTextField, { type: 'number', modelValue: Math.round(a.modelValue / 60000) })]), h('div', { style: 'width:120px' }, [h(DsSelect, { modelValue: 'minutes', options: [{ label: 'Minutes', value: 'minutes' }, { label: 'Hours', value: 'hours' }] })])]),
  decorators: [withPickerStores],
  parameters: { mockApi: PICKER_ROUTES },
})

export default { ...nd.meta, title: 'App Components/Not Defined in the Product/Time Input' }
export const Playground = nd.Playground
export const InTheProduct = nd.InTheProduct
export const AllVariants = nd.AllVariants
