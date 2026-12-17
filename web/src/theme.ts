import type { GlobalThemeOverrides } from "naive-ui";

const fontFamily = "-apple-system, BlinkMacSystemFont, 'Inter Variable', 'PingFang SC', 'Microsoft YaHei UI', 'Microsoft YaHei', system-ui, sans-serif";
const fontFamilyMono = "'JetBrains Mono Variable', 'Cascadia Mono', 'SF Mono', Consolas, monospace";

// 每套主题只需要填这一张表；色值与 visual-system.css 里的 --hf-* 一一对应
interface Palette {
  primary: string; primaryHover: string; primaryPressed: string;
  primaryFill: string; fillHover?: string; fillPressed?: string; onPrimary: string;
  success: string; successHover: string; warning: string; warningHover: string; error: string; errorHover: string;
  successFill: string; warningFill: string; errorFill: string; // 进度条填充用“亮一档”的状态色
  body: string; card: string; raised: string; inputBg: string; hover: string; subtle: string;
  text1: string; text2: string; text3: string; placeholder: string;
  border: string; divider: string; ring: string;
  shadow2: string; shadow3: string;
}

function build(p: Palette): GlobalThemeOverrides {
  const fillHover = p.fillHover ?? p.primaryHover;
  const fillPressed = p.fillPressed ?? p.primaryPressed;
  return {
    common: {
      primaryColor: p.primary,
      primaryColorHover: p.primaryHover,
      primaryColorPressed: p.primaryPressed,
      primaryColorSuppl: p.primary,
      infoColor: p.primary,
      infoColorHover: p.primaryHover,
      infoColorPressed: p.primaryPressed,
      infoColorSuppl: p.primary,
      successColor: p.success,
      successColorHover: p.successHover,
      successColorPressed: p.success,
      successColorSuppl: p.success,
      warningColor: p.warning,
      warningColorHover: p.warningHover,
      warningColorPressed: p.warning,
      warningColorSuppl: p.warning,
      errorColor: p.error,
      errorColorHover: p.errorHover,
      errorColorPressed: p.error,
      errorColorSuppl: p.error,
      bodyColor: p.body,
      cardColor: p.card,
      modalColor: p.raised,
      popoverColor: p.raised,
      inputColor: p.inputBg,
      actionColor: p.subtle,
      hoverColor: p.hover,
      tableHeaderColor: p.subtle,
      textColorBase: p.text1,
      textColor1: p.text1,
      textColor2: p.text2,
      textColor3: p.text3,
      placeholderColor: p.placeholder,
      borderColor: p.border,
      dividerColor: p.divider,
      borderRadius: "10px",
      borderRadiusSmall: "8px",
      boxShadow2: p.shadow2,
      boxShadow3: p.shadow3,
      fontFamily,
      fontFamilyMono,
    },
    Button: {
      borderRadiusTiny: "8px",
      borderRadiusSmall: "10px",
      borderRadiusMedium: "12px",
      borderRadiusLarge: "14px",
      heightSmall: "32px",
      heightMedium: "36px",
      fontWeight: "500",
      borderPrimary: "none",
      borderHoverPrimary: "none",
      borderFocusPrimary: "none",
      borderPressedPrimary: "none",
      colorPrimary: p.primaryFill,
      colorHoverPrimary: fillHover,
      colorFocusPrimary: fillHover,
      colorPressedPrimary: fillPressed,
      textColorPrimary: p.onPrimary,
      textColorHoverPrimary: p.onPrimary,
      textColorPressedPrimary: p.onPrimary,
      textColorFocusPrimary: p.onPrimary,
      textColorDisabledPrimary: p.onPrimary,
    },
    Input: {
      borderRadius: "10px",
      heightMedium: "36px",
      borderHover: `1px solid ${p.primary}`,
      borderFocus: `1px solid ${p.primary}`,
      boxShadowFocus: `0 0 0 3px ${p.ring}`,
    },
    InternalSelection: {
      borderRadius: "10px",
      heightMedium: "36px",
      borderHover: `1px solid ${p.primary}`,
      borderActive: `1px solid ${p.primary}`,
      borderFocus: `1px solid ${p.primary}`,
      boxShadowActive: `0 0 0 3px ${p.ring}`,
      boxShadowFocus: `0 0 0 3px ${p.ring}`,
    },
    Tag: {
      borderRadius: "999px",
    },
    Card: {
      borderRadius: "20px",
    },
    Dialog: {
      borderRadius: "20px",
    },
    Drawer: {
      borderRadius: "0px",
      titleFontSize: "16px",
      titleFontWeight: "600",
    },
    Progress: {
      railHeight: "6px",
      fillColor: p.primary,
      fillColorInfo: p.primary,
      fillColorSuccess: p.successFill,
      fillColorWarning: p.warningFill,
      fillColorError: p.errorFill,
    },
  };
}

export const lightThemeOverrides = build({
  primary: "#005CC8", primaryFill: "#0067DA", primaryHover: "#0054B9", primaryPressed: "#004399", onPrimary: "#FFFFFF",
  success: "#067046", successHover: "#067046", warning: "#8B4700", warningHover: "#914800", error: "#AC2431", errorHover: "#B41D2F",
  successFill: "#21B66D", warningFill: "#D97500", errorFill: "#E73A48",
  body: "#F5F5F7", card: "#FFFFFF", raised: "#FFFFFF", inputBg: "#FFFFFF", hover: "#EBEDF2", subtle: "#F7F8FA",
  text1: "#191A1F", text2: "#383A42", text3: "#575B65", placeholder: "#636772",
  border: "#D2D4DB", divider: "#E4E5E9", ring: "rgba(0, 102, 222, 0.22)",
  shadow2: "0 10px 28px -10px rgba(18, 21, 35, 0.14)", shadow3: "0 20px 48px -16px rgba(18, 21, 35, 0.22)",
});

export const darkThemeOverrides = build({
  primary: "#78B9FF", primaryHover: "#9ACBFF", primaryPressed: "#539FEB",
  primaryFill: "#0067DA", fillHover: "#0054B9", fillPressed: "#004399", onPrimary: "#FFFFFF",
  success: "#5BD79B", successHover: "#35D17C", warning: "#F5BF6B", warningHover: "#F2B14C", error: "#FF9098", errorHover: "#FF6672",
  successFill: "#35D17C", warningFill: "#F2B14C", errorFill: "#FF6672",
  body: "#121214", card: "#1F1F22", raised: "#2B2B30", inputBg: "#19191C", hover: "#2B2B30", subtle: "#19191C",
  text1: "#F5F5F7", text2: "#D5D5DE", text3: "#B0B1BA", placeholder: "#A1A3AF",
  border: "#484850", divider: "#34343A", ring: "rgba(120, 185, 255, 0.35)",
  shadow2: "0 14px 32px -12px rgba(0, 0, 0, 0.6)", shadow3: "0 24px 56px -16px rgba(0, 0, 0, 0.7)",
});

export const eyeThemeOverrides = build({
  primary: "#3C5A8C", primaryFill: "#3C5A8C", primaryHover: "#2F4A75", primaryPressed: "#253B5E", onPrimary: "#FFFFFF",
  success: "#35694E", successHover: "#4E8A6B", warning: "#794D0C", warningHover: "#B07A1E", error: "#983E2E", errorHover: "#B5503E",
  successFill: "#4E8A6B", warningFill: "#B07A1E", errorFill: "#B5503E",
  body: "#F2EFE6", card: "#FAF8F2", raised: "#FAF8F2", inputBg: "#FAF8F2", hover: "#EEEADD", subtle: "#F0EDE2",
  text1: "#25231D", text2: "#4A463B", text3: "#615C4D", placeholder: "#665F4F",
  border: "#D2CBB8", divider: "#E2DDCF", ring: "rgba(60, 90, 140, 0.22)",
  shadow2: "0 10px 24px -10px rgba(60, 50, 30, 0.16)", shadow3: "0 20px 44px -16px rgba(60, 50, 30, 0.24)",
});
