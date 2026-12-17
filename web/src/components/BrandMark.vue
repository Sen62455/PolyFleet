<script setup lang="ts">
defineProps<{ compact?: boolean }>();
</script>

<template>
  <div class="brand-mark" :class="{ 'brand-mark--compact': compact }" aria-label="PolyFleet">
    <img class="brand-mark__symbol" src="/favicon.svg" alt="" width="36" height="36" />
    <span class="brand-mark__name">PolyFleet</span>
  </div>
</template>
