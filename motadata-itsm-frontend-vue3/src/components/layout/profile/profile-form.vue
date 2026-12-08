<template>
  <MRow :gutter="0">
    <MCol :size="12" :sm="6" class="!px-2">
      <FlotoFormItem
        id="name"
        name="name"
        v-model="data.name"
        :validation-label="t('name')"
        :label="t('name')"
        rules="required"
      />
    </MCol>
    <MCol :size="12" :sm="6" class="!px-2">
      <FlotoFormItem
        id="contact-no"
        v-model="data.contactNo"
        class="ltr-field"
        :label="t('contact_no')"
        :placeholder="t('contact_no')"
        rules="contact_number"
      />
    </MCol>
    <template v-if="!isPortalLogin">
      <MCol :size="12" :sm="6" class="!px-2">
        <FlotoFormItem id="location-picker" :label="t('location')">
          <FlotoLocationPicker
            v-model="data.locationId"
            :placeholder="t('location')"
            class="w-full"
          />
        </FlotoFormItem>
      </MCol>
      <MCol :size="12" :sm="6" class="!px-2">
        <FlotoFormItem id="department-picker" :label="t('department')">
          <FlotoDepartmentPicker v-model="data.departmentId" as-input />
        </FlotoFormItem>
      </MCol>
    </template>
    <MCol :size="12" :sm="6" class="!px-2">
      <FlotoFormItem
        id="timezone-picker"
        name="timezone"
        v-model="data.timezone"
        rules="required"
        :label="t('timezone')"
        :validation-label="t('timezone')"
      >
        <FlotoTimeZonePicker v-model="data.timezone" class="w-full" />
      </FlotoFormItem>
    </MCol>
    <MCol :size="6" class="!px-2">
      <FlotoFormItem id="language-selector" :label="t('language_preference')">
        <FlotoLanguageSelector v-model="data.userLanguage" />
      </FlotoFormItem>
    </MCol>
    <MCol :size="6" class="!px-2">
      <FlotoFormItem
        id="font-family-selector"
        v-model="data.userFontFamily"
        :label="t('font_family')"
      >
        <FlotoFontFamilySelector v-model="data.userFontFamily" />
      </FlotoFormItem>
    </MCol>
    <MCol :size="6" class="!px-2">
      <FlotoFormItem
        name="dateTimeFormat"
        v-model="data.dateTimeFormat"
        rules="required"
        :label="t('date_time_format')"
        :validation-label="t('date_time_format')"
      >
        <FormatSelector v-model="data.dateTimeFormat" format="dateTime" />
      </FlotoFormItem>
    </MCol>
    <MCol :size="6" class="!px-2">
      <FlotoFormItem
        name="dateFormat"
        v-model="data.dateFormat"
        rules="required"
        :label="t('date_format')"
        :validation-label="t('date_format')"
      >
        <FormatSelector v-model="data.dateFormat" format="date" />
      </FlotoFormItem>
    </MCol>
    <MCol :size="6" class="!px-2">
      <FlotoFormItem
        name="timeFormat"
        v-model="data.timeFormat"
        rules="required"
        :label="t('time_format')"
        :validation-label="t('time_format')"
      >
        <FormatSelector v-model="data.timeFormat" format="time" />
      </FlotoFormItem>
    </MCol>
    <MCol v-if="user?.isSuperAdmin && enabledMfa && user?.mfaEnrolled" class="!px-2">
      <FlotoFormItem id="regenerate-recovery-code" :label="`${t('recovery_code')}`">
        <RegenerateRecoveryCodeActionDrawer />
      </FlotoFormItem>
    </MCol>
    <MCol v-if="user?.userType === 'technician'" :size="12" class="!px-2">
      <FlotoFormItem v-model="data.signature" id="signature-input" :label="t('signature')">
        <FlotoRichEditor
          v-model="data.signature"
          :placeholder="t('signature')"
          :max-height="150"
          :affixed-toolbar="false"
        />
      </FlotoFormItem>
    </MCol>
    <MDivider v-if="showSecurity" />
    <SecurityQuestionAnswerList v-if="showSecurity" class="!px-2" />
  </MRow>
</template>

<script setup>
import { computed, watch, onMounted } from 'vue'
import FormatSelector from '@components/date-format/format-selector.vue'
import SecurityQuestionAnswerList from './security-question-answer-list.vue'
import RegenerateRecoveryCodeActionDrawer from './regenerate-recovery-code-action-drawer.vue'
import { useAuthComputed } from '@state/auth/helpers'
import { useUserSecurityConfigComputed } from '@state/user-security-config/helpers'
import { useI18n } from '@/composables/useI18n'
import { useLocationMethods } from '@state/location/helpers'
import { useDepartmentMethods } from '@state/department/helpers'
defineOptions({
  name: 'ProfileForm',
})

const { t } = useI18n()

const props = defineProps({
  modelValue: { type: Object, required: false, default: undefined },
  showSecurity: { type: Boolean, default: false },
})

const emit = defineEmits(['change', 'update:modelValue'])

// Stores (computed helpers)
const { user, isPortalLogin } = useAuthComputed()
const { fetchLocation } = useLocationMethods()
const { fetchDepartments } = useDepartmentMethods()
const userSecurityConfigComputed = useUserSecurityConfigComputed()

// Normalize to strict boolean (avoids undefined before store load)
const enabledMfa = computed(() => userSecurityConfigComputed.enabledMfa === true)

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

onMounted(() => {
  fetchLocation()
  fetchDepartments()
})
</script>
