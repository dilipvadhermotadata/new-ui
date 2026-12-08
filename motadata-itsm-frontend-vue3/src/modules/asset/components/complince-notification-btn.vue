<template>
  <FlotoDeleteBtn
    :class="{ invisible: disabled }"
    :message="
      __t(
        asset.swComplianceAlert
          ? 'confirm_turoff_installation_notification'
          : 'confirm_turnon_installation_notification'
      )
    "
    @confirm="handleUpdate"
  >
    <template #trigger>
      <MButton
        variant="neutral-lighter"
        :shadow="false"
        shape="circle"
        :class="{
          'text-light': asset.swComplianceAlert,
          'text-secondary-red': !asset.swComplianceAlert,
        }"
        @click="$emit('trigger')"
      >
        <MIcon v-if="asset.swComplianceAlert" name="bell" size="md" />
        <MIcon v-else name="bell-slash" size="md" />
      </MButton>
    </template>
  </FlotoDeleteBtn>
</template>

<script setup>
import { defineProps, defineEmits } from 'vue'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'ComplinceNotificationBtn' })

const { t, tc, __t } = useI18n()

const props = defineProps({
  disabled: { type: Boolean, default: false },
  asset: { type: Object, required: true },
})

const emit = defineEmits(['update', 'trigger'])

function handleUpdate() {
  emit('update', { swComplianceAlert: !props.asset.swComplianceAlert })
}
</script>
