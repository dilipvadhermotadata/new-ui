<template>
  <MCol class="p-6 min-w-0">
    <MRow>
      <div class="flex flex-1 items-center min-w-0" style="white-space: nowrap">
        <MTooltip placement="topLeft">
          <template #trigger>
            <div class="item-title flex-1 min-w-0 text-ellipsis font-semibold">
              {{ department.name }}
            </div>
          </template>
          {{ department.name }}
        </MTooltip>
        <slot name="prefix-action"></slot>
        <slot name="item-short-action"></slot>
        <slot name="item-add-action"></slot>
        <slot name="edit-action"></slot>
        <MTooltip>
          <template #trigger>
            <MButton
              variant="transparent"
              class="small-icon-button"
              :aria-label="t('remove_department')"
              tabindex="0"
              @click="emit('remove', department)"
            >
              <MIcon
                :id="`remove-department-${department.id}-${department.label}`"
                name="trash-alt"
                class="text-secondary-red"
              />
            </MButton>
          </template>
          {{ t('remove_department') }}
        </MTooltip>
      </div>
    </MRow>
    <MRow class="font-thin md-text-xs text-neutral">
      <span>
        {{ t('department_head_title', { title: department.departmentHeadName || '---' }) }}
      </span>
    </MRow>
  </MCol>
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'TreeItem' })

const { t, tc } = useI18n()

const emit = defineEmits(['remove'])

defineProps({
  department: { type: Object, required: true },
})
</script>
