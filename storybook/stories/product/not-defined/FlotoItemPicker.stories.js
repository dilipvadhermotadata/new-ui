/**
 * <FlotoItemPicker>: used in the product but NOT DEFINED anywhere, so it renders nothing.
 * Picks the target records of a cross-module workflow action (e.g. requests in another module). The closest existing control is a multiple MSelect.
 * Page built by ./_not-defined.js. Matched in the catalogue by its tag name: FlotoItemPicker
 */
import { h, resolveComponent } from 'vue'
import DsSelect from '../../_proposed/DsSelect.vue'
import { notDefinedStories } from './_not-defined'

const ITEMS = ['INC-1042', 'INC-1043', 'SR-208', 'CHG-77']

const nd = notDefinedStories({
  tag: 'FlotoItemPicker',
  title: 'App Components/Not Defined in the Product/Item Picker',
  intent: "Picks the target records of a cross-module workflow action (e.g. requests in another module). The closest existing control is a multiple MSelect.",
  snippet: "<FlotoItemPicker\n  v-model=\"formData.targetItemIds\"\n  multiple\n  :placeholder=\"t('selectItems')\"\n  :module=\"formData.targetModule\"\n  :available-keywords=\"availableKeywords\"\n  :module-name=\"moduleName\"\n  :sub-module-name=\"subModuleName\"\n  :keyword-placement=\"keywordPlacement\"\n/>",
  where: "components/workflow/nodes/action/cross-module-action/cross-module-action-input.vue:44",
  args: { modelValue: ['INC-1042'], multiple: true, placeholder: 'Select items', module: 'request', availableKeywords: [], moduleName: 'request', subModuleName: undefined, keywordPlacement: 'bottom' },
  argTypes: { multiple: { control: 'boolean' }, placeholder: { control: 'text' }, module: { control: 'text' } },
  
  closest: { name: 'MSelect', render: (a) => h(resolveComponent('MSelect'), { value: a.modelValue, mode: 'multiple', placeholder: a.placeholder, style: 'width:100%', options: ITEMS.map((v) => ({ label: v, value: v })) }) },
  suggested: (a) => h(DsSelect, { modelValue: a.modelValue, multiple: a.multiple, searchable: true, placeholder: a.placeholder, options: ITEMS.map((v) => ({ label: v, value: v })) }),
  
})

export default { ...nd.meta, title: 'App Components/Not Defined in the Product/Item Picker' }
export const Playground = nd.Playground
export const InTheProduct = nd.InTheProduct
export const AllVariants = nd.AllVariants
