<template>
  <div
    class="relative flex w-full min-h-screen items-center justify-center overflow-hidden bg-white text-[var(--error-page-ink)] font-[-apple-system,BlinkMacSystemFont,'Inter','Segoe_UI',sans-serif]"
  >
    <!-- Background grid -->
    <div
      class="pointer-events-none absolute inset-0 bg-[linear-gradient(rgba(0,0,0,0.045)_1px,transparent_1px),linear-gradient(90deg,rgba(0,0,0,0.045)_1px,transparent_1px)] [background-size:60px_60px] [-webkit-mask-image:radial-gradient(ellipse_70%_70%_at_50%_50%,black_30%,transparent_100%)] [mask-image:radial-gradient(ellipse_70%_70%_at_50%_50%,black_30%,transparent_100%)]"
    />

    <!-- Corner brackets -->
    <div
      class="pointer-events-none absolute top-6 left-6 h-10 w-10 border-t border-l border-black/[0.12]"
    />
    <div
      class="pointer-events-none absolute top-6 right-6 h-10 w-10 border-t border-r border-black/[0.12]"
    />
    <div
      class="pointer-events-none absolute bottom-6 left-6 h-10 w-10 border-b border-l border-black/[0.12]"
    />
    <div
      class="pointer-events-none absolute bottom-6 right-6 h-10 w-10 border-b border-r border-black/[0.12]"
    />

    <div class="relative z-[1] max-w-[520px] p-8 text-center">
      <!-- Logo (company logo from branding store, same as system login) -->
      <FlotoLink :to="homeRoute" class="mb-14 inline-flex items-center justify-center no-underline">
        <img loading="lazy" :src="companyLogo" alt="logo" class="block h-[50px] w-auto" />
      </FlotoLink>

      <!-- Status code -->
      <div class="mb-8 flex items-center justify-center gap-4">
        <span
          class="h-px max-w-[60px] flex-1 bg-[linear-gradient(to_right,transparent,rgba(0,0,0,0.15))]"
        />
        <div
          class="relative text-[96px] font-black leading-none tracking-[-6px] text-[var(--error-page-ink)] after:pointer-events-none after:absolute after:inset-0 after:content-[attr(data-code)] after:bg-clip-text after:text-transparent after:[-webkit-background-clip:text] after:[background-image:repeating-linear-gradient(to_bottom,transparent_0px,transparent_3px,rgba(255,255,255,0.32)_3px,rgba(255,255,255,0.32)_4px)] max-[480px]:text-[64px] max-[480px]:tracking-[-4px]"
          :data-code="code"
        >
          {{ code }}
        </div>
        <span
          class="h-px max-w-[60px] flex-1 bg-[linear-gradient(to_left,transparent,rgba(0,0,0,0.15))]"
        />
      </div>

      <div
        v-if="tag"
        class="mb-[18px] inline-flex items-center gap-1.5 rounded-[20px] border border-black/[0.08] bg-black/[0.04] px-3 py-1 text-[11px] font-medium uppercase tracking-[1.5px] text-[var(--error-page-text-muted)]"
      >
        {{ tag }}
      </div>

      <h1
        class="mb-3 text-[28px] font-bold leading-[1.2] tracking-[-0.5px] text-[var(--error-page-ink)] max-[480px]:text-[22px]"
      >
        {{ heading }}
      </h1>
      <p
        v-if="description"
        class="mb-10 text-[14px] leading-[1.75] text-[var(--error-page-text-secondary)]"
      >
        {{ description }}
      </p>

      <div class="flex items-center justify-center gap-2.5">
        <FlotoLink
          :to="homeRoute"
          class="inline-flex cursor-pointer items-center gap-[7px] rounded-lg bg-[var(--error-page-ink)]! px-[22px] py-2.5 text-[13px] font-semibold text-white! no-underline [transition:opacity_0.15s,transform_0.1s] hover:-translate-y-px hover:text-white! hover:opacity-[0.82] active:translate-y-0"
        >
          <svg
            viewBox="0 0 24 24"
            class="h-[14px] w-[14px] fill-none stroke-white stroke-2 [stroke-linecap:round] [stroke-linejoin:round]"
          >
            <path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z" />
            <polyline points="9 22 9 12 15 12 15 22" />
          </svg>
          {{ ctaLabel }}
        </FlotoLink>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useAuthComputed } from '@/state/auth/helpers'
import { useModulesStore } from '@/state/modulesStore'
import { useBrandingStore } from '@state/branding'

defineOptions({
  name: 'ErrorPageShell',
})

const props = defineProps({
  // Big scanline status code, e.g. "404", "500", "200"
  code: {
    type: [String, Number],
    required: true,
  },
  // Small uppercase pill above the heading
  tag: {
    type: String,
    default: '',
  },
  heading: {
    type: String,
    default: '',
  },
  description: {
    type: String,
    default: '',
  },
  // Primary button label; falls back to the shared "Return to Home" copy
  ctaText: {
    type: String,
    default: '',
  },
})

const { t } = useI18n()
const { isPortalLogin } = useAuthComputed()
const modulesStore = useModulesStore()
const brandingStore = useBrandingStore()

// Company logo from branding (white-label aware), same as the system login page
const companyLogo = computed(() => brandingStore.logo || '/images/motadata_full.png')

const ctaLabel = computed(() => props.ctaText || t('error_home_cta', 'Return to Home'))

const homeRoute = computed(() => {
  if (isPortalLogin.value) {
    return modulesStore.getModuleRoute('support-portal')
  }
  return modulesStore.getModuleRoute('dashboard')
})
</script>
