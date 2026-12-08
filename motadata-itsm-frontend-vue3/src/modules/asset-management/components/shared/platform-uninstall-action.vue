<template>
  <div>
    <div class="border border-neutral-light rounded p-4">
      <!-- Operating System tabs: Windows first. Switching tabs keeps every tab's data. -->
      <FlotoFormItem :label="__t('operating_system')">
        <MRadioGroup
          id="os-platform-tabs"
          v-model="activeOs"
          as-button
          :options="osTabOptions"
          :disabled="disabled"
        >
          <template #option="{ option }">
            <MIcon :name="option.icon" class="mr-1" />
            {{ option.label }}
          </template>
        </MRadioGroup>
      </FlotoFormItem>

      <FlotoFormItem :label="methodLabel">
        <MRadioGroup
          :id="`uninstall-method-${activeOs}`"
          v-model="activeMethod"
          :options="methodOptions"
          :disabled="disabled"
        />
      </FlotoFormItem>

      <template v-if="activeMethod === 'silent'">
        <FlotoFormItem
          v-if="variant === 'policy'"
          :id="`generate-uninstall-string-${activeOs}`"
          :label="__t('generate_uninstall_string')"
        >
          <MRadioGroup
            v-model="generateStringChoice"
            :options="generateUninstallStringOptions"
            :disabled="disabled"
          />
        </FlotoFormItem>

        <FlotoFormItem
          :id="`silent-uninstall-command-${activeOs}`"
          :key="activeOs"
          v-model="activeAction.silentUninstallCommand"
          type="textarea"
          :rows="3"
          :disabled="disabled"
          :label="commandLabel"
          :placeholder="commandPlaceholder"
        />
      </template>

      <template v-else>
        <FlotoFormItem :label="__t('upload_script_file')">
          <div v-if="!activeAction.uploadedScriptName" class="flex items-center">
            <FlotoAttachment
              :key="activeOs"
              :model-value="[]"
              :multiple="false"
              :show-upload-list="false"
              :allowed-extensions="fileExtensions"
              :ignore-preference-validation="true"
              :disabled="disabled"
              :custom-request="customScriptRequest"
            >
              <MButton variant="default" :disabled="disabled">
                <MIcon name="paperclip" class="mr-1" />
                {{ t('attach_files') }}
              </MButton>
            </FlotoAttachment>
          </div>
          <div v-else class="flex items-center gap-2 border border-neutral-light rounded px-3 py-1">
            <MIcon name="file-alt" class="text-neutral" />
            <span class="text-sm flex-1">{{ activeAction.uploadedScriptName }}</span>
            <MButton
              variant="transparent"
              :shadow="false"
              :disabled="disabled"
              @click="removeScriptFile"
            >
              <MIcon name="times" />
            </MButton>
          </div>
          <div v-if="fileError" class="text-secondary-red text-xs mt-1">
            {{ fileError }}
          </div>
        </FlotoFormItem>

        <div class="flex items-center gap-3 my-2">
          <div class="flex-1 border-t border-neutral-light" />
          <span class="text-xs text-neutral font-medium px-1">{{ t('or') }}</span>
          <div class="flex-1 border-t border-neutral-light" />
        </div>

        <FlotoFormItem :key="`script-type-${activeOs}`" :label="__t('script_type')">
          <MSelect
            v-model:value="activeAction.scriptType"
            :options="scriptTypeOptions"
            :placeholder="__t('select_script_type')"
            :disabled="disabled"
          />
        </FlotoFormItem>
        <FlotoFormItem
          :id="`uninstall-script-${activeOs}`"
          :key="activeOs"
          v-model="activeAction.uninstallScript"
          type="textarea"
          :rows="5"
          :disabled="disabled"
          :label="__t('script_content')"
          :placeholder="__t('script_content_placeholder')"
        />
      </template>
    </div>
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import {
  OS_PLATFORM_TABS,
  OS_UNINSTALL_CONFIG,
  fileExtensionsForOs,
  scriptTypeForExtension,
  scriptTypeOptionsForOs,
} from '@/modules/asset-management/helpers/os-uninstall-config'

defineOptions({ name: 'PlatformUninstallAction' })

const props = defineProps({
  // formData.platformActionMap keyed by windows | unix | mac
  formData: { type: Object, required: true },
  variant: { type: String, default: 'rule' }, // 'rule' | 'policy'
  disabled: { type: Boolean, default: false },
  // policy pre-fill source: detected uninstall string keyed by os (optional)
  detectedCommands: { type: Object, default: () => ({}) },
})

const { t, __t } = useI18n()

const activeOs = ref('windows')

const osTabOptions = OS_PLATFORM_TABS.map((tab) => ({
  label: t(tab.labelKey),
  value: tab.key,
  // labelKey doubles as the registered custom icon name (windows | linux | macos)
  icon: tab.labelKey,
}))

const activeAction = computed(() => props.formData.platformActionMap[activeOs.value])

const methodLabel = computed(() =>
  props.variant === 'policy' ? __t('uninstallation_method') : __t('action_type')
)

const commandLabel = computed(() =>
  props.variant === 'policy'
    ? __t('uninstall_command_with_silent_switch')
    : __t('silent_uninstall_command')
)

const methodOptions = computed(() => [
  { label: __t('silent_uninstall_command'), value: 'silent' },
  { label: t('script'), value: 'script' },
])

const generateUninstallStringOptions = [
  { label: __t('prefill_uninstall_command'), value: 'pre_uninstall_command' },
  { label: __t('i_will_specify_myself'), value: 'custom_uninstall_command' },
]

const activeMethod = computed({
  get() {
    return activeAction.value.actionType === 'script_uninstall_command' ? 'script' : 'silent'
  },
  set(method) {
    if (method === 'script') {
      activeAction.value.actionType = 'script_uninstall_command'
    } else if (
      props.variant === 'policy' &&
      activeAction.value.actionType === 'custom_uninstall_command'
    ) {
      activeAction.value.actionType = 'custom_uninstall_command'
    } else {
      activeAction.value.actionType = 'pre_uninstall_command'
    }
  },
})

const generateStringChoice = computed({
  get() {
    return activeAction.value.actionType === 'custom_uninstall_command'
      ? 'custom_uninstall_command'
      : 'pre_uninstall_command'
  },
  set(choice) {
    activeAction.value.actionType = choice
    if (choice === 'pre_uninstall_command') {
      const detected = props.detectedCommands[activeOs.value]
      if (detected) {
        activeAction.value.silentUninstallCommand = detected
      }
    } else {
      activeAction.value.silentUninstallCommand = ''
    }
  },
})

const commandPlaceholder = computed(
  () => OS_UNINSTALL_CONFIG[activeOs.value]?.commandPlaceholder || ''
)
const scriptTypeOptions = computed(() => scriptTypeOptionsForOs(activeOs.value, __t))
const fileExtensions = computed(() => fileExtensionsForOs(activeOs.value))

const fileError = ref('')
watch(activeOs, () => {
  fileError.value = ''
})
function customScriptRequest({ file, onSuccess, onError }) {
  const ext = file.name.split('.').pop().toLowerCase()
  const scriptType = scriptTypeForExtension(activeOs.value, ext)
  if (!scriptType) {
    fileError.value = __t('script_file_not_allowed_for_os', {
      file: file.name,
      types: fileExtensions.value.map((e) => `.${e}`).join(', '),
    })
    onError(new Error('unsupported extension'))
    return
  }
  fileError.value = ''
  const reader = new FileReader()
  reader.onload = (e) => {
    activeAction.value.uninstallScript = e.target.result
    activeAction.value.scriptType = scriptType
    activeAction.value.uploadedScriptName = file.name
    onSuccess({ refFileName: file.name, realName: file.name, id: file.name }, file)
  }
  reader.onerror = () => onError(new Error('read failed'))
  reader.readAsText(file)
}

function removeScriptFile() {
  activeAction.value.uploadedScriptName = ''
  activeAction.value.uninstallScript = ''
  activeAction.value.scriptType = null
}
</script>
