<!-- 人员数据管理 (对齐 api.json) -->
<template>
  <div class="app-container" style="padding: 20px">
    <!-- 搜索区域 -->
    <el-card shadow="never" style="margin-bottom: 16px">
      <el-form :model="queryParams" inline label-width="80px">
        <el-form-item label="姓名">
          <el-input
              v-model="queryParams.personName"
              placeholder="请输入姓名"
              clearable
              @keyup.enter="handleQuery"
          />
        </el-form-item>

        <el-form-item label="班组">
          <el-select v-model="queryParams.fixedGroup" placeholder="全部" clearable style="width: 120px">
            <el-option v-for="g in groupOptions" :key="g" :label="g" :value="g"/>
          </el-select>
        </el-form-item>

        <el-form-item>
          <el-button type="primary" @click="handleQuery">搜索</el-button>
          <el-button @click="handleResetQuery">重置</el-button>
          <el-button type="success" @click="addDialogVisible = true">新增人员</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <!-- 数据表格 -->
    <el-card shadow="never">
      <el-table
          v-loading="loading"
          :data="tableData"
          border
          stripe
          style="width: 100%"
      >
        <el-table-column label="人员ID" prop="personId" width="120" align="center"/>
        <el-table-column label="姓名" prop="personName" width="120" align="center"/>
        <el-table-column label="班组" prop="fixedGroup" width="80" align="center"/>
        <el-table-column label="班次" prop="shiftCode" width="100" align="center"/>
        <el-table-column label="耐压技能" width="100" align="center">
          <template #default="scope">
            <el-tag v-if="scope.row.skillVoltage" type="success" size="small">有</el-tag>
            <el-tag v-else type="info" size="small">无</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="功能检测技能" width="110" align="center">
          <template #default="scope">
            <el-tag v-if="scope.row.skillFunction" type="success" size="small">有</el-tag>
            <el-tag v-else type="info" size="small">无</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="FAT技能" width="100" align="center">
          <template #default="scope">
            <el-tag v-if="scope.row.skillFat" type="success" size="small">有</el-tag>
            <el-tag v-else type="info" size="small">无</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="可用时段" min-width="180" align="center">
          <template #default="scope">
            <span v-if="scope.row.availableFrom">
              {{ scope.row.availableFrom }} ~ {{ scope.row.availableTo }}
            </span>
            <span v-else style="color: #909399">-</span>
          </template>
        </el-table-column>
        <el-table-column label="已分配负载" width="120" align="center">
          <template #default="scope">
            <span v-if="scope.row.workloadMinutes == null" style="color: #909399">—</span>
            <span v-else>{{ scope.row.workloadMinutes }} 分钟</span>
          </template>
        </el-table-column>
        <el-table-column label="FAT锁定" width="100" align="center">
          <template #default="scope">
            <el-tag v-if="scope.row.fatLocked === true" type="warning" size="small">锁定</el-tag>
            <el-tag v-else-if="scope.row.fatLocked === false" type="info" size="small">未锁定</el-tag>
            <span v-else style="color: #909399">未知</span>
          </template>
        </el-table-column>
      </el-table>

      <div style="margin-top: 16px; display: flex; justify-content: flex-end">
        <el-pagination
            v-model:current-page="queryParams.pageNum"
            v-model:page-size="queryParams.pageSize"
            :page-sizes="[10, 20, 50]"
            background
            layout="total, sizes, prev, pager, next"
            :total="total"
            @size-change="fetchWorkerList"
            @current-change="fetchWorkerList"
        />
      </div>
    </el-card>

    <!-- 新增人员对话框 -->
    <el-dialog v-model="addDialogVisible" title="新增人员" width="500px" destroy-on-close>
      <el-form :model="addForm" label-width="100px">
        <el-form-item label="人员ID" required>
          <el-input v-model="addForm.personId" placeholder="请输入人员ID"/>
        </el-form-item>
        <el-form-item label="姓名" required>
          <el-input v-model="addForm.personName" placeholder="请输入姓名"/>
        </el-form-item>
        <el-form-item label="班组">
          <el-select v-model="addForm.fixedGroup" placeholder="请选择" style="width: 100%">
            <el-option v-for="g in groupOptions" :key="g" :label="g" :value="g"/>
          </el-select>
        </el-form-item>
        <el-form-item label="班次">
          <el-input v-model="addForm.shiftCode" placeholder="如 DAY / NIGHT"/>
        </el-form-item>
        <el-form-item label="业务日期">
          <el-date-picker
              v-model="addForm.bizDate"
              type="date"
              value-format="YYYY-MM-DD"
              placeholder="可选"
              style="width: 100%"
          />
        </el-form-item>
        <el-form-item label="耐压技能">
          <el-switch v-model="addForm.skillVoltage"/>
        </el-form-item>
        <el-form-item v-if="addForm.skillVoltage" label="耐压细项">
          <el-checkbox-group v-model="skillVoltageItems">
            <el-checkbox label="AIS">AIS</el-checkbox>
            <el-checkbox label="GIS">GIS</el-checkbox>
          </el-checkbox-group>
        </el-form-item>
        <el-form-item label="功能检测技能">
          <el-switch v-model="addForm.skillFunction"/>
        </el-form-item>
        <el-form-item v-if="addForm.skillFunction" label="功能细项">
          <el-checkbox-group v-model="skillFunctionItems">
            <el-checkbox label="ZS1">ZS1</el-checkbox>
            <el-checkbox label="ZS3.2">ZS3.2</el-checkbox>
            <el-checkbox label="ZVC">ZVC</el-checkbox>
            <el-checkbox label="DCGear">DCGear</el-checkbox>
            <el-checkbox label="ZX0">ZX0</el-checkbox>
            <el-checkbox label="ZX1/ZX2">ZX1/ZX2</el-checkbox>
          </el-checkbox-group>
        </el-form-item>
        <el-form-item label="FAT技能">
          <el-switch v-model="addForm.skillFat"/>
        </el-form-item>
        <el-form-item v-if="addForm.skillFat" label="FAT细项">
          <el-checkbox-group v-model="skillFatItems">
            <el-checkbox label="国内">国内</el-checkbox>
            <el-checkbox label="海外">海外</el-checkbox>
          </el-checkbox-group>
        </el-form-item>
        <el-form-item v-if="addForm.shiftCode" label="出勤时段">
          <el-input v-model="addForm.availableFrom" placeholder="如 2026-08-26T08:00:00"/>
          <span style="margin: 0 8px">至</span>
          <el-input v-model="addForm.availableTo" placeholder="如 2026-08-26T18:00:00"/>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="addDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="addLoading" @click="handleAddPerson">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import {ref, reactive, onMounted} from "vue";
import {ElMessage} from "element-plus";
import {getPersonnelList, addPersonnel, getPersonnelGroups} from "@/api/abb/worker-api";
import type {Person, AddPersonPayload, PersonnelQuery} from "@/api/abb/worker-api";

const loading = ref(false);
const groupOptions = ref<string[]>([]);

const fetchGroups = async () => {
  try {
    const res = await getPersonnelGroups() as any;
    groupOptions.value = (res?.list || []).map((g: any) => g.fixedGroup).filter(Boolean);
  } catch {
    groupOptions.value = [];
  }
};

const tableData = ref<Person[]>([]);
const total = ref(0);

const queryParams = reactive<PersonnelQuery>({
  pageNum: 1,
  pageSize: 10,
  personName: undefined,
  fixedGroup: undefined,
});

const fetchWorkerList = async () => {
  loading.value = true;
  try {
    const res = await getPersonnelList({
      pageNum: queryParams.pageNum,
      pageSize: queryParams.pageSize,
      personName: queryParams.personName || undefined,
      fixedGroup: queryParams.fixedGroup || undefined,
    });
    tableData.value = res?.list || [];
    total.value = res?.total || 0;
  } catch (error) {
    console.error("获取人员列表异常:", error);
  } finally {
    loading.value = false;
  }
};

const handleQuery = () => {
  queryParams.pageNum = 1;
  fetchWorkerList();
};

const handleResetQuery = () => {
  queryParams.personName = undefined;
  queryParams.fixedGroup = undefined;
  queryParams.pageNum = 1;
  fetchWorkerList();
};

// ---- 新增人员 ----
const addDialogVisible = ref(false);
const addLoading = ref(false);
const skillVoltageItems = ref<string[]>([]);
const skillFunctionItems = ref<string[]>([]);
const skillFatItems = ref<string[]>([]);

const defaultAddForm = (): AddPersonPayload => ({
  personId: "",
  personName: "",
  fixedGroup: undefined,
  shiftCode: undefined,
  skillVoltage: false,
  skillFunction: false,
  skillFat: false,
  skillVoltageCode: undefined,
  skillFunctionCode: undefined,
  skillFatCode: undefined,
  bizDate: undefined,
  availableFrom: undefined,
  availableTo: undefined,
});

const addForm = reactive<AddPersonPayload>(defaultAddForm());

const encodeSkillCode = (items: string[]): number | undefined => {
  if (items.length === 0) return undefined;
  const allLabels = items.length;
  return 100 + allLabels;
};

const handleAddPerson = async () => {
  if (!addForm.personId || !addForm.personName) {
    ElMessage.warning("人员ID和姓名为必填项");
    return;
  }
  addLoading.value = true;
  try {
    const payload: AddPersonPayload = {...addForm};
    if (addForm.skillVoltage && skillVoltageItems.value.length > 0) {
      const map: Record<string, number> = {AIS: 1, GIS: 2};
      payload.skillVoltageCode = 110 + skillVoltageItems.value.reduce((acc, item) => acc + (map[item] || 0) * 10, 0);
    }
    if (addForm.skillFunction && skillFunctionItems.value.length > 0) {
      const map: Record<string, number> = {'ZS1': 1, 'ZS3.2': 2, 'ZVC': 3, 'DCGear': 4, 'ZX0': 5, 'ZX1/ZX2': 6};
      payload.skillFunctionCode = 110 + skillFunctionItems.value.reduce((acc, item) => acc + (map[item] || 0) * 10, 0);
    }
    if (addForm.skillFat && skillFatItems.value.length > 0) {
      const map: Record<string, number> = {'国内': 1, '海外': 2};
      payload.skillFatCode = 110 + skillFatItems.value.reduce((acc, item) => acc + (map[item] || 0) * 10, 0);
    }
    await addPersonnel(payload);
    ElMessage.success("新增人员成功");
    addDialogVisible.value = false;
    Object.assign(addForm, defaultAddForm());
    skillVoltageItems.value = [];
    skillFunctionItems.value = [];
    skillFatItems.value = [];
    fetchWorkerList();
  } catch (error) {
    ElMessage.error("新增人员失败");
  } finally {
    addLoading.value = false;
  }
};

onMounted(() => {
  fetchWorkerList();
  fetchGroups();
});

</script>

<style scoped>
.app-container {
  width: 100%;
  height: 100%;
}
</style>
