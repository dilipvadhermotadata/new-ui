/**
 * <FlotoTagInput>: used in the product but NOT DEFINED anywhere, so it renders nothing.
 * Free-text tags on a ticket created by a workflow. FlotoTagsInput (note the s) is the existing tags input.
 * Page built by ./_not-defined.js. Matched in the catalogue by its tag name: FlotoTagInput
 */
import { h, resolveComponent } from 'vue'
import DsSelect from '../../_proposed/DsSelect.vue'
import { notDefinedStories } from './_not-defined'

const nd = notDefinedStories({
  tag: 'FlotoTagInput',
  title: 'App Components/Not Defined in the Product/Tag Input',
  intent: "Free-text tags on a ticket created by a workflow. FlotoTagsInput (note the s) is the existing tags input.",
  snippet: "<FlotoTagInput\n  v-model=\"formData.tags\"\n  :available-keywords=\"availableKeywords\"\n  :module-name=\"moduleName\"\n  :sub-module-name=\"subModuleName\"\n  :keyword-placement=\"keywordPlacement\"\n/>",
  where: "components/workflow/nodes/action/create-ticket-action/create-ticket-action-input.vue:119",
  args: { modelValue: ['vpn', 'laptop'], availableKeywords: [], moduleName: 'request', subModuleName: undefined, keywordPlacement: 'bottom' },
  argTypes: { modelValue: { control: 'object' } },
  
  closest: { name: 'FlotoTagsInput', render: (a) => h(resolveComponent('FlotoTagsInput'), { modelValue: a.modelValue }) },
  suggested: (a) => h(DsSelect, { modelValue: a.modelValue, multiple: true, searchable: true, placeholder: 'Add tags', options: ['vpn', 'laptop', 'finance', 'outage'].map((v) => ({ label: v, value: v })) }),
  
})

export default { ...nd.meta, title: 'App Components/Not Defined in the Product/Tag Input' }
export const Playground = nd.Playground
export const InTheProduct = nd.InTheProduct
export const AllVariants = nd.AllVariants
