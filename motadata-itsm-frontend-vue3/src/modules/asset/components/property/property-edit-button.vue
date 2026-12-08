<template>
  <MTooltip>
    <template #trigger>
      <MButton
        variant="transparent"
        shape="circle"
        size="small"
        :shadow="false"
        :aria-label="t('edit')"
        @click="emit('click')"
      >
        <MIcon
          :id="`edit-${__tc(item.type)}-property-${item.id}`"
          name="lucide-square-pen"
          size="md"
          class="text-primary-on-hover"
        />
      </MButton>
    </template>
    {{ t('edit') }}
  </MTooltip>
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'PropertyEditButton' })

defineProps({
  item: { type: Object, required: true },
})

const emit = defineEmits(['click'])

const { t, __tc } = useI18n()
</script>
