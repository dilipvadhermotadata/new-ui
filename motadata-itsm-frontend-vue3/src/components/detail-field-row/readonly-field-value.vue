<template>
  <div class="rfv text-sm text-regular">
    <!-- The relative time reads as part of the value, so it stays on the same
         line at the same size and colour rather than as a smaller second row. -->
    {{ subText ? `${text} (${subText})` : text }}
  </div>
</template>

<script setup>
defineOptions({
  name: 'ReadonlyFieldValue',
})

defineProps({
  text: { type: String, required: true },
  // Appended in parens after the main value — the relative time ("2 hours
  // ago") that pairs with an absolute datetime, e.g. Last Updated Date.
  subText: { type: String, default: undefined },
})
</script>
