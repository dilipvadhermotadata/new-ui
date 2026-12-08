<template>
  <div class="material-input-no-border mt-1">
    <span v-if="slaData.name" class="ant-input read-only-value">
      {{ slaData.name }}
      {{ slaData.archived ? `(${t('archived')})` : '' }}
    </span>
    <span v-else class="mx-2">{{ '---' }}</span>
    <!-- <MDivider class="mt-2 mb-0" /> -->
  </div>
</template>

<script setup>
import { ref, watch } from 'vue'
import { getSlaApi } from '@modules/sla/sla-api'
import { useI18n } from '@/composables/useI18n'

defineOptions({
  name: 'SlaName',
})

// Props
const props = defineProps({
  slaId: { type: Number, default: undefined },
  moduleName: { type: String, required: true },
})

// Composables
const { t } = useI18n()

// Reactive data
const slaData = ref({})

// Methods
const getSlaData = async () => {
  if (props.slaId) {
    try {
      const response = await getSlaApi(props.moduleName, props.slaId, {
        params: {
          archived: true,
        },
      })
      slaData.value = response
    } catch (error) {
      console.error('Error fetching SLA data:', error)
      slaData.value = {}
    }
  } else {
    slaData.value = {}
  }
}

// Watch for slaId changes
watch(() => props.slaId, getSlaData, { immediate: true })
</script>
