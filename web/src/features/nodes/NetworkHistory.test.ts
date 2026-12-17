import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import type { NodeMetricSample, NodeMetricSeries } from "../../types";
import NetworkHistory from "./NetworkHistory.vue";

function series(minutes: number[]): NodeMetricSeries {
  return {
    range: "6h", step_seconds: 60,
    samples: minutes.map((minute) => ({
      bucket_at: new Date(minute * 60_000).toISOString(),
      network_rx_bps: 2_000_000, network_tx_bps: 1_000_000,
    } as NodeMetricSample)),
  };
}

describe("NetworkHistory", () => {
  it("does not invent a line for a missing or single sample", async () => {
    const wrapper = mount(NetworkHistory);
    expect(wrapper.find("svg").exists()).toBe(false);
    await wrapper.setProps({ series: series([1]) });
    expect(wrapper.text()).toContain("暂无趋势数据");
  });

  it("uses one scale for both directions and breaks the lines at missing buckets", () => {
    const wrapper = mount(NetworkHistory, { props: { series: series([0, 1, 4, 5]) } });
    const label = wrapper.get('[role="img"]').attributes("aria-label");
    expect(label).toContain("下行峰值 2.0 Mbps");
    expect(label).toContain("上行峰值 1.0 Mbps");
    const lines = wrapper.findAll('g path[fill="none"]');
    expect(lines).toHaveLength(2);
    for (const line of lines) expect(line.attributes("d")?.match(/M/g)).toHaveLength(2);
    expect(lines[0].attributes("d")).not.toEqual(lines[1].attributes("d"));
    expect(lines[1].attributes("stroke-dasharray")).toBeTruthy();
  });
});
