import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import MobileNavigation from "./MobileNavigation.vue";

describe("MobileNavigation", () => {
  it("keeps the parent tab selected in node details and routes the main tabs", async () => {
    const wrapper = mount(MobileNavigation, { props: { activeView: "node-detail", expanded: false } });
    expect(wrapper.get('[aria-current="page"]').text()).toBe("节点");
    for (const tab of wrapper.findAll("button").slice(0, 4)) await tab.trigger("click");
    expect(wrapper.emitted("navigate")).toEqual([["overview"], ["nodes"], ["users"], ["reports"]]);
  });

  it("marks a page in the drawer without treating the drawer button as a route", async () => {
    const wrapper = mount(MobileNavigation, { props: { activeView: "assets", expanded: false } });
    const more = wrapper.get('[aria-label="更多页面"]');
    expect(more.attributes("aria-current")).toBe("true");
    await more.trigger("click");
    expect(wrapper.emitted("more")).toHaveLength(1);
    expect(wrapper.emitted("navigate")).toBeUndefined();
    await wrapper.setProps({ expanded: true });
    expect(more.attributes("aria-expanded")).toBe("true");
  });
});
