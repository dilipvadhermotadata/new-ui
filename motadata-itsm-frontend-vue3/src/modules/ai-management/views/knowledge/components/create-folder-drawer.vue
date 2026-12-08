<template>
  <MDrawer
    v-model:visible="drawerVisible"
    :title="form.id ? t('edit_folder') : t('create_folder')"
    width="500px"
    @close="handleClose"
  >
    <template #trigger>
      <span />
    </template>
    <div class="flex flex-col h-full">
      <div class="flex-1 overflow-y-auto p-4">
        <FlotoForm ref="formRef">
          <!-- Name -->
          <FlotoFormItem
            id="folder-name-input"
            v-model="form.name"
            :label="t('name')"
            rules="required"
            type="text"
            :placeholder="t('enter_folder_name')"
          />

          <!-- Description -->
          <FlotoFormItem
            id="folder-description-input"
            v-model="form.description"
            :label="t('description')"
            type="textarea"
            rules="subject"
            :rows="3"
            :placeholder="t('description')"
          />

          <MRow :gutter="16" class="mt-4">
            <!-- Collection Access Level -->
            <MCol :span="form.accessLevel === 'restricted' ? 12 : 24">
              <FlotoFormItem :label="t('collection_access_level')">
                <FlotoDropdownPicker
                  :model-value="form.accessLevel"
                  :options="accessLevels"
                  @update:model-value="form.accessLevel = $event"
                >
                  <template #trigger="{ toggle }">
                    <MButton
                      variant="default"
                      class="!flex items-center justify-between w-full"
                      @click="toggle"
                    >
                      <span>{{
                        accessLevels.find((a) => a.value === form.accessLevel)?.label || 'Select'
                      }}</span>
                      <MIcon name="chevron-down" size="sm" />
                    </MButton>
                  </template>
                </FlotoDropdownPicker>
              </FlotoFormItem>
            </MCol>

            <!-- User Access Level - Only show when restricted -->
            <MCol v-if="form.accessLevel === 'restricted'" :span="12">
              <FlotoFormItem
                v-model="form.userIds"
                :label="t('user_access_level')"
                :rules="restrictedAccessRules"
              >
                <FlotoTechnicianPicker
                  v-model="form.userIds"
                  :placeholder="t('select_users')"
                  multiple
                  as-input
                  size="small"
                />
              </FlotoFormItem>
            </MCol>
          </MRow>

          <MRow v-if="form.accessLevel === 'restricted'" :gutter="16" class="mt-4">
            <!-- User Group Access Level -->
            <MCol :span="12">
              <FlotoFormItem
                v-model="form.groupIds"
                :label="t('user_group_access_level')"
                :rules="restrictedAccessRules"
              >
                <FlotoTechnicianGroupPicker
                  v-model="form.groupIds"
                  multiple
                  :placeholder="t('select_user_group')"
                />
              </FlotoFormItem>
            </MCol>
            <MCol v-if="enableMsp" :span="12">
              <FlotoFormItem :label="t('company')">
                <CompanyPicker
                  v-model="form.companyIds"
                  multiple
                  as-input
                  :placeholder="t('select_company')"
                />
              </FlotoFormItem>
            </MCol>
          </MRow>
          <template #submit><span></span></template>
        </FlotoForm>
      </div>

      <div class="p-4 border-t border-neutral-lighter flex justify-end gap-3">
        <MButton variant="default" @click="handleClose">
          {{ t('cancel') }}
        </MButton>
        <MButton variant="primary" @click="handleSave" :loading="loading">
          {{ form.id ? t('save') : t('create') }}
        </MButton>
      </div>
    </div>
  </MDrawer>
</template>

<script setup>
import { ref, computed, reactive, watch, onMounted } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { createAiFolderApi, updateAiFolderApi } from '@/modules/ai-management/ai-management-api'
import CompanyPicker from '@/components/data-picker/company-picker.vue'
import { useMspConfigComputed } from '@/state/msp-config/helpers.js'
import { useUserGroupMethods } from '@/state/user-group'
import { useTechnicianMethods } from '@/state/technician'
import { useCompanyMethods } from '@/state/company'

const props = defineProps({
  visible: {
    type: Boolean,
    default: false,
  },
  item: {
    type: Object,
    default: null,
  },
})

const emit = defineEmits(['update:visible', 'create', 'update'])

const { t } = useI18n()
const { enableMsp } = useMspConfigComputed()
const { initUserGroups } = useUserGroupMethods()
const { initTechnicians } = useTechnicianMethods()
const { initCompany } = useCompanyMethods()

// State
const drawerVisible = computed({
  get: () => props.visible,
  set: (val) => emit('update:visible', val),
})

const formRef = ref(null)
const form = reactive({
  id: null,
  name: '',
  description: '',
  accessLevel: 'public',
  companyIds: [],
  groupIds: [],
  userIds: [],
})

const loading = ref(false)

// A restricted folder needs at least one user or group, otherwise nobody can access it
const restrictedAccessRules = computed(() =>
  form.userIds.length || form.groupIds.length ? '' : 'required'
)

// Options
const accessLevels = [
  { label: 'Public', value: 'public' },
  { label: 'Private', value: 'private' },
  { label: 'Restricted', value: 'restricted' },
]

// Methods
const handleClose = () => {
  drawerVisible.value = false
  resetForm()
}

const handleSave = async () => {
  if (formRef.value) {
    try {
      await formRef.value.validate()
    } catch (e) {
      return
    }
  }

  // Pickers are hidden unless restricted, so selections left over from it must not be saved
  const payload =
    form.accessLevel === 'restricted'
      ? { ...form }
      : { ...form, userIds: [], groupIds: [], companyIds: [] }

  loading.value = true
  try {
    if (form.id) {
      const updatedFolder = await updateAiFolderApi(form.id, payload)
      emit('update', updatedFolder)
    } else {
      const newFolder = await createAiFolderApi(payload)
      emit('create', newFolder)
    }
    handleClose()
  } catch (error) {
    console.error('Failed to save folder:', error)
  } finally {
    loading.value = false
  }
}

const resetForm = () => {
  form.id = null
  form.name = ''
  form.description = ''
  form.accessLevel = 'public'
  form.companyIds = []
  form.groupIds = []
  form.userIds = []
  if (formRef.value && formRef.value.reset) {
    formRef.value.reset()
  }
}

// Update form when item changes or drawer opens
watch(
  () => props.visible,
  (val) => {
    if (val) {
      if (props.item) {
        Object.assign(form, {
          id: props.item.id,
          name: props.item.name || '',
          description: props.item.description || '',
          accessLevel: props.item.accessLevel || 'public',
          companyIds: Array.isArray(props.item.companyIds) ? props.item.companyIds : [],
          groupIds: Array.isArray(props.item.groupIds) ? props.item.groupIds : [],
          userIds: Array.isArray(props.item.userIds) ? props.item.userIds : [],
        })
      } else {
        resetForm()
      }
    }
  },
  { immediate: true }
)

onMounted(() => {
  initUserGroups()
  initTechnicians()
  if (enableMsp.value) {
    initCompany()
  }
})
</script>
