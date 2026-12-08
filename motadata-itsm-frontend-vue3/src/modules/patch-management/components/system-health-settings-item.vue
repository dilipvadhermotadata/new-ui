<template>
  <div :class="{ 'bg-gradient bordered border-neutral-light rounded': markBgColor }">
    <div class="flex justify-end pt-2">
      <FlotoAnchorLink
        :aria-label="t('edit')"
        class="text-neutral mx-2"
        @click="emit('edit', settings)"
      >
        <MTooltip>
          <template v-slot:trigger>
            <MButton variant="transparent" :shadow="false" class="small-icon-button"
              ><MIcon name="pencil" size="lg"
            /></MButton>
          </template>
          {{ t('edit') }}
        </MTooltip>
      </FlotoAnchorLink>
    </div>
    <MRow
      ><MCol class="ml-6" :size="12"
        ><h6>{{ tc('as_highly_vulnerable') }}</h6></MCol
      ></MRow
    >
    <MDivider />
    <MRow class="mb-1"
      ><MCol class="ml-6" :size="4"
        ><FlotoFormItemReadOnly
          >{{ settings.highlyVulnerableCriticalPatch || 0 }} -
          {{ __t('critical_severity') }}</FlotoFormItemReadOnly
        ></MCol
      ></MRow
    >
    <MRow class="mb-1"
      ><MCol class="ml-6" :size="4"
        ><FlotoFormItemReadOnly
          >{{ settings.highlyVulnerableImportantPatches || 0 }} -
          {{ __t('important_severity') }}</FlotoFormItemReadOnly
        ></MCol
      ></MRow
    >
    <MRow class="mb-1"
      ><MCol class="ml-6" :size="4"
        ><FlotoFormItemReadOnly
          >{{ settings.highlyVulnerableModeratePatch || 0 }} -
          {{ __t('moderate_severity') }}</FlotoFormItemReadOnly
        ></MCol
      ></MRow
    >
    <MRow class="mb-1"
      ><MCol class="ml-6" :size="4"
        ><FlotoFormItemReadOnly
          >{{ settings.highlyVulnerableLowPatch || 0 }} -
          {{ __t('low_severity') }}</FlotoFormItemReadOnly
        ></MCol
      ></MRow
    >
    <MDivider />
    <MRow
      ><MCol class="ml-6" :size="12"
        ><h6>{{ tc('as_vulnerable') }}</h6></MCol
      ></MRow
    >
    <MDivider />
    <MRow class="mb-1"
      ><MCol class="ml-6" :size="4"
        ><FlotoFormItemReadOnly
          >{{ settings.vulnerableCriticalPatch || 0 }} -
          {{ __t('critical_severity') }}</FlotoFormItemReadOnly
        ></MCol
      ></MRow
    >
    <MRow class="mb-1"
      ><MCol class="ml-6" :size="4"
        ><FlotoFormItemReadOnly
          >{{ settings.vulnerableImportantPatches || 0 }} -
          {{ __t('important_severity') }}</FlotoFormItemReadOnly
        ></MCol
      ></MRow
    >
    <MRow class="mb-1"
      ><MCol class="ml-6" :size="4"
        ><FlotoFormItemReadOnly
          >{{ settings.vulnerableModeratePatch || 0 }} -
          {{ __t('moderate_severity') }}</FlotoFormItemReadOnly
        ></MCol
      ></MRow
    >
    <MRow class="mb-1"
      ><MCol class="ml-6" :size="4"
        ><FlotoFormItemReadOnly
          >{{ settings.vulnerableLowPatch || 0 }} - {{ __t('low_severity') }}</FlotoFormItemReadOnly
        ></MCol
      ></MRow
    >
    <MRow>
      <MCol class="ml-6 my-2" :size="4">
        <div class="flex flex-1 items-center">
          <MSwitch :checked="settings.onlyApprovedPatch" size="small" class="cursor-default" />
          <div class="flex-1 ml-3">{{ __t('consider_only_approved_patch') }}</div>
        </div>
      </MCol>
    </MRow>
  </div>
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'
import { useAuthComputed } from '@/state/auth/helpers'

defineOptions({ name: 'SystemHealthSettingsItem' })

const props = defineProps({
  settings: { type: Object, required: true },
  markBgColor: { type: Boolean, default: true },
})
const emit = defineEmits(['edit'])
const { t, tc, __t } = useI18n()
const { isRtl } = useAuthComputed()
</script>
