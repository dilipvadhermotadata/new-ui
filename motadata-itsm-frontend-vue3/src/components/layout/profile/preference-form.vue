<template>
  <MRow :gutter="0">
    <MCol :size="6" class="!px-2">
      <FlotoFormItem id="theme-code-input" :label="`${t('theme')}`">
        <FlotoDropdownPicker
          v-model="data.theme"
          :allow-clear="false"
          as-input
          searchable
          :placeholder="`${t('theme')}`"
          :options="themeCodeOptions"
        />
      </FlotoFormItem>
    </MCol>
    <MCol v-if="hasRequestModule && !isPortalLogin" :size="6" class="!px-2">
      <FlotoFormItem id="layout" :label="`${t('request_page_layout')}`">
        <MRadioGroup v-model="data.layout" as-button :options="layoutOptions" />
      </FlotoFormItem>
    </MCol>
    <MCol v-if="!isPortalLogin" :size="6" class="!px-2">
      <FlotoFormItem id="pagesize" :label="t('page_size')">
        <FlotoDropdownPicker
          v-model="data.pageSize"
          :allow-clear="false"
          as-input
          :options="pageSizeOptions"
        />
      </FlotoFormItem>
      <small class="text-neutral-light -mt-2" style="float: left">
        {{ t('page_size_instruction') }}
      </small>
    </MCol>
    <MCol :size="6" class="!px-2">
      <FlotoFormItem v-model="data.attachmentPassword" id="attachment-password-input">
        <PasswordInput
          v-model="data.attachmentPassword"
          :validation-label="`${t('attachment_password')}`"
          :label="`${t('attachment_password')}`"
          :placeholder="`${t('attachment_password')}`"
          :enabled-encryption="false"
          @update="handlePasswordChange"
        >
          <template #prefix>
            <MIcon name="unlock-alt" />
          </template>
        </PasswordInput>
      </FlotoFormItem>
    </MCol>
  </MRow>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import PasswordInput from '@components/password-input.vue'
import { useAuthComputed } from '@state/auth/helpers'
import { useLicenseComputed } from '@state/license/helpers'
import Constants from '@constants'

defineOptions({
  name: 'PreferenceForm',
})

const props = defineProps({
  modelValue: { type: Object, required: false, default: undefined },
})

const emit = defineEmits(['change', 'update:modelValue', 'passwordChange'])

const { t } = useI18n()

// Stores
const { availableModules } = useLicenseComputed()
const { isPortalLogin } = useAuthComputed()

const hasRequestModule = computed(() => {
  return availableModules.value.indexOf(Constants.REQUEST) >= 0
})

const data = computed({
  get() {
    return props.modelValue
  },
  set(value) {
    emit('update:modelValue', value)
  },
})

watch(
  data,
  (v) => {
    emit('change', v)
  },
  { deep: true }
)

// Options built from i18n (reactive to locale changes)
const themeCodeOptions = computed(() => [
  { text: `${t('light_theme')}`, key: 'light_theme' },
  { text: `${t('dark_theme')}`, key: 'dark_theme' },
])

const layoutOptions = computed(() => [
  { text: t('split_view'), value: 'split' },
  { text: t('list_view'), value: 'list' },
])

const pageSizeOptions = computed(() => [
  { text: `10 ${t('items_per_page')}`, key: 10 },
  { text: `25 ${t('items_per_page')}`, key: 25 },
  { text: `50 ${t('items_per_page')}`, key: 50 },
  { text: `100 ${t('items_per_page')}`, key: 100 },
])

function handlePasswordChange(changedPassword) {
  emit('passwordChange', changedPassword)
}
</script>
