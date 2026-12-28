<template>
  <div style="width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; flex-direction: column; gap: 16px">
    <p style="color: #606266; font-size: 16px">Petri 网仿真为独立页面</p>
    <el-button type="primary" size="large" @click="openPetri">
      打开 Petri 网仿真
    </el-button>
  </div>
</template>

<script setup lang="ts">
import { useRoute } from "vue-router";

const route = useRoute();

const openPetri = () => {
  const batchId = (route.query.batch_id as string) || "";
  const url = `/simulation/petri.html${batchId ? "?batch_id=" + batchId : ""}`;
  window.open(url, "_blank");
};
</script>
