<script setup lang="ts">
import { ChartNoAxesColumn, Ellipsis, LayoutGrid, Server, UsersRound } from "@lucide/vue";
import { computed } from "vue";
import type { DashboardView, PageView } from "../lib/navigation";

const props = defineProps<{ activeView: DashboardView; expanded: boolean }>();
const emit = defineEmits<{ navigate: [view: PageView]; more: [] }>();
const tabs = [
  { key: "overview", label: "总览", icon: LayoutGrid },
  { key: "nodes", label: "节点", icon: Server },
  { key: "users", label: "用户", icon: UsersRound },
  { key: "reports", label: "报表", icon: ChartNoAxesColumn },
] as const;
const current = computed(() => props.activeView === "node-detail" ? "nodes" : props.activeView);
const inMore = computed(() => tabs.every((item) => item.key !== current.value));
</script>

<template>
  <nav class="mobile-tabs" aria-label="常用页面">
    <button
      v-for="item in tabs"
      :key="item.key"
      type="button"
      :aria-current="current === item.key ? 'page' : undefined"
      @click="emit('navigate', item.key)"
    >
      <component :is="item.icon" :size="21" :stroke-width="current === item.key ? 2.3 : 1.8" aria-hidden="true" />
      {{ item.label }}
    </button>
    <button
      type="button"
      aria-label="更多页面"
      aria-haspopup="dialog"
      :aria-expanded="expanded"
      :aria-current="inMore ? 'true' : undefined"
      @click="emit('more')"
    >
      <ellipsis :size="22" aria-hidden="true" />
      更多
    </button>
  </nav>
</template>

<style scoped>
.mobile-tabs { display: none; }
@media (max-width: 900px) {
  .mobile-tabs {
    position: absolute;
    z-index: 5;
    bottom: max(8px, env(safe-area-inset-bottom));
    inset-inline: max(12px, env(safe-area-inset-left)) max(12px, env(safe-area-inset-right));
    display: grid;
    grid-template-columns: repeat(5, minmax(0, 1fr));
    max-width: 30rem;
    margin-inline: auto;
    padding: 5px;
    border: 1px solid color-mix(in srgb, var(--hf-surface) 65%, var(--hf-line-strong));
    border-radius: 2rem;
    background: var(--pf-toolbar);
    box-shadow: 0 2px 8px rgb(0 0 0 / 6%), 0 8px 28px rgb(0 0 0 / 12%);
    backdrop-filter: var(--pf-blur);
  }
  button {
    display: grid;
    place-items: center;
    align-content: center;
    gap: 2px;
    min-height: 3.25rem;
    padding: 4px 0;
    border: none;
    border-radius: 2rem;
    background: transparent;
    color: var(--hf-muted);
    font-size: .75rem;
    font-weight: 550;
    line-height: 1.2;
    cursor: pointer;
  }
  button[aria-current] {
    color: var(--hf-accent);
    background: var(--hf-accent-soft);
    font-weight: 650;
  }
}
</style>
