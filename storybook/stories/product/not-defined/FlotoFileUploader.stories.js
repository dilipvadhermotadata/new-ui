/**
 * <FlotoFileUploader>: used in the product but NOT DEFINED anywhere, so it renders nothing.
 * Attachments added by a workflow action (multiple files). FlotoAttachment is the existing attachment field.
 * Page built by ./_not-defined.js. Matched in the catalogue by its tag name: FlotoFileUploader
 */
import { h, resolveComponent } from 'vue'
import DsFileUpload from '../../_proposed/DsFileUpload.vue'
import { usePreferenceStore } from '@state/preference/preferenceStore'
import { notDefinedStories } from './_not-defined'

/** The tenant's max upload size normally comes from /preference (as in FilePicker.stories.js). */
const withTenantPreferences = (story) => {
  usePreferenceStore().$patch((s) => { s.preference.tenantPreferences = { ...s.preference.tenantPreferences, maxFileSize: { value: 25 } } })
  return story()
}

const nd = notDefinedStories({
  tag: 'FlotoFileUploader',
  title: 'App Components/Not Defined in the Product/File Uploader',
  intent: "Attachments added by a workflow action (multiple files). FlotoAttachment is the existing attachment field.",
  snippet: "<FlotoFileUploader\n  v-model=\"formData.attachments\"\n  multiple\n  :available-keywords=\"availableKeywords\"\n  :module-name=\"moduleName\"\n  :sub-module-name=\"subModuleName\"\n  :keyword-placement=\"keywordPlacement\"\n/>",
  where: "components/workflow/nodes/action/conversation-action/conversation-action-input.vue:60",
  args: { modelValue: [], multiple: true, availableKeywords: [], moduleName: 'request', subModuleName: undefined, keywordPlacement: 'bottom' },
  argTypes: { multiple: { control: 'boolean' } },
  
  closest: { name: 'FlotoAttachment', render: (a) => h(resolveComponent('FlotoAttachment'), { modelValue: a.modelValue, dragDrop: true, localOnly: true }) },
  suggested: (a) => h(DsFileUpload, { variant: 'dropzone', multiple: a.multiple, label: 'Attachments' }),
  decorators: [withTenantPreferences],
})

export default { ...nd.meta, title: 'App Components/Not Defined in the Product/File Uploader' }
export const Playground = nd.Playground
export const InTheProduct = nd.InTheProduct
export const AllVariants = nd.AllVariants
