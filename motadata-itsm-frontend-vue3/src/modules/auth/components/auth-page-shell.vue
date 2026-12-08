<template>
  <div class="auth-page">
    <!-- Branded background: subtle gradient + faint repeated Motadata pattern -->
    <div class="auth-bg" aria-hidden="true">
      <svg class="auth-bg-pattern" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern
            id="motadata-auth-pattern"
            x="0"
            y="0"
            width="90"
            height="90"
            patternUnits="userSpaceOnUse"
          >
            <g transform="translate(10, 10)">
              <mask
                id="motadata-auth-mask"
                style="mask-type: luminance"
                maskUnits="userSpaceOnUse"
                x="8"
                y="8"
                width="54"
                height="54"
              >
                <path
                  d="M24.4648 61.9639H24.1289C15.235 61.9637 8.00003 54.7289 8 45.835C8 36.941 15.235 29.7062 24.1289 29.7061H24.4648V61.9639ZM62 45.834C62 54.728 54.7642 61.9639 45.8701 61.9639C36.9762 61.9637 29.7412 54.7279 29.7412 45.834V45.499H62V45.834ZM45.8701 8C54.7641 8.00008 61.999 15.2349 61.999 24.1289C61.999 33.0229 54.7641 40.2577 45.8701 40.2578H45.5352V8H45.8701ZM24.1465 8C33.0406 8 40.2754 15.2349 40.2754 24.1289V24.4463H8.01758V24.1113C8.01758 15.2349 15.2524 8.00001 24.1465 8Z"
                  fill="white"
                />
              </mask>
              <g mask="url(#motadata-auth-mask)">
                <path
                  d="M24.4644 61.9655V63.3655H25.8644V61.9655H24.4644ZM24.4644 29.7077H25.8644V28.3077H24.4644V29.7077ZM29.7408 45.5006V44.1006H28.3408V45.5006H29.7408ZM61.9996 45.5006H63.3996V44.1006H61.9996V45.5006ZM45.5348 40.2594H44.1348V41.6594H45.5348V40.2594ZM45.5348 8.00156V6.60156H44.1348V8.00156H45.5348ZM40.275 24.4479V25.8479H41.675V24.4479H40.275ZM8.01719 24.4479H6.61719V25.8479H8.01719V24.4479ZM24.4644 61.9655V60.5655H24.1285V61.9655V63.3655H24.4644V61.9655ZM24.1285 61.9655V60.5655C16.0078 60.5653 9.39964 53.9573 9.39961 45.8366H7.99961H6.59961C6.59965 55.5037 14.4614 63.3653 24.1285 63.3655V61.9655ZM7.99961 45.8366H9.39961C9.39961 37.7158 16.0077 31.1078 24.1285 31.1077V29.7077V28.3077C14.4614 28.3078 6.59961 36.1694 6.59961 45.8366H7.99961ZM24.1285 29.7077V31.1077H24.4644V29.7077V28.3077H24.1285V29.7077ZM24.4644 29.7077H23.0644V61.9655H24.4644H25.8644V29.7077H24.4644ZM61.9996 45.8356H60.5996C60.5996 53.9564 53.9906 60.5655 45.8697 60.5655V61.9655V63.3655C55.537 63.3655 63.3996 55.5028 63.3996 45.8356H61.9996ZM45.8697 61.9655V60.5655C37.7491 60.5653 31.1408 53.9564 31.1408 45.8356H29.7408H28.3408C28.3408 55.5026 36.2025 63.3653 45.8697 63.3655V61.9655ZM29.7408 45.8356H31.1408V45.5006H29.7408H28.3408V45.8356H29.7408ZM29.7408 45.5006V46.9006H61.9996V45.5006V44.1006H29.7408V45.5006ZM61.9996 45.5006H60.5996V45.8356H61.9996H63.3996V45.5006H61.9996ZM45.8697 8.00156V9.40156C53.9905 9.40163 60.5986 16.0097 60.5986 24.1305H61.9986H63.3986C63.3986 14.4633 55.5369 6.60164 45.8697 6.60156V8.00156ZM61.9986 24.1305H60.5986C60.5986 32.2513 53.9905 38.8593 45.8697 38.8594V40.2594V41.6594C55.5369 41.6593 63.3986 33.7977 63.3986 24.1305H61.9986ZM45.8697 40.2594V38.8594H45.5348V40.2594V41.6594H45.8697V40.2594ZM45.5348 40.2594H46.9348V8.00156H45.5348H44.1348V40.2594H45.5348ZM45.5348 8.00156V9.40156H45.8697V8.00156V6.60156H45.5348V8.00156ZM24.1461 8.00156V9.40156C32.267 9.40156 38.875 16.0096 38.875 24.1305H40.275H41.675C41.675 14.4632 33.8134 6.60156 24.1461 6.60156V8.00156ZM40.275 24.1305H38.875V24.4479H40.275H41.675V24.1305H40.275ZM40.275 24.4479V23.0479H8.01719V24.4479V25.8479H40.275V24.4479ZM8.01719 24.4479H9.41719V24.1129H8.01719H6.61719V24.4479H8.01719ZM8.01719 24.1129H9.41719C9.41719 16.0107 16.0242 9.40157 24.1461 9.40156V8.00156V6.60156C14.4798 6.60157 6.61719 14.4623 6.61719 24.1129H8.01719Z"
                  fill="currentColor"
                />
              </g>
            </g>
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#motadata-auth-pattern)" />
      </svg>
    </div>

    <!-- Centered content -->
    <div class="auth-content">
      <div v-if="showLogo" class="auth-logo">
        <FlotoLink :to="homeRoute">
          <img :src="companyLogo" alt="logo" />
        </FlotoLink>
      </div>

      <div class="auth-card" :style="{ maxWidth: `${maxWidth}px` }">
        <slot />
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useBrandingStore } from '@state/branding'

defineOptions({
  name: 'AuthPageShell',
})

defineProps({
  // Max width of the centered card in px
  maxWidth: {
    type: Number,
    default: 440,
  },
  // Whether to render the centered logo above the card
  showLogo: {
    type: Boolean,
    default: true,
  },
})

const brandingStore = useBrandingStore()

const companyLogo = computed(() => brandingStore.logo || '/images/motadata_full.png')
const homeRoute = computed(() => '/')
</script>
