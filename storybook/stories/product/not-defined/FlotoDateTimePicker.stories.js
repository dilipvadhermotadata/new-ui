/**
 * <FlotoDateTimePicker>: used in the product but NOT DEFINED anywhere, so it renders nothing.
 * The schedule time of a workflow conversation. FlotoDatePicker already picks date and time.
 * Page built by ./_not-defined.js. Matched in the catalogue by its tag name: FlotoDateTimePicker
 */
import { h, resolveComponent } from 'vue'
import DsDatePicker from '../../_proposed/DsDatePicker.vue'
import { notDefinedStories } from './_not-defined'

const nd = notDefinedStories({
  tag: 'FlotoDateTimePicker',
  title: 'App Components/Not Defined in the Product/Date Time Picker',
  intent: "The schedule time of a workflow conversation. FlotoDatePicker already picks date and time.",
  snippet: "<FlotoDateTimePicker\n  v-model=\"formData.scheduleTime\"\n  :available-keywords=\"availableKeywords\"\n  :module-name=\"moduleName\"\n  :sub-module-name=\"subModuleName\"\n  :keyword-placement=\"keywordPlacement\"\n/>",
  where: "components/workflow/nodes/action/conversation-action/conversation-action-input.vue:90",
  args: { modelValue: 1796700600000, availableKeywords: [], moduleName: 'request', subModuleName: undefined, keywordPlacement: 'bottom' },
  argTypes: { modelValue: { control: 'number', description: 'Epoch ms.' } },
  
  closest: { name: 'FlotoDatePicker', render: (a) => h(resolveComponent('FlotoDatePicker'), { modelValue: a.modelValue }) },
  suggested: (a) => h(DsDatePicker, { modelValue: a.modelValue, mode: 'datetime', label: 'Schedule time' }),
  
})

export default { ...nd.meta, title: 'App Components/Not Defined in the Product/Date Time Picker' }
export const Playground = nd.Playground
export const InTheProduct = nd.InTheProduct
export const AllVariants = nd.AllVariants
