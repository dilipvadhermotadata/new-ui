<template>
  <FlotoLink :to="cardAction" class="admin-module-card" @click="recordOpen">
    <MCard
      class="m-interactive-card admin-module-card__surface"
      :class="{ 'is-highlighted': highlighted, 'is-flat': flat }"
      :bordered="!flat"
    >
      <div class="admin-module-card__head">
        <span class="admin-module-card__icon">
          <MIcon :name="item.icon" size="lg" />
        </span>
        <MarkedContent
          :text="highlightTerm"
          :content="item.title"
          class="admin-module-card__title-wrap admin-module-card__title"
        />
      </div>
      <MarkedContent
        v-if="item.description"
        :text="highlightTerm"
        :content="item.description"
        class="admin-module-card__desc-wrap admin-module-card__desc"
      />
    </MCard>
  </FlotoLink>
</template>

<script setup>
import { computed } from 'vue'
import { recordModuleUsageApi } from '@/state/module-usage/api'
import MarkedContent from './marked-content.vue'

defineOptions({ name: 'AdminModuleCard' })

const props = defineProps({
  item: { type: Object, required: true },
  highlightTerm: { type: String, default: undefined },
  highlighted: { type: Boolean, default: false },
  flat: { type: Boolean, default: false },
})

const cardAction = computed(() => {
  const children = props.item?.children
  return children?.length ? children[0].action : props.item?.action
})

function recordOpen() {
  recordModuleUsageApi(props.item?.key)
}
</script>
