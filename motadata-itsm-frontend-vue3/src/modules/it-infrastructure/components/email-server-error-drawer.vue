<template>
  <MDrawer
    :open="open"
    width="30%"
    :closable="true"
    @update:open="(val) => emit('update:open', val)"
  >
    <template #trigger><span /></template>
    <template #title>
      <div class="flex flex-col gap-1">
        <span class="text-lg font-semibold">{{ t('error_details') }}</span>
        <span
          v-if="howToSolveUrl"
          class="text-sm font-normal text-neutral-darker flex flex-row items-center flex-wrap gap-1"
        >
          {{ t('to_solve_error_click_how_to_solve') }}
          <a
            :href="howToSolveUrl"
            target="_blank"
            rel="noopener noreferrer"
            class="!text-primary !underline !underline-offset-2 inline-flex items-center gap-1"
          >
            {{ t('how_to_solve') }}
            <MIcon name="external-link" size="sm" />
          </a>
        </span>
      </div>
    </template>
    <FlotoFixedView>
      <FlotoScrollView>
        <div class="px-4 py-3">
          <p v-if="errorDetail" class="text-secondary-red font-semibold text-md mb-3">
            {{ t('error') }} : {{ errorDetail }}
          </p>

          <section v-if="whyBullets.length" class="mb-4">
            <h6 class="!mb-2 text-neutral-darker">{{ t('why_this_error_occurs') }}</h6>
            <ul class="list-disc pl-5 text-md text-neutral">
              <li v-for="(item, idx) in whyBullets" :key="`why-${idx}`" class="mb-1">
                {{ item }}
              </li>
            </ul>
          </section>

          <MDivider v-if="whyBullets.length && howToFixBullets.length" class="!my-3" />

          <section v-if="howToFixBullets.length">
            <h6 class="!mb-2 text-neutral-darker">{{ t('how_to_fix_it') }}</h6>
            <ul class="list-disc pl-5 text-md text-neutral">
              <li v-for="(item, idx) in howToFixBullets" :key="`fix-${idx}`" class="mb-1">
                {{ item }}
              </li>
            </ul>
          </section>

        </div>
      </FlotoScrollView>
    </FlotoFixedView>
  </MDrawer>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useEmailErrorResolution } from '../helpers/use-email-error-resolution'

defineOptions({ name: 'EmailServerErrorDrawer' })

const props = defineProps({
  open: { type: Boolean, default: false },
  errorCode: { type: [String, Number], default: '' },
  errorDetail: { type: String, default: '' },
})

const emit = defineEmits(['update:open'])

const { t } = useI18n()
const { getErrorResolution } = useEmailErrorResolution()

// why/how-to-fix bullets come from the module translation files (keyed by error
// code); the how-to-solve URL is static.
const resolution = computed(() => getErrorResolution(props.errorCode))
const whyBullets = computed(() => resolution.value.whyBullets)
const howToFixBullets = computed(() => resolution.value.howToFixBullets)
const howToSolveUrl = computed(() => resolution.value.howToSolveUrl)
</script>
