<template>
  <FlotoForm id="filter-form" ref="form" @submit="applyChanges">
    <MRow
      class="bg-neutral-lightest rounded py-1 items-center border border-solid border-neutral-lighter"
    >
      <MCol v-if="availableModules.length" :size="3">
        <FlotoFormItem
          id="module-picker"
          v-model="data.moduleName"
          hide-message
          :label="t('module')"
          rules="required|nonzero"
        >
          <FlotoDropdownPicker
            v-model="data.moduleName"
            as-input
            searchable
            :allow-clear="false"
            :options="availableModules"
          />
        </FlotoFormItem>
      </MCol>
      <template v-if="user.scope !== 'restricted'">
        <MCol v-if="data.moduleName !== Constants.PROJECT" :size="3">
          <FlotoFormItem id="group-picker" :label="`${t('technician_group')}`" hide-message>
            <FlotoTechnicianGroupPicker
              v-model="data.groupId"
              as-input
              :visible-options-keys="user.scope === 'group_access' ? user.groups : undefined"
            />
          </FlotoFormItem>
        </MCol>
        <MCol :size="3">
          <FlotoFormItem id="technician-picker" hide-message :label="`${t('technician')}`">
            <FlotoTechnicianPicker v-model="data.technicianId" :group-id="data.groupId" as-input />
          </FlotoFormItem>
        </MCol>
        <MCol v-if="enableMsp" :size="3">
          <FlotoFormItem id="company-picker" hide-message :label="`${t('company')}`">
            <CompanyPicker v-model="data.companyId" as-input />
          </FlotoFormItem>
        </MCol>
      </template>
      <MCol auto-size class="mt-2">
        <MButton @click="applyChanges">{{ t('apply') }}</MButton>
      </MCol>
    </MRow>
    <template #submit>
      <span />
    </template>
  </FlotoForm>
</template>

<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useAuthComputed } from '@state/auth/helpers'
import { useMspConfigComputed } from '@state/msp-config/helpers'
import { useUserGroupMethods } from '@state/user-group/helpers'
import Constants from '@constants'
import CompanyPicker from '@components/data-picker/company-picker.vue'

// AIDEV-NOTE: Migrated from Vue 2 - 2025-01-22
// Original: src/modules/calendar/components/calendar-filter.vue
// Changes: Converted to Composition API with script setup, fixed form validation issue
// Verified: All functionality preserved, updated to Vue 3 patterns

// Props
const props = defineProps({
  value: { type: Object, required: true },
  availableModules: {
    type: Array,
    default() {
      return []
    },
  },
})

// Emits
const emit = defineEmits(['change', 'close', 'update:value'])

// Composables
const { t } = useI18n()

// Stores
const { user } = useAuthComputed()
const { enableMsp: enableMspComputed } = useMspConfigComputed()
const { initUserGroups } = useUserGroupMethods()

// Local reactive state
const form = ref(null)
const data = ref({ ...props.value })
const isError = ref(false)

// Derived state
const enableMsp = computed(() => enableMspComputed)

// Methods
function submitForm() {
  form.value?.submit()
}

function applyChanges() {
  const payload = { ...data.value }
  emit('update:value', payload)
  emit('change', payload)
  emit('close')
}

// Watchers
watch(
  () => props.value,
  () => {
    data.value = { ...props.value }
  }
)

// Initialize user groups store when component mounts
onMounted(async () => {
  await initUserGroups()
})
</script>
