<script setup lang="ts">
import { onMounted, reactive } from 'vue'
import { ElMessage } from 'element-plus'
import { useAuthStore } from '@/stores/auth'
import { useSettingsStore } from '@/stores/settings'

const auth = useAuthStore()
const store = useSettingsStore()
const form = reactive({ labName: '', subtitle: '', logoText: '' })

onMounted(async () => {
  try {
    await store.load()
    Object.assign(form, store.settings)
  } catch {
    // The visible error panel contains the server message.
  }
})

async function save() {
  try {
    const csrf = auth.csrf || await auth.refreshCsrf()
    await store.save({ labName: form.labName.trim(), subtitle: form.subtitle.trim(), logoText: form.logoText.trim() }, csrf)
    ElMessage.success('实验室设置已保存')
  } catch (cause) {
    ElMessage.error(cause instanceof Error ? cause.message : '保存失败')
  }
}
</script>

<template>
  <div class="page-intro"><div><h2>实验室设置</h2><p>设置成果空间的名称、副标题和侧栏标识。</p></div></div>
  <div v-if="store.error" class="error-panel" role="alert"><p>{{ store.error }}</p><el-button text type="primary" @click="store.load">重新加载</el-button></div>
  <el-skeleton v-else-if="store.loading && !form.labName" :rows="7" animated />
  <div v-else class="settings-layout">
    <section class="panel settings-form">
      <div v-if="!auth.isAdmin" class="readonly-notice" role="note">当前角色为 VIEWER，设置仅供查看。</div>
      <el-form label-position="top" @submit.prevent="save">
        <el-form-item label="实验室名称"><el-input id="settings-lab-name" v-model="form.labName" name="labName" :disabled="!auth.isAdmin" maxlength="80" /></el-form-item>
        <el-form-item label="副标题"><el-input id="settings-subtitle" v-model="form.subtitle" name="subtitle" :disabled="!auth.isAdmin" maxlength="120" /></el-form-item>
        <el-form-item label="标识文字"><el-input id="settings-logo-text" v-model="form.logoText" name="logoText" :disabled="!auth.isAdmin" maxlength="8" /><template #extra>建议使用 2–5 个大写字母。</template></el-form-item>
        <div v-if="auth.isAdmin" class="form-actions"><el-button type="primary" :loading="store.loading" native-type="submit" aria-label="保存实验室设置">保存设置</el-button></div>
      </el-form>
    </section>
    <aside class="panel settings-preview"><h3>侧栏预览</h3><div class="preview-brand"><div class="brand-mark" aria-hidden="true">{{ form.logoText || 'LAB' }}</div><div><strong>{{ form.labName || '实验室成果展示' }}</strong><span>{{ form.subtitle || '让每一次实验迭代都清晰可见' }}</span></div></div><p class="settings-hint">保存后，登录页和工作区会读取新的品牌设置。</p></aside>
  </div>
</template>
