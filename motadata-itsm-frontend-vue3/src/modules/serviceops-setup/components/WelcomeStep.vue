<template>
  <div class="w-full p-12 h-full flex items-start justify-center mt-20">
    <MRow class="flex items-center justify-center w-full">
      <MCol :span="10">
        <div class="text-center">
          <div class="mb-8 flex justify-center">
            <div
              class="w-20 h-20 rounded-xl bg-neutral-lighter flex items-center justify-center text-primary"
            >
              <MIcon class="relative top-4 left-4" name="paper-plane" size="5x" />
            </div>
          </div>

          <h1 class="font-semibold text-neutral mb-4">
            {{ t('welcome_to_serviceops') }}
          </h1>
          <p class="text-base text-light mb-4">
            {{ t('wizard_description') }}
          </p>

          <p class="text-sm text-primary-dark m-0">
            {{ t('wizard_info') }}
          </p>

          <div class="text-sm text-light font-semibold m-6">
            {{ t('serviceops_version_name', { name: serviceopsVersion }) }}
          </div>

          <MButton variant="primary" @click="handleStartWizard">
            <div class="flex items-center justify-center">
              {{ t('start_wizard') }}
              <MIcon name="arrow-right" size="md" class="ml-2" />
            </div>
          </MButton>
        </div>
      </MCol>
    </MRow>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import { useLicenseComputed } from '@/state/license/helpers'
import { useI18n } from '@/composables/useI18n'
defineOptions({
  name: 'WelcomeStep',
})
const { t } = useI18n()

const { license } = useLicenseComputed()
const serviceopsVersion = computed(() => license.value?.appVersion)

const emit = defineEmits(['next'])

const handleStartWizard = () => {
  emit('next')
}
</script>

<style lang="less" scoped>
// No custom styles needed - using Tailwind utility classes
</style>
