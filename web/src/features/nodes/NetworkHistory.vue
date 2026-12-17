<script setup lang="ts">
import { computed, useId } from "vue";
import { formatRate } from "../../lib/format";
import type { NodeMetricSeries } from "../../types";

const props = defineProps<{ series?: NodeMetricSeries }>();
const id = useId();
const lines = [
  { key: "network_rx_bps", name: "下行", color: "var(--hf-chart-primary)" },
  { key: "network_tx_bps", name: "上行", color: "var(--hf-chart-secondary)" },
] as const;

const chart = computed(() => {
  const samples = (props.series?.samples ?? []).filter((sample) =>
    Number.isFinite(sample.network_rx_bps) && Number.isFinite(sample.network_tx_bps),
  );
  if (samples.length < 2) return null;
  const times = samples.map((sample) => Date.parse(sample.bucket_at));
  const span = times[times.length - 1] - times[0];
  if (span <= 0 || !times.every(Number.isFinite)) return null;
  const gap = (props.series?.step_seconds ?? 0) * 1500;
  const peaks = lines.map(({ key }) => Math.max(...samples.map((sample) => sample[key])));
  const scale = Math.max(1, ...peaks);
  // Both directions use the same scale. Keep gaps in collection visible.
  const paths = lines.map(({ key, name, color }, index) => {
    let stroke = "";
    let area = "";
    let start = 0;
    let last = 0;
    for (const [i, sample] of samples.entries()) {
      const x = Math.round(3000 * (times[i] - times[0]) / span) / 10;
      const y = Math.round(10 * (56 - 53 * sample[key] / scale)) / 10;
      const move = i === 0 || (gap > 0 && times[i] - times[i - 1] > gap);
      if (move) {
        if (i > 0) area += `L${last} 56H${start}Z`;
        start = x;
      }
      const point = `${move ? "M" : "L"}${x} ${y}`;
      stroke += point;
      area += point;
      last = x;
    }
    return { name, color, stroke, area: area + `L${last} 56H${start}Z`, peak: peaks[index] };
  });
  const time = (ms: number) => new Date(ms).toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit", hour12: false });
  const label = `${time(times[0])} – ${time(times[times.length - 1])}，` +
    paths.map((line) => `${line.name}峰值 ${formatRate(line.peak)}`).join("，");
  return { paths, label };
});
</script>

<template>
  <svg v-if="chart" class="history" role="img" :aria-label="chart.label" viewBox="0 0 300 60" preserveAspectRatio="none">
    <title>{{ chart.label }}</title>
    <defs>
      <linearGradient v-for="(line, index) in chart.paths" :id="`${id}-fill-${index}`" :key="line.name" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" :stop-color="line.color" stop-opacity=".22" />
        <stop offset="1" :stop-color="line.color" stop-opacity=".015" />
      </linearGradient>
    </defs>
    <path d="M0 3H300 M0 29.5H300 M0 56H300" stroke="var(--hf-line)" stroke-dasharray="3 4" />
    <g v-for="(line, index) in chart.paths" :key="line.name">
      <path :d="line.area" :fill="`url(#${id}-fill-${index})`" />
      <path :d="line.stroke" fill="none" :stroke="line.color" :stroke-dasharray="index ? '4 2' : undefined"
        vector-effect="non-scaling-stroke" stroke-linejoin="round" stroke-linecap="round" stroke-width="1.7" />
    </g>
  </svg>
  <span v-else class="history history--empty">暂无趋势数据</span>
</template>

<style scoped>
.history { display: block; width: 100%; height: 3.5rem; }
.history--empty { display: grid; place-items: center; font-size: var(--fs-xs); color: var(--hf-muted); }
</style>
