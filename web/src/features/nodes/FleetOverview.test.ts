import { mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import NodeProbeCard from "./NodeProbeCard.vue";
import type { NodeRecord, SubscriptionOperationRecord, TrafficReport } from "../../types";
import FleetOverview from "./FleetOverview.vue";

const report: TrafficReport = {
  range: "30d",
  from: "2026-07-26T00:00:00Z",
  to: "2026-08-25T00:00:00Z",
  upload_bytes: 40,
  download_bytes: 60,
  total_bytes: 100,
  previous_upload_bytes: 20,
  previous_download_bytes: 30,
  previous_total_bytes: 50,
  daily: [{ bucket_at: "2026-08-24T00:00:00Z", upload_bytes: 40, download_bytes: 60 }],
  previous_daily: [{ bucket_at: "2026-07-25T00:00:00Z", upload_bytes: 20, download_bytes: 30 }],
  top_users: [],
  top_nodes: [],
};

const subscription: SubscriptionOperationRecord = {
  token_id: "token-1",
  user_id: "user-1",
  username: "alice",
  display_name: "Alice",
  name: "Reality subscription",
  token_prefix: "abc123",
  allowed_formats: ["clash"],
  status: "active",
  token_expires_at: "2026-09-25T00:00:00Z",
  user_expires_at: null,
  last_used_at: null,
  last_traffic_at: null,
  revoked_at: null,
  traffic_limit_bytes: 1000,
  traffic_upload_bytes: 100,
  traffic_download_bytes: 200,
  traffic_used_bytes: 300,
  assignment_count: 2,
  online_nodes: 1,
  created_at: "2026-08-01T00:00:00Z",
  updated_at: "2026-08-01T00:00:00Z",
};

describe("FleetOverview", () => {
  afterEach(() => { vi.unstubAllGlobals(); });
  it("preserves filtered-out slots when reordering and drops stale selections", async () => {
    vi.stubGlobal("localStorage", { getItem: () => null, setItem: vi.fn() });
    const nodes = ["West A", "East", "West B"].map((name, i) => ({
      name, id: `probe-${i}`, provider: "Example", region: "Test", status: "online",
      public_host: "node.example", adapter_type: "native_hysteria2", cpu_percent: 12,
      network_rx_bps: 0, network_tx_bps: 0, traffic_used_bytes: 0, traffic_limit_bytes: 0,
      online_connections: 0, online_users: 0,
    } as NodeRecord));
    const wrapper = mount(FleetOverview, {
      props: { nodes, assets: {}, loading: false, error: "", trends: {}, alerts: [], trafficReport: null, subscriptions: [] },
    });
    await wrapper.get('input[aria-label="搜索节点"]').setValue("West");
    const cards = wrapper.findAllComponents(NodeProbeCard);
    expect(cards).toHaveLength(2);
    cards[1].vm.$emit("move", -1);
    await wrapper.get('input[aria-label="搜索节点"]').setValue("");
    expect(wrapper.findAll("h3").map((h) => h.text())).toEqual(["West B", "East", "West A"]);
    wrapper.getComponent(NodeProbeCard).vm.$emit("check", true);
    await wrapper.vm.$nextTick();
    expect(wrapper.text()).toContain("批量操作 (1)");
    expect(wrapper.emitted("select")).toBeUndefined();
    await wrapper.setProps({ nodes: nodes.slice(0, 2) });
    expect(wrapper.text()).not.toContain("批量操作");
    wrapper.unmount();
  });

  it("renders the report comparison and subscription health row", async () => {
    const wrapper = mount(FleetOverview, {
      props: {
        nodes: [{
          id: "node-1", name: "dmit2-reality", status: "online", adapter_type: "sing_box_vless_reality",
          provider: "DMIT", region: "Los Angeles", public_host: "dmit2.lyyes.cn", public_port: 18443,
          cpu_percent: 5.9, memory_used_bytes: 384 * 1024 ** 2, memory_total_bytes: 1.9 * 1024 ** 3,
          disk_used_bytes: 4.8 * 1024 ** 3, disk_total_bytes: 19.6 * 1024 ** 3,
          network_rx_bps: 5400, network_tx_bps: 5700, traffic_used_bytes: 560 * 1024 ** 2,
          traffic_limit_bytes: 1024 ** 4, online_connections: 0, online_users: 0,
          core_name: "sing-box", core_version: "1.13.18",
        } as never],
        alerts: [], loading: false, error: "",
        trends: {}, assets: {}, trafficReport: report, subscriptions: [subscription],
      },
    });

    expect(wrapper.text()).toContain("30 日双向流量趋势");
    expect(wrapper.text()).toContain("对比上月 +100.0%");
    expect(wrapper.text()).toContain("Reality subscription");
    expect(wrapper.text()).toContain("1 / 2");
    expect(wrapper.text()).toContain("节点机柜");
    expect(wrapper.text()).toContain("dmit2-reality");
    expect(wrapper.find(".probe-card").exists()).toBe(true);
    expect(wrapper.find(".rack-node__metrics").exists()).toBe(false);
    expect(wrapper.findAll("polyline")).toHaveLength(4);

    await wrapper.find(".subscription-health__row").trigger("click");
    expect(wrapper.emitted("subscriptions")).toHaveLength(1);
  });
});
