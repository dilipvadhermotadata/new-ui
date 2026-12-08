<template>
  <div class="background" />
</template>

<script setup>
defineOptions({
  name: 'Background',
})
</script>

<style lang="less" scoped>
.background {
  position: fixed;
  top: 0;
  right: 0;
  bottom: 0;
  left: 0;
  // display: flex;
  background:
    url('/public/login-background-new.public.svg'), url('/public/login-bubble-1.public.svg'),
    url('/public/login-bubble-2.public.svg');
  background-color: var(--common-main-bg);
  background-repeat: repeat, no-repeat, no-repeat;
  background-position:
    center,
    left top 15px,
    right bottom;
  // background-size: cover;
}
</style>
