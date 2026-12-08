<template>
  <FlotoDropdownPicker
    v-bind="$attrs"
    :options="options"
    :searchable="searchable"
    :model-value="modelValue"
    @update:modelValue="handleUpdate"
  />
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { getRolesApi } from '@/modules/roles/roles-api'
import { useI18n } from '@/composables/useI18n'

defineOptions({
  name: 'FlotoRolePicker',
})

// Props
const props = defineProps({
  searchable: {
    type: Boolean,
    default: true,
  },
  modelValue: {
    type: [Number, Array, String],
    default: undefined,
  },
  mandatory: {
    type: Boolean,
    default: false,
  },
  isRequester: {
    type: Boolean,
    default: false,
  },
  roles: {
    type: Array,
    default: undefined,
  },
  keepUnassigned: {
    type: Boolean,
    default: false,
  },
})

// Emits
const emit = defineEmits([
  'update:modelValue',
  'super-admin-role',
  'dashboard-viewer-role',
  'report-viewer-role',
  'set-default-value',
  'roleSelected',
])

// Composables
const { t, tc } = useI18n()

// Data
const loadedOptions = ref([])
const selectedEventName = 'roleSelected'

// Computed
const options = computed(() => {
  return [
    ...(props.keepUnassigned
      ? [
          {
            text: tc('default'),
            key: 0,
            label: tc('default'),
            value: 0,
            id: 0,
            avatar: 'user',
            avatarType: 'icon',
          },
        ]
      : []),
    // Read props.roles live: callers may fill it after this picker mounts
    ...(Array.isArray(props.roles) ? props.roles : loadedOptions.value),
  ]
})

// Methods
const handleUpdate = (value) => {
  emit('update:modelValue', value)
  emit('roleSelected', value)
}

const setDefaultValue = (options) => {
  if (props.mandatory) {
    let defaultValue = options.find((v) => v.isDefault)
    if (!defaultValue) {
      defaultValue = options[0]
    }
    if (defaultValue) {
      emit('update:modelValue', [defaultValue.id])
      emit('set-default-value', [defaultValue.id])
    }
  }
}

const loadRoles = async () => {
  if (Array.isArray(props.roles)) {
    return
  }

  try {
    const { items } = await getRolesApi(null, 1000, 0, {
      fullobject: false,
      userType: props.isRequester ? 'requester' : undefined,
    })

    emit(
      'super-admin-role',
      (items || []).filter((i) => i.roleType === 'super_admin')
    )
    emit(
      'dashboard-viewer-role',
      (items || []).filter((i) => i.name === 'Dashboard Viewer')
    )
    emit(
      'report-viewer-role',
      (items || []).filter((i) => i.name === 'Report Viewer')
    )

    // Set default value if needed
    if (!props.modelValue || !(props.modelValue || []).length) {
      setDefaultValue(items)
    }

    loadedOptions.value = items.map((i) => ({ ...i, key: i.id }))
  } catch (error) {
    console.error('Error loading roles:', error)
    loadedOptions.value = []
  }
}

// Lifecycle
onMounted(() => {
  loadRoles()
})
</script>
