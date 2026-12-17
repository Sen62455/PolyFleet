<script setup lang="ts">
import SurfaceState from "../../components/SurfaceState.vue";
import { computed, ref, watch } from "vue";
import {
  AlertTriangle,
  UsersRound,
  Activity,
  Gauge,
  Plus,
  ArrowDown,
  ArrowUp,
  ChevronRight,
  Search,
  Server,
} from "@lucide/vue";
import { NButton, NIcon, NInput, NSelect } from "naive-ui";
import NodeProbeCard from "./NodeProbeCard.vue";
import TrafficTrendChart from "../../components/TrafficTrendChart.vue";
import { adapterLabels, formatBytes, formatPercent, formatRate, percent, severity } from "../../lib/format";
import type {
  AlertRecord,
  NodeAssetRecord,
  NodeMetricSeries,
  NodeRecord,
  SubscriptionOperationRecord,
  SubscriptionOperationStatus,
  TrafficReport,
} from "../../types";

const props = defineProps<{
  nodes: NodeRecord[];
  alerts: AlertRecord[];
  loading: boolean;
  error: string;
  trends: Record<string, NodeMetricSeries>;
  assets: Record<string, NodeAssetRecord>;
  trafficReport: TrafficReport | null;
  subscriptions: SubscriptionOperationRecord[];
}>();
const emit = defineEmits<{
  select: [node: NodeRecord];
  refresh: [];
  create: [];
  alerts: [];
  subscriptions: [];
  nodes: [nodeIDs: string[]];
  "edit-asset": [node: NodeRecord];
}>();

const CABINET_ORDER_KEY = "hyfleet:node-cabinet-order";
const CABINET_SORT_KEY = "hyfleet:node-cabinet-sort";
const nodeSearch = ref("");
const nodeStatus = ref("all");
const nodeSort = ref("custom");
const selectedNodeIDs = ref<string[]>([]);
const cabinetOrder = ref<string[]>([]);
const draggingID = ref("");
const dropTargetID = ref("");
const statusOptions = [
  { label: "全部状态", value: "all" },
  { label: "在线", value: "online" },
  { label: "需关注", value: "attention" },
];
const sortOptions = [
  { label: "自定义顺序", value: "custom" },
  { label: "最后心跳", value: "heartbeat" },
  { label: "节点名称", value: "name" },
  { label: "CPU 使用率", value: "cpu" },
  { label: "流量使用率", value: "traffic" },
];

function readStoredList(key: string): string[] {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(key) || "[]");
    return Array.isArray(parsed) ? parsed.filter((item) => typeof item === "string") : [];
  } catch {
    return [];
  }
}

function persistCabinetOrder(ids: string[]) {
  cabinetOrder.value = ids;
  try {
    window.localStorage.setItem(CABINET_ORDER_KEY, JSON.stringify(ids));
  } catch {
    // Order still applies for this session.
  }
}

function syncCabinetOrder(ids: string[]) {
  const existing = cabinetOrder.value.filter((id) => ids.includes(id));
  const missing = ids.filter((id) => !existing.includes(id));
  const next = [...existing, ...missing];
  if (next.join("\0") !== cabinetOrder.value.join("\0")) persistCabinetOrder(next);
  return next;
}

try {
  const storedSort = window.localStorage.getItem(CABINET_SORT_KEY);
  if (sortOptions.some((item) => item.value === storedSort)) nodeSort.value = storedSort as typeof nodeSort.value;
  cabinetOrder.value = readStoredList(CABINET_ORDER_KEY);
} catch {
  nodeSort.value = "custom";
}

const online = computed(() => props.nodes.filter((node) => node.status === "online").length);
const onlinePercent = computed(() => props.nodes.length ? Math.round((online.value / props.nodes.length) * 100) : 0);
const currentRX = computed(() => props.nodes.reduce((total, node) => total + node.network_rx_bps, 0));
const currentTX = computed(() => props.nodes.reduce((total, node) => total + node.network_tx_bps, 0));
const activeConnections = computed(() => props.nodes.reduce((total, node) => total + node.online_connections, 0));
const onlineUsers = computed(() => props.nodes.reduce((total, node) => total + node.online_users, 0));
const trafficUsed = computed(() => props.nodes.reduce((total, node) => total + node.traffic_used_bytes, 0));
const trafficLimit = computed(() => props.nodes.reduce((total, node) => total + node.traffic_limit_bytes, 0));
const quotaPercent = computed(() => percent(trafficUsed.value, trafficLimit.value));
const dailyCapacityReference = computed(() => trafficLimit.value > 0 ? trafficLimit.value * 0.8 / 30 : 0);
const reportComparison = computed(() => {
  const current = props.trafficReport?.total_bytes ?? 0;
  const previous = props.trafficReport?.previous_total_bytes ?? 0;
  if (previous <= 0) return null;
  return ((current - previous) / previous) * 100;
});
const visibleSubscriptions = computed(() => props.subscriptions.slice(0, 5));
const filteredNodes = computed(() => {
  const query = nodeSearch.value.trim().toLocaleLowerCase();
  const filtered = props.nodes.filter((node) => {
    const matchesSearch = !query || [node.name, node.provider, node.region, node.public_host, adapterLabels[node.adapter_type]]
      .some((value) => value.toLocaleLowerCase().includes(query));
    const matchesStatus = nodeStatus.value === "all"
      || (nodeStatus.value === "attention" ? node.status !== "online" : node.status === nodeStatus.value);
    return matchesSearch && matchesStatus;
  });
  const rank = new Map(cabinetOrder.value.map((id, index) => [id, index]));
  return filtered.sort((left, right) => {
    if (nodeSort.value === "name") return left.name.localeCompare(right.name, "zh-CN");
    if (nodeSort.value === "cpu") return right.cpu_percent - left.cpu_percent;
    if (nodeSort.value === "traffic") return percent(right.traffic_used_bytes, right.traffic_limit_bytes) - percent(left.traffic_used_bytes, left.traffic_limit_bytes);
    if (nodeSort.value === "heartbeat") return new Date(right.last_seen_at || 0).getTime() - new Date(left.last_seen_at || 0).getTime();
    return (rank.get(left.id) ?? Number.MAX_SAFE_INTEGER) - (rank.get(right.id) ?? Number.MAX_SAFE_INTEGER);
  });
});

watch(nodeSort, (value) => {
  try {
    window.localStorage.setItem(CABINET_SORT_KEY, value);
  } catch {
    // Sort still applies for this session.
  }
});
watch(() => props.nodes.map((node) => node.id).join("\0"), (value) => {
  const ids = value.split("\0").filter(Boolean);
  if (ids.length) syncCabinetOrder(ids);
  selectedNodeIDs.value = selectedNodeIDs.value.filter((id) => ids.includes(id));
}, { immediate: true });

function shortDate(value: string | null | undefined) {
  if (!value) return "长期有效";
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return "时间未知";
  return new Intl.DateTimeFormat("zh-CN", { year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
}
function dateRange(from?: string, to?: string) { return `${shortDate(from)} - ${shortDate(to)}`; }
function subscriptionExpiry(subscription: SubscriptionOperationRecord) {
  const values = [subscription.token_expires_at, subscription.user_expires_at].filter(Boolean) as string[];
  if (!values.length) return null;
  return values.sort((left, right) => new Date(left).getTime() - new Date(right).getTime())[0];
}
const subscriptionLabels: Record<SubscriptionOperationStatus, string> = {
  active: "活跃", expiring: "临期", exhausted: "已耗尽", expired: "已过期", revoked: "已吊销", disabled: "已停用",
};
function toggleNode(nodeID: string, checked: boolean) {
  selectedNodeIDs.value = checked
    ? [...new Set([...selectedNodeIDs.value, nodeID])]
    : selectedNodeIDs.value.filter((id) => id !== nodeID);
}
function moveNode(index: number, offset: number) {
  const ordered = filteredNodes.value.map((node) => node.id);
  const target = index + offset;
  if (!ordered[index] || !ordered[target] || nodeSort.value !== "custom") return;
  ordered.splice(target, 0, ...ordered.splice(index, 1));
  // Hidden nodes keep their slots when moving within a filtered view.
  const visible = new Set(ordered);
  let cursor = 0;
  persistCabinetOrder(cabinetOrder.value.map((id) => visible.has(id) ? ordered[cursor++] : id));
}

function onCardDragStart(node: NodeRecord, event: DragEvent) {
  if (nodeSort.value !== "custom") {
    event.preventDefault();
    return;
  }
  draggingID.value = node.id;
  event.dataTransfer?.setData("text/plain", node.id);
  if (event.dataTransfer) event.dataTransfer.effectAllowed = "move";
}

function onCardDragOver(node: NodeRecord, event: DragEvent) {
  if (nodeSort.value !== "custom" || !draggingID.value || draggingID.value === node.id) return;
  event.preventDefault();
  dropTargetID.value = node.id;
  if (event.dataTransfer) event.dataTransfer.dropEffect = "move";
}

function onCardDrop(node: NodeRecord, event: DragEvent) {
  event.preventDefault();
  const sourceID = draggingID.value || event.dataTransfer?.getData("text/plain") || "";
  dropTargetID.value = "";
  draggingID.value = "";
  if (!sourceID || sourceID === node.id) return;
  const from = filteredNodes.value.findIndex((entry) => entry.id === sourceID);
  const to = filteredNodes.value.findIndex((entry) => entry.id === node.id);
  if (from >= 0 && to >= 0) moveNode(from, to - from);
}

function onCardDragEnd() {
  draggingID.value = "";
  dropTargetID.value = "";
}
</script>

<template>
  <main class="workspace overview-workspace fleet-overview">
    <section v-if="!loading" class="fleet-vitals" aria-label="运行概况">
      <div class="vital vital--nodes">
        <div class="availability" aria-hidden="true">
          <svg viewBox="0 0 48 48">
            <circle cx="24" cy="24" r="21" stroke="var(--hf-line)" />
            <circle v-if="online" cx="24" cy="24" r="21" stroke="var(--hf-signal)"
              pathLength="100" :stroke-dasharray="`${onlinePercent} 100`" stroke-linecap="round" />
          </svg>
          <server :size="21" />
        </div>
        <div>
          <span>在线节点</span>
          <strong>{{ online }} <small>/ {{ nodes.length }}</small></strong>
          <span class="sr-only">{{ nodes.length ? onlinePercent + '% 在线' : '等待首台节点接入' }}</span>
        </div>
      </div>
      <div class="vital">
        <span><users-round :size="16" /> 活跃会话</span>
        <strong>{{ activeConnections }} <small>{{ onlineUsers }} 用户</small></strong>
      </div>
      <div class="vital vital--rates">
        <span><activity :size="16" /> 实时吞吐</span>
        <div>
          <b class="rx"><arrow-down :size="16" /><span class="sr-only">下行</span>{{ formatRate(currentRX) }}</b>
          <b class="tx"><arrow-up :size="16" /><span class="sr-only">上行</span>{{ formatRate(currentTX) }}</b>
        </div>
      </div>
      <div class="vital vital--traffic">
        <span><gauge :size="16" /> 本月双向流量 <small v-if="trafficLimit">{{ formatPercent(quotaPercent) }}</small></span>
        <strong>{{ formatBytes(trafficUsed) }} <small>/ {{ trafficLimit ? formatBytes(trafficLimit) : '不限额' }}</small></strong>
        <div v-if="trafficLimit" class="rack-node__quota-bar" :class="`is-${severity(quotaPercent)}`">
          <b :style="{ width: quotaPercent + '%' }" />
        </div>
      </div>
    </section>

    <surface-state v-if="error" kind="error" :hint="error" :busy="loading" @action="emit('refresh')" />
    <surface-state v-if="loading" kind="loading" stats />

    <template v-else>
      <section class="probe-rack" aria-label="节点机柜">
        <header class="probe-rack__toolbar">
          <div class="probe-rack__title">
            <h2>节点机柜</h2>
            <span>{{ filteredNodes.length }} 台</span>
            <button v-if="online < nodes.length" type="button" class="attention-link" :aria-pressed="nodeStatus === 'attention'"
              @click="nodeStatus = nodeStatus === 'attention' ? 'all' : 'attention'">{{ nodes.length - online }} 台需关注</button>
            <button v-if="alerts.length" type="button" class="alert-link" @click="emit('alerts')">
              <alert-triangle :size="15" />{{ alerts.length }} 项告警
            </button>
          </div>
          <div class="probe-rack__controls">
            <n-input v-model:value="nodeSearch" :input-props="{ 'aria-label': '搜索节点' }" clearable placeholder="搜索节点">
              <template #prefix><n-icon><search /></n-icon></template>
            </n-input>
            <n-select v-model:value="nodeStatus" aria-label="节点状态" :options="statusOptions" />
            <n-select v-model:value="nodeSort" aria-label="节点排序" :options="sortOptions" />
            <n-button v-if="selectedNodeIDs.length" secondary @click="emit('nodes', selectedNodeIDs)">
              批量操作 ({{ selectedNodeIDs.length }})
            </n-button>
            <n-button class="probe-rack__add" type="primary" @click="emit('create')"><template #icon><n-icon><plus /></n-icon></template>添加节点</n-button>
          </div>
        </header>

        <div v-if="filteredNodes.length" class="probe-grid">
          <node-probe-card
            v-for="(node, index) in filteredNodes"
            :key="node.id"
            :node="node"
            :asset="assets[node.id]"
            :series="trends[node.id]"
            :checked="selectedNodeIDs.includes(node.id)"
            :reorderable="nodeSort === 'custom' && filteredNodes.length > 1"
            :index="index"
            :count="filteredNodes.length"
            :class="{ 'is-dragging': draggingID === node.id, 'is-drop-target': dropTargetID === node.id }"
            @select="!draggingID && emit('select', node)"
            @edit-asset="emit('edit-asset', node)"
            @check="toggleNode(node.id, $event)"
            @move="moveNode(index, $event)"
            @dragstart="onCardDragStart(node, $event)"
            @dragover="onCardDragOver(node, $event)"
            @drop="onCardDrop(node, $event)"
            @dragend="onCardDragEnd"
          />
        </div>
        <div v-else-if="!error" class="overview-empty">
          <server :size="28" />
          <strong>{{ nodes.length ? "没有匹配的节点" : "尚未添加节点" }}</strong><small>{{ nodes.length ? '调整筛选查看其他节点' : '接入首台 VPS 后即可查看运行状况' }}</small><n-button v-if="nodes.length" secondary @click="nodeSearch = ''; nodeStatus = 'all'">清除筛选</n-button>
          <n-button v-if="!nodes.length" type="primary" size="small" @click="emit('create')">添加节点</n-button>
        </div>
      </section>

      <div class="fleet-aux">
        <section class="overview-traffic-panel" aria-label="30 日双向流量趋势">
          <header class="overview-panel-heading overview-traffic-panel__heading">
            <div>
              <h2>30 日双向流量趋势</h2>
              <small>{{ trafficReport ? dateRange(trafficReport.from, trafficReport.to) : "等待流量数据" }}</small>
            </div>
            <div class="traffic-summary">
              <span v-if="reportComparison !== null" :class="reportComparison <= 0 ? 'is-positive' : 'is-negative'">对比上月 {{ reportComparison > 0 ? "+" : "" }}{{ reportComparison.toFixed(1) }}%</span>
              <span>本期 <strong>{{ formatBytes(trafficReport?.total_bytes ?? 0) }}</strong></span>
            </div>
          </header>
          <div class="traffic-legend" aria-label="趋势图图例">
            <span><i class="is-download" />下行（当前）</span>
            <span><i class="is-upload" />上行（当前）</span>
            <span><i class="is-download is-previous" />下行（上周期）</span>
            <span><i class="is-upload is-previous" />上行（上周期）</span>
            <span v-if="dailyCapacityReference"><i class="is-capacity" />月度配额 80%（日均）</span>
          </div>
          <div class="overview-traffic-panel__chart">
            <traffic-trend-chart :points="trafficReport?.daily ?? []" :previous-points="trafficReport?.previous_daily ?? []" :capacity-bytes="dailyCapacityReference" />
          </div>
        </section>

        <section class="subscription-health" aria-label="订阅健康概览">
          <header class="overview-panel-heading">
            <div>
              <h2>订阅健康</h2>
              <small>{{ subscriptions.length }} 个凭据</small>
            </div>
            <n-button size="small" secondary @click="emit('subscriptions')">
              查看全部
              <template #icon><n-icon><chevron-right /></n-icon></template>
            </n-button>
          </header>
          <div class="subscription-health__scroller">
            <div class="subscription-health__table">
              <div class="subscription-health__head">
                <span>订阅 / 用户</span><span>状态</span><span>节点</span><span>到期</span><span>流量</span>
              </div>
              <button
                v-for="subscription in visibleSubscriptions"
                :key="subscription.token_id"
                class="subscription-health__row"
                type="button"
                @click="emit('subscriptions')"
              >
                <span class="subscription-health__identity">
                  <strong>{{ subscription.name || subscription.username }}</strong>
                  <small>{{ subscription.display_name || subscription.username }}</small>
                </span>
                <span><span class="pill" :class="`pill--${({ active: 'signal', expiring: 'pressure', exhausted: 'critical', expired: 'critical', revoked: 'critical', disabled: 'neutral' } as const)[subscription.status]}`">{{ subscriptionLabels[subscription.status] }}</span></span>
                <span class="subscription-health__nodes"><strong>{{ Math.min(subscription.online_nodes, subscription.assignment_count) }} / {{ subscription.assignment_count }}</strong></span>
                <span class="subscription-health__expiry" :class="{ 'is-critical': ['expired', 'expiring'].includes(subscription.status) }">
                  <strong>{{ shortDate(subscriptionExpiry(subscription)) }}</strong>
                </span>
                <span class="subscription-health__traffic">
                  <strong>{{ formatBytes(subscription.traffic_used_bytes) }} / {{ subscription.traffic_limit_bytes ? formatBytes(subscription.traffic_limit_bytes) : "不限" }}</strong>
                  <i><b :style="{ width: `${percent(subscription.traffic_used_bytes, subscription.traffic_limit_bytes)}%` }" /></i>
                </span>
              </button>
              <div v-if="!visibleSubscriptions.length" class="subscription-health__empty">尚无订阅凭据</div>
            </div>
          </div>
        </section>
      </div>
    </template>
  </main>
</template>

<style scoped>
.fleet-overview { display: grid; grid-template-columns: minmax(0, 1fr); align-content: start; gap: 26px; container-type: inline-size; }
.fleet-vitals {
  display: grid;
  grid-template-columns: 1fr 1fr 1.45fr 1.25fr;
  align-items: stretch;
  padding-block: 22px;
  border-radius: var(--hf-radius-lg);
  background: var(--hf-surface);
  box-shadow: var(--hf-shadow-1);
}
.vital { display: grid; min-width: 0; align-content: center; gap: 8px; padding-inline: clamp(18px, 2cqi, 32px); }
.vital + .vital { border-left: 1px solid var(--hf-line); }
.vital span, .vital small {
  display: flex;
  align-items: center;
  gap: 6px;
  color: var(--hf-muted);
  font-size: var(--fs-sm);
  font-weight: 500;
}
.vital strong {
  color: var(--hf-ink);
  display: flex;
  align-items: baseline;
  flex-wrap: wrap;
  column-gap: 8px;
  font: 650 1.875rem/1.1 var(--hf-display);
  letter-spacing: -.035em;
}
.vital--nodes { display: flex; gap: 16px; align-items: center; }
.vital--nodes strong { margin-top: 6px; }
.vital--nodes small { font-size: 1.125rem; }
.availability {
  display: grid;
  place-items: center;
  width: 3.5rem;
  flex: none;
  color: var(--hf-signal-deep);
}
.availability svg { grid-area: 1 / 1; }
.availability svg:first-child { width: 100%; fill: none; stroke-width: 4; transform: rotate(-90deg); }
.vital--rates > div { display: flex; flex-wrap: wrap; gap: 4px 16px; }
.vital--rates b {
  display: inline-flex;
  gap: 4px;
  align-items: center;
  font-size: clamp(1rem, 1.5cqi, 1.25rem);
  font-weight: 610;
  white-space: nowrap;
  letter-spacing: -.025em;
}
.rx { color: var(--hf-chart-primary); }
.tx { color: var(--hf-upload-ink); }
.vital--traffic { gap: 6px; }
.vital--traffic > span { flex-wrap: wrap; }
.vital--traffic > span small { margin-left: auto; }
.vital--traffic strong { font-size: 1.25rem; }
.vital--traffic .rack-node__quota-bar { margin-top: 2px; height: 5px; }
.probe-rack { min-width: 0; }
.probe-rack__toolbar, .probe-rack__title, .probe-rack__controls {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
}
.probe-rack__toolbar { justify-content: space-between; margin-bottom: 16px; }
.probe-rack__title h2 { margin: 0; font: 660 1.3125rem/1.3 var(--hf-display); }
.probe-rack__title > span { color: var(--hf-muted); font-size: var(--fs-md); }
.alert-link, .attention-link {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  min-height: 32px;
  padding: 4px 10px;
  border: 0;
  border-radius: 16px;
  background: var(--hf-critical-soft);
  color: var(--hf-critical-deep);
  font-size: var(--fs-sm);
  cursor: pointer;
}
.attention-link { background: var(--hf-pressure-soft); color: var(--hf-pressure-deep); }
.attention-link[aria-pressed="true"] { box-shadow: inset 0 0 0 1px currentColor; }
.alert-link:hover, .attention-link:hover { text-decoration: underline; }
.probe-rack__controls .n-input { width: 180px; }
.probe-rack__controls .n-select { width: 118px; }
.probe-rack__controls .n-select + .n-select { width: 144px; }
.probe-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 410px), 1fr));
  gap: 18px;
}
.probe-grid > :only-child { max-width: 760px; }
.fleet-aux { display: grid; grid-template-columns: minmax(0, 1fr); align-items: start; gap: 20px; }
.fleet-aux > section { min-width: 0; }
@container (min-width: 1220px) {
  .fleet-aux { grid-template-columns: minmax(0, 1fr) minmax(600px, 1fr); }
}
@container (max-width: 1020px) {
  .fleet-vitals { grid-template-columns: 1fr .95fr 1fr 1.15fr; }
  .vital--rates > div { flex-direction: column; }
  .vital--nodes { gap: 10px; }
  .availability { width: 2.5rem; }
  .vital { padding-inline: 16px; }
}
@container (max-width: 800px) {
  .fleet-vitals { grid-template-columns: repeat(2, minmax(0, 1fr)); padding: 18px 0; row-gap: 20px; }
  .vital { align-content: start; }
  .vital:nth-child(odd) { border-left: 0; }
  .vital--nodes { align-items: center; }
  .probe-rack__controls { width: 100%; }
  .probe-rack__controls .n-input { flex: 1; }
}
@container (max-width: 590px) {
  .fleet-overview .probe-rack__toolbar { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 12px; margin-bottom: 12px; }
  .probe-rack__title { gap: 6px; }
  .probe-rack__title h2 { font-size: 1.125rem; }
  .probe-rack__controls { display: contents; }
  .probe-rack__controls .probe-rack__add { grid-area: 1 / 2; justify-self: end; }
  .probe-rack__controls :is(.n-input, .n-select, .n-select + .n-select) { width: 100%; min-width: 0; }
  .probe-rack__controls .n-input, .probe-rack__controls .n-button:not(.probe-rack__add) { grid-column: 1 / -1; }
  .probe-rack__controls .n-select + .n-select { min-width: 136px; }
  .alert-link, .attention-link { min-height: 44px; }
  .vital { padding-inline: 14px; }
  .vital strong { font-size: 1.5rem; }
  .vital--traffic strong { font-size: 1.0625rem; gap: 4px; }
  .vital--rates b { font-size: .9375rem; }
  .vital span, .vital small { font-size: var(--fs-xs); }
  .probe-grid { gap: 14px; }
}
@container (max-width: 21.875rem) {
  .availability { display: none; }
  .vital--nodes { justify-content: start; }
  .vital { padding-inline: 10px; }
  .vital--rates b { white-space: normal; }
  .probe-rack__title > span { display: none; }
}
@container (max-width: 17rem) {
  .fleet-vitals { grid-template-columns: 1fr; gap: 16px; }
  .vital + .vital { border-left: 0; }
  .probe-rack__controls .n-select { grid-column: 1 / -1; }
  .probe-rack__title h2 { overflow-wrap: anywhere; }
}
</style>
