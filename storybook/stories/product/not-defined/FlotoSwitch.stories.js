/**
 * <FlotoSwitch>: used in the product but NOT DEFINED anywhere, so it renders nothing.
 * The "Billable" toggle in the workflow ticket-work action (MSwitch is the product switch).
 * Page built by ./_not-defined.js. Matched in the catalogue by its tag name: FlotoSwitch
 */
import { h, resolveComponent } from 'vue'
import DsSwitch from '../../_proposed/DsSwitch.vue'
import { notDefinedStories } from './_not-defined'

const nd = notDefinedStories({
  tag: 'FlotoSwitch',
  title: 'App Components/Not Defined in the Product/Switch',
  intent: "The \"Billable\" toggle in the workflow ticket-work action (MSwitch is the product switch).",
  snippet: "<FlotoSwitch\n  v-model=\"formData.billable\"\n  :available-keywords=\"availableKeywords\"\n  :module-name=\"moduleName\"\n  :sub-module-name=\"subModuleName\"\n  :keyword-placement=\"keywordPlacement\"\n/>",
  where: "components/workflow/nodes/action/ticket-work-action/ticket-work-action-input.vue:60",
  args: { modelValue: true, availableKeywords: [], moduleName: 'request', subModuleName: undefined, keywordPlacement: 'bottom' },
  argTypes: { modelValue: { control: 'boolean' } },
  
  closest: { name: 'MSwitch', render: (a) => h(resolveComponent('MSwitch'), { checked: a.modelValue }) },
  suggested: (a) => h(DsSwitch, { modelValue: a.modelValue, label: 'Billable' }),
  
})

export default { ...nd.meta, title: 'App Components/Not Defined in the Product/Switch' }
export const Playground = nd.Playground
export const InTheProduct = nd.InTheProduct
export const AllVariants = nd.AllVariants
