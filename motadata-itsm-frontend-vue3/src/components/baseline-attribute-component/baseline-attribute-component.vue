<template>
  <PropertyComponentProvider>
    <div class="flex flex-1 flex-col">
      <MRow v-if="!hideAttributeDrawer" :gutter="0" class="h-0">
        <MCol class="text-right relative">
          <AddAttributeDrawer
            :default-selected-columns="(modelValue || []).map((v) => v.key)"
            :available-columns="availableColumns"
            :disabled="disabled"
            @submit="handleSubmit"
          >
            <template #trigger="{ open }">
              <a
                :style="
                  isRtl
                    ? { position: 'absolute', top: '-26px', left: '2px' }
                    : { position: 'absolute', top: '-26px', right: '2px' }
                "
                @click="open"
              >
                {{ tc('add_attribute', 2) }}
              </a>
            </template>
          </AddAttributeDrawer>
        </MCol>
      </MRow>
      <div class="flex flex-col flex-1">
        <SelectedBaselineAttributeList
          v-model="attributes"
          :disabled="disabled"
          :available-columns="availableColumns"
        />
      </div>
    </div>
  </PropertyComponentProvider>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import PropertyComponentProvider from '@/modules/asset/components/propery-component-list/property-component-provider.vue'
import { generateId } from '@/utils/id'
import { getSupportedDataApi } from '@/modules/asset-management/api/manage-baseline-api'
import SelectedBaselineAttributeList from './selected-baseline-attribute-list.vue'
import AddAttributeDrawer from './add-attribute-drawer.vue'
import { useAuthStore } from '@/state/auth/authStore'
import { useI18n } from '@/composables/useI18n'

const props = defineProps({
  modelValue: {
    type: Array,
    default() {
      return []
    },
  },
  disabled: {
    type: Boolean,
    default: false,
  },
  hideAttributeDrawer: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits(['update:modelValue'])

const authStore = useAuthStore()
const { tc } = useI18n()

const loading = ref(true)
const availableColumns = ref([])

const isRtl = computed(() => authStore.isRtl)

const attributes = computed({
  get() {
    return props.modelValue
  },
  set(value) {
    emit('update:modelValue', value)
  },
})

onMounted(() => {
  getSupportData()
})

const getSupportData = () => {
  getSupportedDataApi().then((data) => {
    loading.value = false
    availableColumns.value = data.items
  })
}

const handleSubmit = (attributes) => {
  const selectedAttributes = props.modelValue.filter(
    (v) => attributes.map((a) => a.key).indexOf(v.key) >= 0
  )
  const newAttributes = attributes.filter(
    (a) => props.modelValue.map((v) => v.key).indexOf(a.key) === -1
  )
  emit('update:modelValue', [
    ...(selectedAttributes || []),
    ...(newAttributes.map((a) => ({ ...a, guid: generateId() })) || []),
  ])
}
</script>
