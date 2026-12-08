import FlotoTemplatePicker from '@components/data-picker/_base-template-picker.vue'
import { PICKER_ROUTES } from '@sb/fixtures/pickers'
import { renderPicker, openAndSee } from './_helpers'
import { autoVariants } from '../../_shared/AutoVariants'

/**
 * Picks a ticket template for a module (`POST /<module>/template/search/byqual`, enabled only). Emits `templateSelected` with the full template.
 */
const meta = {
  title: 'App Components/Pickers/Template Picker',
  component: FlotoTemplatePicker,
  parameters: { mockApi: PICKER_ROUTES },
  argTypes: {
    modelValue: { control: 'object', description: 'Selected key (array when `multiple`).' },
    disabled: { control: 'boolean' },
    asInput: { control: 'boolean', description: 'Render the trigger as a form input.' },
    placeholder: { control: 'text' },
    moduleName: { control: 'select', options: ['request', 'problem', 'change', 'release'] },
    onTemplateSelected: { action: 'templateSelected', table: { category: 'Events' } },
    'onUpdate:modelValue': { action: 'update:modelValue', table: { category: 'Events' } },
  },
  args: { asInput: true, moduleName: 'request' },
  render: renderPicker(FlotoTemplatePicker),
}
export default meta

export const Default = {}
export const Preselected = { args: { modelValue: 2 } }
export const Disabled = { args: { disabled: true, modelValue: 2 } }

/** Opens the picker and checks the mocked options are listed. */
export const OpenAndSeeOptions = { play: openAndSee('Software Install') }

/** Every variant this component offers, with how often the product uses each one. */
export const AllVariants = autoVariants(meta, 'FlotoTemplatePicker')
