/**
 * <FlotoUserPicker>: used in the product but NOT DEFINED anywhere, so it renders nothing.
 * Picks the participants of a workflow conversation (multiple users). FlotoTechnicianPicker is the existing user picker.
 * Page built by ./_not-defined.js. Matched in the catalogue by its tag name: FlotoUserPicker
 */
import { h, resolveComponent } from 'vue'
import DsSelect from '../../_proposed/DsSelect.vue'
import { PICKER_ROUTES } from '@sb/fixtures/pickers'
import { withPickerStores } from '@sb/picker-stores'
import { notDefinedStories } from './_not-defined'

const nd = notDefinedStories({
  tag: 'FlotoUserPicker',
  title: 'App Components/Not Defined in the Product/User Picker',
  intent: "Picks the participants of a workflow conversation (multiple users). FlotoTechnicianPicker is the existing user picker.",
  snippet: "<FlotoUserPicker\n  v-model=\"formData.participantIds\"\n  multiple\n  :placeholder=\"t('selectUsers')\"\n  :available-keywords=\"availableKeywords\"\n  :module-name=\"moduleName\"\n  :sub-module-name=\"subModuleName\"\n  :keyword-placement=\"keywordPlacement\"\n/>",
  where: "components/workflow/nodes/action/conversation-action/conversation-action-input.vue:27",
  args: { modelValue: [101], multiple: true, placeholder: 'Select users', availableKeywords: [], moduleName: 'request', subModuleName: undefined, keywordPlacement: 'bottom' },
  argTypes: { multiple: { control: 'boolean' }, placeholder: { control: 'text' } },
  
  closest: { name: 'FlotoTechnicianPicker', render: (a) => h(resolveComponent('FlotoTechnicianPicker'), { modelValue: a.modelValue, multiple: a.multiple, asInput: true }) },
  suggested: (a) => h(DsSelect, { modelValue: a.modelValue, multiple: a.multiple, searchable: true, placeholder: a.placeholder, options: [{ value: 101, label: 'Aarav Shah' }, { value: 102, label: 'Priya Nair' }, { value: 103, label: 'Rohan Mehta' }, { value: 104, label: 'Sara Khan' }] }),
  decorators: [withPickerStores],
  parameters: { mockApi: PICKER_ROUTES },
})

export default { ...nd.meta, title: 'App Components/Not Defined in the Product/User Picker' }
export const Playground = nd.Playground
export const InTheProduct = nd.InTheProduct
export const AllVariants = nd.AllVariants
