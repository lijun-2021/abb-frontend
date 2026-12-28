<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import type { FormInstance, FormRules } from 'element-plus'
import { useAuthStore } from '@/stores/auth'
import { defaultSettings, useSettingsStore } from '@/stores/settings'

const router = useRouter()
const route = useRoute()
const auth = useAuthStore()
const settingsStore = useSettingsStore()
const formRef = ref<FormInstance>()
const form = reactive({ username: '', password: '' })
const formRules: FormRules = {
  username: [{ required: true, message: '请输入用户名', trigger: 'blur' }],
  password: [{ required: true, message: '请输入密码', trigger: 'blur' }],
}
const expired = computed(() => route.query.expired === '1')
const settings = computed(() => settingsStore.settings || defaultSettings)

onMounted(async () => {
  try {
    await settingsStore.load()
  } catch {
    // Anonymous login keeps the product default brand when settings are unavailable.
  }
})

async function submit() {
  const valid = await formRef.value?.validate()
  if (!valid) return
  try {
    await auth.signIn(form.username.trim(), form.password)
    const redirect = typeof route.query.redirect === 'string' ? route.query.redirect : '/overview'
    await router.replace(redirect)
  } catch {
    // The store exposes the server's message in the form error panel.
  }
}
</script>

<template>
  <div class="login-page">
    <section class="login-aside" aria-label="实验室品牌信息">
      <div class="login-brand">
        <div class="brand-mark" aria-hidden="true">{{ settings.logoText || 'LAB' }}</div>
        <div>
          <strong>{{ settings.labName }}</strong>
          <span>{{ settings.subtitle }}</span>
        </div>
      </div>
      <div class="login-hero">
        <h1>把实验结果，<br />展示成可复用的成果。</h1>
        <p>统一记录项目、指标与优化对比，让团队在每一次迭代后都能快速看见变化。</p>
      </div>
      <div class="login-foot">Research output workspace · ABB demo 示例</div>
    </section>

    <section class="login-form-area">
      <div class="login-card">
        <h2>欢迎回来</h2>
        <p>登录实验室成果展示空间</p>
        <div v-if="expired" class="login-error" role="alert">登录状态已失效，请重新登录。</div>
        <div v-if="auth.error" class="login-error" role="alert">{{ auth.error }}</div>
        <el-form ref="formRef" :model="form" :rules="formRules" label-position="top" class="login-form" @submit.prevent="submit">
          <el-form-item label="用户名" prop="username">
            <el-input id="login-username" v-model="form.username" name="username" autocomplete="username" placeholder="请输入用户名" @keyup.enter="submit" />
          </el-form-item>
          <el-form-item label="密码" prop="password">
            <el-input id="login-password" v-model="form.password" name="password" type="password" show-password autocomplete="current-password" placeholder="请输入密码" @keyup.enter="submit" />
          </el-form-item>
          <el-button class="login-submit" type="primary" :loading="auth.loading" native-type="submit">登录</el-button>
        </el-form>
        <div class="login-default-note">登录凭据由服务端环境配置提供。此页面不会保存密码或会话令牌。</div>
      </div>
    </section>
  </div>
</template>
