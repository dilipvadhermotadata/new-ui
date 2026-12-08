<template>
  <MFloatButtonGroup :open="open" trigger="click" type="primary" backdrop @update:open="toggle">
    <template #icon>
      <MIcon name="plus" size="lg" />
      <span class="sr-only">{{ t('create') }}</span>
    </template>
    <template #closeIcon>
      <MIcon name="times" size="lg" />
      <span class="sr-only">{{ t('close') }}</span>
    </template>
    <MFloatButton :description="__t('create_dashboard')" @click="pick('create-dashboard')">
      <template #icon>
        <MIcon name="table-grid" size="md" />
      </template>
    </MFloatButton>
    <MFloatButton :description="__t('create_widget')" @click="pick('create-widget')">
      <template #icon>
        <MIcon name="dashboard-bar-chart" size="md" />
      </template>
    </MFloatButton>
  </MFloatButtonGroup>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'DashboardCreateMenu' })

const emit = defineEmits(['create-dashboard', 'create-widget', 'open-change'])

const { t, __t } = useI18n()

const open = ref(false)

// the stack this FAB grows into overlaps whatever sits above it, so anything anchored
// to the same corner needs to know the menu is out; Ant re-reports `false` on every
// outside click, hence the guard
const toggle = (next) => {
  if (next === open.value) return
  open.value = next
  emit('open-change', next)
}

const pick = (event) => {
  toggle(false)
  emit(event)
}
</script>
