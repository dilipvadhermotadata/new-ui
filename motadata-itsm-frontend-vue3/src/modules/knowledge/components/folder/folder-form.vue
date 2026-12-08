<template>
  <MRow class="px-4">
    <MCol>
      <FlotoFormItem
        id="name"
        v-model="props.folder.name"
        :label="t('name')"
        auto-focus
        rules="required|short_text"
        :placeholder="t('name')"
      />
      <FlotoFormItem
        id="description"
        v-model="props.folder.description"
        :label="t('description')"
        :rows="2"
        :placeholder="t('description_instruction')"
        type="textarea"
      />
      <MRow v-if="enableMsp">
        <MCol :size="6">
          <FlotoFormItem id="company-picker" :label="t('company')" hide-message>
            <CompanyPicker
              v-model="props.folder.companyIds"
              multiple
              as-input
              :include-archived="true"
            />
          </FlotoFormItem>
        </MCol>
      </MRow>
      <MRow v-if="props.folder.name !== 'Trash'">
        <MCol :sm="6" :size="12">
          <FlotoFormItem id="owner-picker" :label="t('owner')">
            <FlotoRequesterPicker
              v-model="props.folder.ownerId"
              as-input
              :placeholder="t('select')"
            />
          </FlotoFormItem>
        </MCol>
      </MRow>
      <MRow>
        <MCol :sm="6" :size="12">
          <FlotoFormItem
            id="read-permission-support-portal"
            v-model="props.folder.readPermission"
            rules="required"
            :label="t('read_permission_support_portal')"
          >
            <FlotoDropdownPicker
              v-model="props.folder.readPermission"
              as-input
              :options="readPermissionOptions"
              :disabled="disabled"
              :placeholder="t('select')"
            />
          </FlotoFormItem>
        </MCol>
      </MRow>
      <FlotoFormItem
        v-if="['requester', 'requester_group'].indexOf(props.folder.readPermission) >= 0"
        :key="`requester-read-permission-${props.folder.readPermission}`"
        id="requester-read-permission"
        v-model="props.folder.readUsers"
        rules="required"
        :label="tc(props.folder.readPermission, 2)"
      >
        <component
          :is="
            props.folder.readPermission === 'requester'
              ? 'FlotoRequesterPicker'
              : 'FlotoRequesterGroupPicker'
          "
          v-model="props.folder.readUsers"
          mandatory-selection
          multiple
          as-input
          :disabled="disabled"
          :placeholder="t('select')"
        />
      </FlotoFormItem>
      <MRow>
        <MCol :sm="6" :size="12">
          <FlotoFormItem
            id="read-permission-technician-portal"
            v-model="props.folder.techReadPermission"
            rules="required"
            :label="t('read_permission_technician_portal')"
          >
            <FlotoDropdownPicker
              v-model="props.folder.techReadPermission"
              as-input
              :options="techReadPermissionOptions"
              :disabled="disabled"
              @update:model-value="resetWriteUsers"
            />
          </FlotoFormItem>
        </MCol>
      </MRow>
      <FlotoFormItem
        v-if="['technician', 'technician_group'].indexOf(props.folder.techReadPermission) >= 0"
        :key="`technician-read-permission-${props.folder.techReadPermission}`"
        id="technician-read-permission"
        v-model="props.folder.readPermissionTechnicianIds"
        rules="required"
        :label="tc(props.folder.techReadPermission, 2)"
      >
        <component
          :is="
            props.folder.techReadPermission === 'technician'
              ? 'FlotoTechnicianPicker'
              : 'FlotoTechnicianGroupPicker'
          "
          v-model="props.folder.readPermissionTechnicianIds"
          multiple
          mandatory-selection
          as-input
          :disabled="disabled"
          @update:model-value="handleReadPermissionTechnicianIdsChange"
        />
      </FlotoFormItem>
      <MRow>
        <MCol :sm="6" :size="12">
          <FlotoFormItem
            id="write-permission"
            v-model="props.folder.writePermission"
            rules="required"
            :label="t('write_permission')"
          >
            <FlotoDropdownPicker
              v-model="props.folder.writePermission"
              as-input
              :options="writePermissionOptions"
              :disabled="
                ['technician', 'technician_group'].indexOf(props.folder.techReadPermission) >= 0
                  ? true
                  : disabled
              "
            />
          </FlotoFormItem>
        </MCol>
      </MRow>
      <FlotoFormItem
        v-if="['technician', 'technician_group'].indexOf(props.folder.writePermission) >= 0"
        :key="`technician-write-permission-${props.folder.writePermission}`"
        id="technician-write-permission"
        vid="technician-write-permission"
        v-model="props.folder.writeUsers"
        rules="required"
        :label="tc(props.folder.writePermission, 2)"
      >
        <component
          :is="
            props.folder.writePermission === 'technician'
              ? 'FlotoTechnicianPicker'
              : 'FlotoTechnicianGroupPicker'
          "
          v-model="props.folder.writeUsers"
          multiple
          mandatory-selection
          as-input
          :disabled="disabled"
          :exclude-ids="
            props.folder.techReadPermission === 'technician' ? excludedTechnicianWriteUserIds : []
          "
          :hidden-options-keys="
            props.folder.techReadPermission === 'technician' ? excludedTechnicianWriteUserIds : []
          "
          :visible-options-keys="
            props.folder.techReadPermission === 'technician_group' ? visibleGroupWriteUserIds : []
          "
        />
      </FlotoFormItem>
    </MCol>
  </MRow>
</template>

<script setup>
import { reactive, watch, toRefs, computed, onMounted } from 'vue'
import { useI18n } from '@/composables/useI18n'
import CompanyPicker from '@/components/data-picker/company-picker.vue'
import { useMspConfigComputed } from '@/state/msp-config/helpers.js'
import { useTechnicianComputed } from '@/state/technician/helpers.js'
import { useUserGroupComputed, useUserGroupMethods } from '@/state/user-group/helpers.js'
import { readPermissions, writePermissions, techReadPermissions } from './helpers/utils'

defineOptions({ name: 'FolderForm' })

const props = defineProps({
  folder: { type: Object, required: true },
  resetForm: { type: Function, required: true },
  disabled: { type: Boolean, default: false },
})

const { t, tc } = useI18n()
const { enableMsp } = useMspConfigComputed()
const { technicianOptions } = useTechnicianComputed()
const { technicianGroupsOptions } = useUserGroupComputed()

const readPermissionOptions = readPermissions().map((r) => r)
const writePermissionOptions = writePermissions().map((r) => r)
const techReadPermissionOptions = techReadPermissions().map((r) => r)

const state = reactive({
  excludedTechnicianWriteUserIds: [],
  visibleGroupWriteUserIds: [],
})

const { excludedTechnicianWriteUserIds, visibleGroupWriteUserIds } = toRefs(state)

watch(
  () => props.folder,
  (val) => {
    Object.assign(props.folder, val || {})
  },
  { deep: true }
)

// Keep parent form state in sync for validation (name required)
watch(
  () => props.folder.name,
  () => {
    props.resetForm({
      ...props.folder,
      name: props.folder.name,
    })
  }
)

watch(
  () => props.folder.readPermission,
  (newValue, oldValue) => {
    if (newValue !== oldValue) {
      props.resetForm({
        ...props.folder,
        readUsers: [],
      })
    }
  }
)

watch(
  () => props.folder.writePermission,
  (newValue, oldValue) => {
    if (newValue !== oldValue) {
      props.resetForm({
        ...props.folder,
        writeUsers:
          (props.folder.readPermissionTechnicianIds || []).length > 0
            ? props.folder.readPermissionTechnicianIds
            : [],
      })
    }
  }
)

watch(
  () => props.folder.techReadPermission,
  (newValue, oldValue) => {
    if (newValue !== oldValue) {
      props.resetForm({
        ...props.folder,
        writePermission: props.folder.techReadPermission,
      })
    }
  }
)

function handleReadPermissionTechnicianIdsChange() {
  resetWriteUsers()

  if (props.folder.techReadPermission === 'technician') {
    let options = []
    options = technicianOptions.value.filter(
      (i) => (props.folder.readPermissionTechnicianIds || []).indexOf(i.id) === -1
    )
    excludedTechnicianWriteUserIds.value = options.map((i) => i.id)
  }

  if (props.folder.techReadPermission === 'technician_group') {
    let groupOptions = []
    groupOptions = technicianGroupsOptions.value.filter(
      (i) => (props.folder.readPermissionTechnicianIds || []).indexOf(i.key) >= 0
    )
    visibleGroupWriteUserIds.value = groupOptions.map((i) => i.key)
  }
}

function resetWriteUsers() {
  if (
    props.folder.techReadPermission !== 'all_technician' &&
    props.folder.techReadPermission === props.folder.writePermission
  ) {
    props.resetForm({
      ...props.folder,
      writeUsers: props.folder.readPermissionTechnicianIds,
    })
  }
}

// created hook logic
if (props.folder.id) {
  props.resetForm({
    ...props.folder,
    writeUsers: props.folder.writeUsers,
  })
} else {
  handleReadPermissionTechnicianIdsChange()
}
</script>

<style scoped></style>
