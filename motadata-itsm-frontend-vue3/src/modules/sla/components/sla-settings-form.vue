<template>
  <MRow>
    <MCol>
      <MSwitch
        :checked="settings.allowToEditDueBy"
        size="small"
        class="mx-1"
        @change="(checked) => (settings.allowToEditDueBy = checked)"
      />
      {{ tc('allow_user_to_edit_due_by') }}
    </MCol>
  </MRow>
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'SLASettingsForm' })

const { tc } = useI18n()

defineProps({
  settings: { type: Object, required: true },
})
</script>
