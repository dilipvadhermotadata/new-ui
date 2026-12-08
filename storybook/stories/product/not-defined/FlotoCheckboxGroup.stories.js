/**
 * <FlotoCheckboxGroup>: used in the product but NOT DEFINED anywhere, so it renders nothing.
 * Notification options in the workflow conversation action (MCheckboxGroup is the product group).
 * Page built by ./_not-defined.js. Matched in the catalogue by its tag name: FlotoCheckboxGroup
 */
import { h, resolveComponent } from 'vue'
import DsCheckbox from '../../_proposed/DsCheckbox.vue'
import { notDefinedStories } from './_not-defined'

const nd = notDefinedStories({
  tag: 'FlotoCheckboxGroup',
  title: 'App Components/Not Defined in the Product/Checkbox Group',
  intent: "Notification options in the workflow conversation action (MCheckboxGroup is the product group).",
  snippet: "<FlotoCheckboxGroup\n  v-model=\"formData.notificationOptions\"\n  :options=\"notificationOptionsList\"\n/>",
  where: "components/workflow/nodes/action/conversation-action/conversation-action-input.vue:76",
  args: { modelValue: ['email'], options: [{ label: 'Email', value: 'email' }, { label: 'In-app notification', value: 'in_app' }, { label: 'SMS', value: 'sms' }] },
  argTypes: { modelValue: { control: 'object' }, options: { control: 'object' } },
  
  closest: { name: 'MCheckboxGroup', render: (a) => h(resolveComponent('MCheckboxGroup'), { value: a.modelValue, options: a.options }) },
  suggested: (a) => h('div', { style: 'display:flex;flex-direction:column;gap:8px' }, a.options.map((o) => h(DsCheckbox, { modelValue: a.modelValue.includes(o.value), label: o.label }))),
  
})

export default { ...nd.meta, title: 'App Components/Not Defined in the Product/Checkbox Group' }
export const Playground = nd.Playground
export const InTheProduct = nd.InTheProduct
export const AllVariants = nd.AllVariants
