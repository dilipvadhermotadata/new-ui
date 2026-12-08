<template>
  <div class="ai-bot-landing h-full p-5">
    <div class="header flex flex-1 items-center">
      <div class="flex flex-1 flex-col">
        <div>
          <img loading="lazy" src="/images/hand-wave.svg" width="42px" height="42px" />
        </div>
        <div class="flex flex-1 flex-col">
          <div class="text-2xl">Hi there</div>
          <div class="md-text-xs">we are here to help you</div>
        </div>
      </div>
      <div class="flex">
        <img loading="lazy" src="/images/star.svg" width="30px" height="30px" />
      </div>
    </div>
    <div class="content">
      <div class="content-box mt-2">
        <div class="p-3">
          <h6>Start a conversation</h6>
          <MButton @click="$emit('start-chat')">
            <MIcon name="paper-plane" /> Send us a message
          </MButton>
        </div>
        <a-divider class="m-0 p-0" />
        <div class="px-3 py-2">
          <FlotoAnchorLink @click="$emit('view-conversation')">
            See all your conversations
          </FlotoAnchorLink>
        </div>
      </div>
      <div class="content-box mt-3">
        <div class="p-3">
          <h6>Find your answer now</h6>
          <a-input-group compact class="input-group-container">
            <div class="flex-1">
              <a-input
                v-model:value="searchTerm"
                class="bot-serch-input"
                :auto-focus="true"
                placeholder="Search our knowledge"
                @press-enter="searchKb"
              />
            </div>
            <div
              class="cursor-pointer px-3 bg-primary flex items-center justify-center text-white rounded rounded-tl-none rounded-bl-none"
              style="display: inline-flex"
              @click="searchKb"
            >
              <MIcon name="chevron-right" />
            </div>
          </a-input-group>
        </div>
      </div>
    </div>
    <div class="bot-background"></div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useCurrentModule } from '@/composables/useCurrentModule'

// AIDEV-NOTE: Migrated from Vue 2 - 2025-01-24
// Original: /vue2-code/src/components/chat/ai-bot/ai-bot-landing.vue
// Changes: Converted to Composition API, updated Ant Design components

defineOptions({
  name: 'AIBotLanding',
})

defineEmits(['start-chat', 'view-conversation'])

// Composables
const router = useRouter()
const currentModule = useCurrentModule()

// State
const searchTerm = ref('')

// Methods
const searchKb = () => {
  router.push(
    currentModule.getRoute('all-articles', {
      state: { keyword: searchTerm.value },
    })
  )
}
</script>

<style scoped>
.input-group-container {
  top: 3px !important;
  display: flex !important;
}

.input-group-container :deep(.ant-input-number) {
  border-top-right-radius: 0;
  border-bottom-right-radius: 0;
}

.input-group-container :deep(.duration-type .ant-select-selection) {
  background-color: var(--neutral-lightest);
  color: var(--neutral-regular);
}

.bot-serch-input:focus {
  outline: none;
  box-shadow: none;
}
</style>
