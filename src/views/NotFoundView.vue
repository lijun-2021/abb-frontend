<script setup lang="ts">
import { useRouter } from 'vue-router'
const router = useRouter()
</script>

<template>
  <div class="not-found"><div><strong>404</strong><p>页面不存在或已被移动。</p><el-button type="primary" @click="router.push({ name: 'overview' })">返回总览</el-button></div></div>
</template>
