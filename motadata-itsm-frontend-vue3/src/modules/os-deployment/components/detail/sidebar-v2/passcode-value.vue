<template>
  <MInput
    :model-value="passcode || '---'"
    :type="showPasscode ? 'text' : 'password'"
    read-only
    class="w-full"
  >
    <template #suffix>
      <MIcon
        :name="showPasscode ? 'eye-slash' : 'eye'"
        size="md"
        class="cursor-pointer text-neutral-light"
        :aria-label="showPasscode ? t('hide') : t('show')"
        @click="showPasscode = !showPasscode"
      />
    </template>
  </MInput>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'OsDeploymentPasscodeValue' })

defineProps({
  passcode: { type: String, default: null },
})

const { t } = useI18n()

const showPasscode = ref(false)
</script>
