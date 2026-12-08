/**
 * <FlotoCheckbox>: used in the product but NOT DEFINED anywhere, so it renders nothing.
 * A checkbox field in the question form of the AI assistant (MCheckbox is the product checkbox).
 * Page built by ./_not-defined.js. Matched in the catalogue by its tag name: FlotoCheckbox
 */
import { h, resolveComponent } from 'vue'
import DsCheckbox from '../../_proposed/DsCheckbox.vue'
import { notDefinedStories } from './_not-defined'

const nd = notDefinedStories({
  tag: 'FlotoCheckbox',
  title: 'App Components/Not Defined in the Product/Checkbox',
  intent: "A checkbox field in the question form of the AI assistant (MCheckbox is the product checkbox).",
  snippet: "<FlotoCheckbox v-model=\"formData[field.name]\">{{\n  field.description\n}}</FlotoCheckbox>",
  where: "components/ai-chatbot/components/messages/ElicitationMessage.vue:179",
  args: { modelValue: true, label: 'Notify the requester when this is resolved' },
  argTypes: { modelValue: { control: 'boolean' }, label: { control: 'text', description: 'Slot text (field.description).' } },
  attrs: (a) => ({ modelValue: a.modelValue }),
  closest: { name: 'MCheckbox', render: (a) => h(resolveComponent('MCheckbox'), { modelValue: a.modelValue }, { default: () => a.label }) },
  suggested: (a) => h(DsCheckbox, { modelValue: a.modelValue, label: a.label }),
  
})

export default { ...nd.meta, title: 'App Components/Not Defined in the Product/Checkbox' }
export const Playground = nd.Playground
export const InTheProduct = nd.InTheProduct
export const AllVariants = nd.AllVariants
