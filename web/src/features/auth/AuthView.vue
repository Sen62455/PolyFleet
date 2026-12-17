<script setup lang="ts">
import { computed, reactive } from "vue";
import { RefreshCw } from "@lucide/vue";
import {
  NAlert,
  NButton,
  NForm,
  NFormItem,
  NIcon,
  NInput,
  type FormInst,
  type FormRules,
} from "naive-ui";
import { ref } from "vue";
import ColorModePicker from "../../components/ColorModePicker.vue";

const props = defineProps<{
  mode: "setup" | "login";
  bootstrapConfigured: boolean;
  loading: boolean;
  errorMessage: string;
}>();

const emit = defineEmits<{
  submit: [payload: { username: string; password: string; bootstrapToken?: string }];
  retry: [];
}>();

const formRef = ref<FormInst | null>(null);
const form = reactive({
  bootstrapToken: "",
  username: "",
  password: "",
  confirmation: "",
});

const isSetup = computed(() => props.mode === "setup");
const rules = computed<FormRules>(() => ({
  bootstrapToken: isSetup.value ? [{ required: true, message: "请输入初始化令牌", trigger: "blur" }] : [],
  username: [
    { required: true, message: "请输入用户名", trigger: "blur" },
    { min: 3, max: 32, message: "用户名长度为 3 到 32 个字符", trigger: "blur" },
  ],
  password: [
    { required: true, message: "请输入密码", trigger: "blur" },
    ...(isSetup.value ? [{ min: 12, max: 128, message: "密码至少需要 12 个字符", trigger: "blur" }] : []),
  ],
  confirmation: isSetup.value
    ? [
        { required: true, message: "请再次输入密码", trigger: "blur" },
        {
          validator: (_rule, value: string) => value === form.password,
          message: "两次输入的密码不一致",
          trigger: ["input", "blur"],
        },
      ]
    : [],
}));

async function submit() {
  try {
    await formRef.value?.validate();
  } catch {
    return;
  }
  emit("submit", {
    username: form.username.trim(),
    password: form.password,
    bootstrapToken: isSetup.value ? form.bootstrapToken : undefined,
  });
}
</script>

<template>
  <main class="auth-screen">
    <svg class="auth-network" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <g fill="none" stroke="currentColor" stroke-width="1.4" opacity=".15">
        <path d="M-80 636Q100 525 217 526T534 322T933 432T1203 324T1560 231"/>
        <path d="M-80 368Q104 237 313 368T597 571T898 426T1133 580T1532 479"/>
        <path d="M-80 562Q108 679 373 626T665 407T1002 492T1353 397T1540 118"/>
      </g>
      <g fill="currentColor" stroke="currentColor" stroke-opacity=".15" stroke-width="14">
        <circle cx="217" cy="526" r="5"/><circle cx="313" cy="368" r="6"/><circle cx="373" cy="626" r="4"/>
        <circle cx="1203" cy="324" r="6"/><circle cx="1133" cy="580" r="5"/><circle cx="1353" cy="397" r="4"/>
      </g>
    </svg>
    <header class="auth-screen__header">
      <color-mode-picker />
    </header>
    <section class="auth-panel" :aria-labelledby="isSetup ? 'setup-title' : 'login-title'">
      <img src="/favicon.svg" alt="" class="auth-symbol" width="68" height="68" />
      <h1 :id="isSetup ? 'setup-title' : 'login-title'">
        {{ isSetup ? "初始化 PolyFleet" : "登录 PolyFleet" }}
      </h1>
      <p>{{ isSetup ? "创建此实例的唯一管理员账户" : "使用管理员账户进入控制台" }}</p>

      <n-alert v-if="isSetup && !bootstrapConfigured" type="warning" :show-icon="false" class="auth-panel__alert">
        服务器尚未配置 <code>HYFLEET_BOOTSTRAP_TOKEN</code>，设置后重启服务。
      </n-alert>
      <n-alert v-if="errorMessage" type="error" :show-icon="false" class="auth-panel__alert" role="alert">
        <div class="alert-row">
          <span>{{ errorMessage }}</span>
          <n-button quaternary size="small" aria-label="重试连接" @click="emit('retry')">
            <template #icon><n-icon><refresh-cw /></n-icon></template>
          </n-button>
        </div>
      </n-alert>

      <n-form ref="formRef" :model="form" :rules="rules" label-placement="top" :show-require-mark="false" @submit.prevent="submit">
        <n-form-item v-if="isSetup" label="初始化令牌" path="bootstrapToken" :label-props="{ for: 'auth-bootstrapToken' }">
          <n-input
            v-model:value="form.bootstrapToken"
            type="password"
            show-password-on="click"
            :input-props="{ id: 'auth-bootstrapToken', autocomplete: 'one-time-code' }"
            placeholder="请输入初始化令牌"
          />
        </n-form-item>
        <n-form-item label="用户名" path="username" :label-props="{ for: 'auth-username' }">
          <n-input
            v-model:value="form.username"
            :input-props="{ id: 'auth-username', autocomplete: 'username' }"
            maxlength="32"
            placeholder="请输入用户名"
          />
        </n-form-item>
        <n-form-item label="密码" path="password" :label-props="{ for: 'auth-password' }">
          <n-input
            v-model:value="form.password"
            type="password"
            show-password-on="click"
            :input-props="{ id: 'auth-password', autocomplete: isSetup ? 'new-password' : 'current-password' }"
            maxlength="128"
            placeholder="请输入密码"
          />
        </n-form-item>
        <n-form-item v-if="isSetup" label="确认密码" path="confirmation" :label-props="{ for: 'auth-confirmation' }">
          <n-input
            v-model:value="form.confirmation"
            type="password"
            show-password-on="click"
            :input-props="{ id: 'auth-confirmation', autocomplete: 'new-password' }"
            maxlength="128"
            placeholder="请再次输入密码"
          />
        </n-form-item>
        <n-button
          type="primary"
          block
          attr-type="submit"
          :loading="loading"
          :disabled="isSetup && !bootstrapConfigured"
        >
          {{ isSetup ? "创建管理员" : "登录" }}
        </n-button>
      </n-form>
    </section>
  </main>
</template>

<style scoped>
.auth-screen {
  position: relative;
  display: grid;
  isolation: isolate;
  min-height: 100dvh;
  place-items: center;
  padding: max(72px, calc(env(safe-area-inset-top) + 60px)) 16px max(60px, env(safe-area-inset-bottom));
  background:
    radial-gradient(ellipse at 25% 42%, color-mix(in srgb, var(--hf-accent) 10%, transparent), transparent 55%),
    radial-gradient(ellipse at 85% 72%, color-mix(in srgb, var(--hf-chart-secondary) 9%, transparent), transparent 48%),
    var(--hf-canvas);
}
.auth-network {
  position: absolute;
  z-index: -1;
  inset: 0;
  width: 100%;
  height: 100%;
  color: var(--hf-accent);
  opacity: .5;
  pointer-events: none;
}
.auth-screen__header {
  position: absolute;
  top: max(16px, env(safe-area-inset-top));
  right: max(20px, env(safe-area-inset-right));
  height: auto;
  padding: 0;
  background: none;
  border: 0;
}
.auth-screen__header :deep(.theme-toggle) { width: 44px; height: 44px; background: var(--hf-surface); }
.auth-panel {
  width: min(100%, 26rem);
  padding: 40px;
  border-radius: 28px;
  background: var(--hf-surface);
  box-shadow: var(--hf-shadow-2);
}
.auth-symbol { display: block; margin: 0 auto 22px; filter: drop-shadow(0 8px 12px rgb(0 98 210 / 18%)); }
.auth-panel h1 { text-align: center; font-size: 1.75rem; letter-spacing: -.03em; }
.auth-panel > p { margin: 8px 0 26px; text-align: center; font-size: .9375rem; }
.auth-panel :deep(.n-input) { --n-height: 46px !important; --n-font-size: 1rem !important; }
.auth-panel :deep(.n-input__suffix .n-base-icon) { color: var(--hf-muted); }
.auth-panel :deep(.n-input__eye) { min-width: 44px; min-height: 44px; justify-content: center; margin-right: -10px; }
.auth-panel :deep(.n-form-item-label) { color: var(--hf-ink); font-weight: 550; }
.auth-panel :deep(.n-button--block) { height: 46px; margin-top: 6px; border-radius: 14px; font-size: 1rem; font-weight: 600; }
.auth-panel__alert { overflow-wrap: anywhere; }
@media (max-width: 480px) {
  .auth-panel { padding: 32px 22px; }
  .auth-panel h1 { font-size: 1.5rem; }
  .auth-symbol { width: 58px; height: 58px; }
  .auth-network { display: none; }
}
</style>
