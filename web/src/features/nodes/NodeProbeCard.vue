<script setup lang="ts">
import { ArrowDown, ArrowUp, CalendarDays, GripVertical, Pencil } from "@lucide/vue";
import { NCheckbox, NDropdown } from "naive-ui";
import MetricBar from "../../components/MetricBar.vue";
import { formatBytes, formatPercent, formatRate, percent, relativeTime, severity, statusLabels } from "../../lib/format";
import type { NodeAssetRecord, NodeMetricSeries, NodeRecord } from "../../types";
import NetworkHistory from "./NetworkHistory.vue";

defineProps<{
  node: NodeRecord;
  asset?: NodeAssetRecord;
  series?: NodeMetricSeries;
  checked: boolean;
  reorderable: boolean;
  index: number;
  count: number;
}>();
const emit = defineEmits<{
  select: [];
  "edit-asset": [];
  check: [checked: boolean];
  move: [offset: number];
}>();

function openCard(event: MouseEvent) {
  if ((event.target as Element).closest("input, button, a, .n-checkbox")) return;
  emit("select");
}

function endpointLabel(node: NodeRecord) {
  if (!node.public_host) return "未设置公网地址";
  const host = node.public_host.includes(":") && !node.public_host.startsWith("[") ? `[${node.public_host}]` : node.public_host;
  return `${host}:${node.public_port}`;
}
function memoryPercent(node: NodeRecord) { return percent(node.memory_used_bytes, node.memory_total_bytes); }
function diskPercent(node: NodeRecord) { return percent(node.disk_used_bytes, node.disk_total_bytes); }

function statusText(node: NodeRecord) {
  return statusLabels[node.status] ?? node.status;
}
function protocolShort(node: NodeRecord) {
  if (node.adapter_type === "native_hysteria2") return "HY2";
  if (node.adapter_type === "sing_box_vless_reality") return "Reality";
  if (node.adapter_type === "s_ui") return "S-UI";
  return "sing-box";
}
function assetDays(asset?: NodeAssetRecord) {
  if (!asset?.expires_at) return null;
  return Math.ceil((new Date(asset.expires_at).getTime() - Date.now()) / 86_400_000);
}
function assetExpiryLabel(asset?: NodeAssetRecord) {
  const days = assetDays(asset);
  if (days === null) return "未登记";
  if (days < 0) return `已到期 ${Math.abs(days)} 天`;
  if (days === 0) return "今天到期";
  return `剩余 ${days} 天`;
}
function assetExpiryClass(asset?: NodeAssetRecord) {
  const days = assetDays(asset);
  if (days === null) return "is-unset";
  if (days <= 7) return "is-critical";
  if (days <= 30) return "is-warning";
  return "is-neutral";
}
</script>

<template>
  <article
    class="probe-card"
    :class="[`is-${node.status}`, { 'is-selected': checked }]"
    :draggable="reorderable"
    @click="openCard"
  >
    <header class="probe-head">
      <div class="probe-name">
        <h3>
          <button type="button" :aria-label="`查看 ${node.name}`" @click="emit('select')">{{ node.name }}</button>
        </h3>
        <span class="probe-status">{{ statusText(node) }}</span>
      </div>
      <div class="probe-actions">
        <n-checkbox :checked="checked" :aria-label="`选择 ${node.name}`" @update:checked="emit('check', $event)" />
        <n-dropdown
          v-if="reorderable"
          trigger="click"
          :options="[
            { label: '上移', key: -1, disabled: index === 0 },
            { label: '下移', key: 1, disabled: index === count - 1 },
          ]"
          @select="emit('move', $event)"
        >
          <button class="probe-grip" type="button" :aria-label="`调整 ${node.name} 的顺序`" title="拖动或点击调整顺序">
            <grip-vertical :size="17" />
          </button>
        </n-dropdown>
      </div>
      <div class="probe-info">
        <span>{{ [node.provider, node.region].filter(Boolean).join(" · ") || "未登记地区" }}</span>
        <span>{{ protocolShort(node) }} {{ node.core_version || node.core_name || "未上报" }}</span>
      </div>
    </header>

    <div class="probe-network">
      <div class="probe-rates">
        <span>实时速率</span>
        <strong><arrow-down :size="16" /><span class="sr-only">下行</span>{{ formatRate(node.network_rx_bps) }}</strong>
        <strong><arrow-up :size="16" /><span class="sr-only">上行</span>{{ formatRate(node.network_tx_bps) }}</strong>
      </div>
      <div class="probe-history">
        <span>近 6 小时</span>
        <network-history :series="series" />
      </div>
    </div>

    <div class="probe-meters">
      <metric-bar label="CPU" :value="node.cpu_percent" :display="formatPercent(node.cpu_percent)"
        :detail="node.cpu_cores ? `${node.cpu_cores} 核` : undefined" />
      <metric-bar label="内存" :value="memoryPercent(node)" :display="formatPercent(memoryPercent(node))"
        :detail="`${formatBytes(node.memory_used_bytes)} / ${formatBytes(node.memory_total_bytes)}`" />
      <metric-bar label="磁盘" :value="diskPercent(node)" :display="formatPercent(diskPercent(node))"
        :detail="`${formatBytes(node.disk_used_bytes)} / ${formatBytes(node.disk_total_bytes)}`" />
    </div>

    <div class="probe-usage">
      <div>
        <span>本月流量</span>
        <b>{{ formatBytes(node.traffic_used_bytes) }} <small>/ {{ node.traffic_limit_bytes ? formatBytes(node.traffic_limit_bytes) : '不限额' }}</small></b>
        <i v-if="node.traffic_limit_bytes" class="rack-node__quota-bar" :class="`is-${severity(percent(node.traffic_used_bytes, node.traffic_limit_bytes))}`">
          <b :style="{ width: percent(node.traffic_used_bytes, node.traffic_limit_bytes) + '%' }" />
        </i>
      </div>
      <div>
        <span>活跃会话</span>
        <b>{{ node.online_connections }} <small>· {{ node.online_users }} 用户</small></b>
      </div>
      <button type="button" :aria-label="`编辑 ${node.name} 的资产，${assetExpiryLabel(asset)}`" @click="emit('edit-asset')">
        <span><calendar-days :size="13" /> 资产 <pencil :size="11" /></span>
        <b :class="assetExpiryClass(asset)">{{ assetExpiryLabel(asset) }}</b>
      </button>
    </div>

    <footer>
      <span class="mono" :title="endpointLabel(node)">{{ endpointLabel(node) }}</span>
      <span>心跳 · {{ relativeTime(node.last_seen_at) }}</span>
    </footer>
  </article>
</template>

<style scoped>
.probe-card {
  --state: var(--hf-signal-deep);
  --state-bg: var(--hf-signal-soft);
  --inset: 22px;
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 18px;
  container-type: inline-size;
  padding: 20px var(--inset) 0;
  border-radius: var(--hf-radius-lg);
  background: var(--hf-surface);
  color: var(--hf-muted);
  font-size: var(--fs-sm);
  box-shadow: var(--hf-shadow-1);
  cursor: pointer;
  transition: box-shadow 160ms var(--hf-ease);
}
.probe-card:hover { box-shadow: var(--hf-shadow-2); }
.probe-card.is-selected, .probe-card.is-drop-target { outline: 2px solid var(--hf-accent); }
.probe-card.is-dragging { opacity: .6; }
.is-offline, .is-degraded { --state: var(--hf-critical-deep); --state-bg: var(--hf-critical-soft); }
.is-stale, .is-pending { --state: var(--hf-pressure-deep); --state-bg: var(--hf-pressure-soft); }
.is-disabled { --state: var(--hf-muted); --state-bg: var(--hf-hover); }
.probe-head {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: center;
  gap: 4px 8px;
}
.probe-name, .probe-info, .probe-actions { display: flex; align-items: center; gap: 10px; }
.probe-name { flex-wrap: wrap; gap: 6px 10px; }
h3 { min-width: 0; margin: 0; }
button { padding: 0; border: 0; background: transparent; color: inherit; cursor: pointer; }
h3 button {
  display: block;
  min-height: 28px;
  font: 650 1.125rem/1.3 var(--hf-display);
  color: var(--hf-ink);
  letter-spacing: -.02em;
  overflow-wrap: anywhere;
  text-align: start;
}
h3 button:hover { color: var(--hf-accent); }
.probe-status {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 3px 8px;
  border-radius: 16px;
  background: var(--state-bg);
  color: var(--state);
  font: 550 var(--fs-xs)/1.35 var(--hf-body);
}
.probe-status::before { content: ""; width: 6px; height: 6px; border-radius: 50%; background: currentColor; }
.probe-info { flex-wrap: wrap; gap: 4px 10px; grid-column: 1 / -1; font-size: var(--fs-xs); overflow-wrap: anywhere; }
.probe-info span + span { padding-left: 10px; border-left: 1px solid var(--hf-line-strong); }
.probe-actions { gap: 0; margin-right: -8px; }
.probe-actions :is(.n-checkbox, .probe-grip) { display: grid; width: 32px; height: 32px; place-content: center; }
.probe-grip { cursor: grab; border-radius: 8px; }
.probe-grip:hover { background: var(--hf-hover); }
.probe-grip:active { cursor: grabbing; }
.probe-network { display: grid; grid-template-columns: minmax(7.5rem, auto) minmax(0, 1fr); gap: 20px; }
.probe-rates, .probe-history { display: grid; gap: 6px; align-content: space-between; font-size: var(--fs-xs); }
.probe-rates strong {
  display: flex;
  align-items: center;
  gap: 4px;
  color: var(--hf-chart-primary);
  font-size: 1rem;
  line-height: 1.4;
  font-weight: 610;
}
.probe-rates strong:last-child { color: var(--hf-upload-ink); }
.probe-history { text-align: end; }
.probe-meters { display: grid; grid-template-columns: .8fr 1fr 1fr; gap: 20px; }
.probe-meters :deep(.metric-bar) {
  display: grid;
  grid-template-columns: 1fr auto;
  grid-template-rows: auto 5px 1fr;
  align-items: baseline;
  gap: 7px;
  min-width: 0;
  margin: 0;
}
.probe-meters :deep(.metric-bar__label) { display: contents; }
.probe-meters :deep(.metric-bar__name) { font-size: var(--fs-sm); }
.probe-meters :deep(.metric-bar__value) { grid-column: 2; font-size: var(--fs-md); }
.probe-meters :deep(.metric-bar__track) { order: 1; height: 5px; }
.probe-meters :deep(.metric-bar__detail) { order: 2; font-size: var(--fs-xs); text-align: start; white-space: normal; overflow-wrap: anywhere; }
.probe-meters :deep(.metric-bar__track), .probe-meters :deep(.metric-bar__detail) { grid-column: 1 / -1; }
.probe-usage { display: flex; justify-content: space-between; gap: 12px; flex-wrap: wrap; margin-top: auto; }
.probe-usage > * { display: grid; align-content: start; gap: 4px; }
.probe-usage span { display: flex; align-items: center; gap: 5px; font-size: var(--fs-xs); }
.probe-usage b { color: var(--hf-ink); font-weight: 580; }
.probe-usage small { font: inherit; font-weight: 450; color: var(--hf-muted); }
.probe-usage .rack-node__quota-bar { height: 4px; margin-top: 2px; }
.probe-usage button { min-height: 44px; justify-items: end; }
.probe-usage button:hover span { text-decoration: underline; }
.probe-usage button span { color: var(--hf-accent); }
.probe-usage .is-warning { color: var(--hf-pressure-deep); }
.probe-usage .is-critical { color: var(--hf-critical-deep); }
footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  min-height: 42px;
  border-top: 1px solid var(--hf-line);
  font-size: var(--fs-xs);
}
footer .mono { min-width: 0; overflow-wrap: anywhere; }
footer span:last-child { flex: none; }
@container (max-width: 24rem) {
  .probe-network { gap: 8px; }
  .probe-meters { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; }
  .probe-meters :deep(.metric-bar) { gap: 4px; }
  .probe-meters :deep(.metric-bar__detail) { text-wrap: balance; }
  .probe-usage { gap: 10px; }
  .probe-usage > div:first-child { width: 100%; grid-template-columns: 1fr auto; align-items: center; }
  .probe-usage .rack-node__quota-bar { grid-column: 1 / -1; }
}
@container (max-width: 19rem) {
  .probe-meters :deep(.metric-bar) { grid-template-columns: 1fr; grid-template-rows: auto auto 5px 1fr; }
  .probe-meters :deep(.metric-bar__value) { grid-column: 1; text-align: left; }
}
@container (max-width: 15rem) {
  .probe-network, .probe-meters { grid-template-columns: minmax(0, 1fr); }
  .probe-meters :deep(.metric-bar) { grid-template-columns: 1fr auto; grid-template-rows: auto 5px 1fr; }
  .probe-meters :deep(.metric-bar__value) { grid-column: 2; }
  .probe-usage > div:first-child { grid-template-columns: 1fr; }
  footer { align-items: start; flex-direction: column; padding-block: 10px; }
}
@media (max-width: 900px), (pointer: coarse) {
  .probe-card { --inset: 16px; padding-top: 12px; gap: 16px; }
  .probe-actions :is(.n-checkbox, .probe-grip), h3 button { min-width: 44px; min-height: 44px; }
  .probe-actions { align-self: start; }
  .probe-name { row-gap: 2px; }
  .probe-head { row-gap: 6px; }
}
</style>
