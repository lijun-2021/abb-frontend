<template>
  <div style="width: 100%; height: 100%">
    <el-main class="main-content">
      <el-card class="search-card dashboard-card" shadow="never">
        <el-form :model="queryParams" label-width="100px" class="advanced-search-form">
          <el-row :gutter="20">
            <el-col :xs="24" :sm="12" :md="8" :lg="6">
              <el-form-item label="柜号/SN" class="bold-label">
                <el-input
                    v-model="queryParams.sn"
                    placeholder="请输入柜号"
                    clearable
                    prefix-icon="Search"
                />
              </el-form-item>
            </el-col>

            <el-col :xs="24" :sm="12" :md="8" :lg="6">
              <el-form-item label="当前工序" class="bold-label">
                <el-select
                    v-model="queryParams.currentStage"
                    placeholder="请选择工序"
                    clearable
                    style="width: 100%"
                >
                  <el-option label="等待" value="WAITING"/>
                  <el-option label="耐压测试" value="VOLTAGE"/>
                  <el-option label="功能检测" value="FUNCTION"/>
                  <el-option label="已完成" value="DONE"/>
                </el-select>
              </el-form-item>
            </el-col>

            <el-col :xs="24" :sm="12" :md="8" :lg="6">
              <el-form-item label="合同号" class="bold-label">
                <el-input
                    v-model="queryParams.contractNo"
                    placeholder="请输入合同号"
                    clearable
                />
              </el-form-item>
            </el-col>

            <el-col :xs="24" :sm="12" :md="8" :lg="6">
              <el-form-item label="产线" class="bold-label">
                <el-input v-model="queryParams.productionLine" placeholder="请输入产线" clearable/>
              </el-form-item>
            </el-col>

            <el-col :xs="24" :sm="12" :md="8" :lg="6">
              <el-form-item label="需要FAT" class="bold-label">
                <el-select
                    v-model="queryParams.fatRequired"
                    placeholder="请选择"
                    clearable
                    style="width: 100%"
                >
                  <el-option label="是" :value="true"/>
                  <el-option label="否" :value="false"/>
                </el-select>
              </el-form-item>
            </el-col>

            <el-col :xs="24" :sm="24" :md="16" :lg="8">
              <el-form-item label="交付截止" class="bold-label">
                <el-date-picker
                    v-model="ddlAtRange"
                    type="daterange"
                    range-separator="至"
                    start-placeholder="开始时间"
                    end-placeholder="结束时间"
                    value-format="YYYY-MM-DD"
                    clearable
                    style="width: 100%"
                />
              </el-form-item>
            </el-col>

            <el-col :span="24" class="search-buttons-container">
              <el-form-item label-width="0" style="margin-left: 34px">
                <el-button type="primary" @click="handleQuery">搜索</el-button>
                <el-button @click="resetQuery" style="margin-left: 20px">重置</el-button>
              </el-form-item>
            </el-col>
          </el-row>
        </el-form>
      </el-card>

      <!-- 排程队列面板 -->
      <el-card class="queue-panel dashboard-card" shadow="never">
        <div class="queue-panel-header">
          <h3>排程队列</h3>
          <div class="queue-header-actions">
            <span class="queue-hint">共 {{ queueList.length }} 条待排 · 已启用 {{ enabledCount }} 条</span>
            <el-button
                size="small"
                type="primary"
                plain
                :disabled="queueList.length === 0 || enabledCount === 0"
                @click="disableAllQueue"
            >全部关闭
            </el-button>
          </div>
        </div>

        <div v-if="queueList.length === 0" class="queue-empty">
          <el-icon :size="32" color="#c0c4cc">
            <Box/>
          </el-icon>
          <p>暂无待排程工件</p>
          <span class="queue-empty-hint">搜索或等待后端返回 UNASSIGNED 状态的工件后，队列会自动显示</span>
        </div>

        <draggable
            v-else
            v-model="queueList"
            item-key="sn"
            handle=".drag-handle"
            @end="onDragEnd"
            class="queue-list"
        >
          <template #item="{ element, index }">
            <div class="queue-row" :class="{ disabled: !element.enabled }">
              <span class="drag-handle" title="拖拽调整顺序">⠿</span>
              <el-switch
                  v-model="element.enabled"
                  size="small"
                  @change="onToggleEnable(element)"
              />
              <span class="priority-num" :class="{ disabled: !element.enabled }">
                {{ element.enabled ? getEnabledPriority(index) : '—' }}
              </span>
              <span class="queue-sn">{{ element.sn }}</span>
              <span class="queue-contract">{{ element.contractNo || '-' }}</span>
              <span class="queue-ddl">{{ element.ddlAt || '-' }}</span>
            </div>
          </template>
        </draggable>

        <div v-if="queueList.length > 0" class="queue-tip">
          <el-icon>
            <InfoFilled/>
          </el-icon>
          <span>拖拽调整顺序 · 关闭开关跳过该工件 · 优先级仅对启用工件生效</span>
        </div>
      </el-card>

      <el-card class="table-card dashboard-card" shadow="never">
        <template #header>
          <div class="card-header abb-card-header">
            <span class="header-title">
              <i class="el-icon-list"></i>
              排程任务列表
            </span>
            <div style="display: flex; gap: 12px">
              <el-button
                  type="danger"
                  icon="Delete"
                  @click="handleBatchClear"
                  :loading="clearing"
                  :disabled="selectedRows.length === 0 || clearing"
                  class="batch-btn"
              >
                批量清除分配{{ selectedRows.length ? ` (${selectedRows.length})` : "" }}
              </el-button>
              <el-button
                  type="primary"
                  icon="Cpu"
                  @click="handleOneClickSchedule"
                  :loading="submitting"
                  :disabled="submitting"
                  class="batch-btn"
              >
                一键排程
              </el-button>
            </div>
          </div>
        </template>

        <el-table
            v-loading="loading"
            :data="tableData"
            border
            stripe
            style="width: 100%"
            row-key="sn"
            class="abb-table"
            header-cell-class-name="abb-table-header"
            @selection-change="handleSelectionChange"
        >
          <el-table-column type="selection" width="55" align="center" fixed/>

          <el-table-column type="expand">
            <template #default="scope">
              <div class="expand-detail">
                <div v-if="scope.row.scheduleStatus === 'UNASSIGNED'" class="ncr-reason-box alert-box">
                  <el-alert
                      :title="'未排上：' + (scope.row.unassignedReasonDesc || '后端未返回原因')"
                      type="warning"
                      :description="`原因代码 ${scope.row.unassignedReasonCode || '无'} · 耐压段 ${slotText(scope.row.voltageArea, scope.row.voltagePersonName)} · 功能段 ${slotText(scope.row.functionArea, scope.row.functionPersonName)}`"
                      show-icon
                      :closable="false"
                      style="margin-bottom: 8px"
                  />
                </div>
                <div v-if="scope.row.abnormalType" class="ncr-reason-box alert-box">
                  <el-alert
                      :title="'异常类型：' + scope.row.abnormalType"
                      type="error"
                      :description="scope.row.unassignedReasonDesc || '无详细说明'"
                      show-icon
                      :closable="false"
                      style="margin-bottom: 8px"
                  />
                </div>
                <div v-else class="empty-ncr">
                  <el-alert
                      title="该柜无异常记录"
                      type="success"
                      show-icon
                      :closable="false"
                      plain
                  />
                </div>
              </div>
            </template>
          </el-table-column>

          <el-table-column label="SN 编号" width="180" align="center" fixed>
            <template #default="scope">
              <span
                  :style="{
                  color: scope.row.abnormalType ? '#f56c6c' : '#67c23a',
                  fontWeight: 'bold',
                }"
              >
                {{ scope.row.sn }}
              </span>
            </template>
          </el-table-column>

          <el-table-column prop="contractNo" label="合同号" width="120" align="center"/>

          <el-table-column prop="projectName" label="项目名称" width="140" align="center"/>

          <el-table-column prop="productionLine" label="产线" width="100" align="center"/>

          <el-table-column
              prop="ddlAt"
              label="交付截止"
              width="160"
              align="center"
              sortable="custom"
              :sort-orders="['descending', 'ascending']"
          />

          <el-table-column label="FAT" width="80" align="center">
            <template #default="scope">
              <el-tag v-if="scope.row.fatRequired === true" type="success" effect="dark" size="small">
                是
              </el-tag>
              <el-tag v-else-if="scope.row.fatRequired === false" type="info" effect="plain" size="small">
                否
              </el-tag>
              <span v-else style="color: #909399">-</span>
            </template>
          </el-table-column>

          <el-table-column label="FAT 场次" width="170" align="center">
            <template #default="scope">
              <div style="font-size: 12px; line-height: 1.3">
                <div v-if="scope.row.fatBegin">{{ fatLabel(scope.row) }}</div>
                <div v-else-if="scope.row.fatRequired === false" style="color: #909399">不适用</div>
                <div v-else style="color: #909399">未预约</div>
                <el-button
                    v-if="scope.row.fatRequired !== false"
                    type="primary"
                    link
                    size="small"
                    @click="openFatDialog(scope.row)"
                >
                  {{ scope.row.fatBegin ? '改约' : '预约' }}
                </el-button>
              </div>
            </template>
          </el-table-column>

          <el-table-column label="当前工序" width="100" align="center">
            <template #default="scope">
              <span
                  :class="[
                  'table-status-badge',
                  scope.row.currentStage === 'DONE'
                    ? 'status-done'
                    : scope.row.currentStage === 'FUNCTION' || scope.row.currentStage === 'VOLTAGE'
                      ? 'status-doing'
                      : 'status-todo',
                ]"
              >
                {{ getStageLabel(scope.row.currentStage) }}
              </span>
            </template>
          </el-table-column>

          <el-table-column label="排程状态" width="120" align="center">
            <template #default="scope">
              <el-tag
                  :type="getScheduleStatusType(scope.row.scheduleStatus)"
                  effect="light"
                  size="small"
              >
                {{ getScheduleStatusLabel(scope.row.scheduleStatus) }}
              </el-tag>
            </template>
          </el-table-column>

          <el-table-column label="功能检测区域" width="120" align="center">
            <template #default="scope">
              <el-select
                  v-model="scope.row.functionArea"
                  size="small"
                  placeholder="请选择"
                  class="table-select"
                  @change="(val: string) => handleAreaChange(scope.row, val)"
              >
                <el-option
                    v-for="a in ['UG_500', 'K1', 'K2', 'A1', 'A2', 'A3', 'A4', 'A5', 'A6', 'A7', 'A8', 'A9', 'A10', 'A11',
                                 'B1', 'B2', 'B3', 'B4', 'B5', 'B6', 'B7', 'B8', 'B9', 'B10',
                                 'C1', 'C2', 'C3', 'C4', 'C5',
                                 'D1', 'D2', 'D3', 'D4',
                                 '船用1', '船用2', '船用3', '船用4', '船用5']"
                    :key="a"
                    :label="a"
                    :value="a"
                />
              </el-select>
            </template>
          </el-table-column>

          <el-table-column label="功能检测员工" min-width="170" align="center">
            <template #default="scope">
              <div class="employee-cell">
                <el-input
                    v-model="scope.row.functionPersonName"
                    readonly
                    placeholder="双击分配人员"
                    class="click-input"
                    @dblclick="openModal(scope.row)"
                >
                  <template #suffix>
                    <el-icon class="el-input__icon">
                      <User/>
                    </el-icon>
                  </template>
                </el-input>
                <el-button
                    v-if="scope.row.functionPersonName"
                    type="danger"
                    size="small"
                    class="delete-btn"
                    @click="removeEmployee(scope.row)"
                >
                  <el-icon>
                    <Close/>
                  </el-icon>
                </el-button>
              </div>
            </template>
          </el-table-column>
        </el-table>

        <div style="margin-top: 12px; display: flex; justify-content: space-between; align-items: center">
          <span style="color: #909399; font-size: 13px">共 {{ total }} 条任务</span>
          <el-pagination
              v-model:current-page="queryParams.pageNum"
              v-model:page-size="queryParams.pageSize"
              :page-sizes="[10, 20, 50]"
              background
              layout="total, sizes, prev, pager, next"
              :total="total"
              @size-change="fetchTableData"
              @current-change="fetchTableData"
          />
        </div>
      </el-card>
    </el-main>

    <el-dialog
        v-model="dialogVisible"
        :title="isBatchMode ? '批量分配 - 人员任务调度看板' : '人员任务调度看板'"
        width="1100px"
        destroy-on-close
        class="abb-dialog"
    >
      <div class="group-filter-bar">
        <span class="filter-label">选择组别：</span>
        <el-radio-group
            v-model="workerQueryParams.fixedGroup"
            @change="handleGroupChange"
            size="default"
        >
          <el-radio-button label="">全部人员</el-radio-button>
          <el-radio-button v-for="g in groupOptions" :key="g" :label="g">{{ g }}组</el-radio-button>
        </el-radio-group>
      </div>

      <el-table
          v-loading="workerLoading"
          :data="workerList"
          border
          class="worker-table"
          header-cell-class-name="abb-table-header"
      >
        <el-table-column label="员工姓名" width="130" align="center" fixed>
          <template #default="scope">
            <el-button
                type="primary"
                link
                class="worker-name-btn"
                :class="{ 'worker-name-disabled': !isWorkerAvailable(scope.row) }"
                :disabled="!isWorkerAvailable(scope.row)"
                @click="selectWorker(scope.row)"
            >
              <el-icon>
                <Avatar/>
              </el-icon>
              {{ scope.row.personName }}
            </el-button>
            <div v-if="scope.row.fixedGroup" class="worker-group-tag">{{ scope.row.fixedGroup }}组</div>
          </template>
        </el-table-column>

        <el-table-column label="耐压技能" width="100" align="center">
          <template #default="scope">
            <el-tag v-if="scope.row.skillVoltage" type="success" effect="light" size="small">有</el-tag>
            <el-tag v-else type="info" effect="plain" size="small">无</el-tag>
          </template>
        </el-table-column>

        <el-table-column label="功能检测技能" width="110" align="center">
          <template #default="scope">
            <el-tag v-if="scope.row.skillFunction" type="success" effect="light" size="small">有</el-tag>
            <el-tag v-else type="info" effect="plain" size="small">无</el-tag>
          </template>
        </el-table-column>

        <el-table-column label="FAT技能" width="100" align="center">
          <template #default="scope">
            <el-tag v-if="scope.row.skillFat" type="success" effect="light" size="small">有</el-tag>
            <el-tag v-else type="info" effect="plain" size="small">无</el-tag>
          </template>
        </el-table-column>

        <el-table-column label="可用时段" width="160" align="center">
          <template #default="scope">
            <div v-if="scope.row.availableFrom" style="font-size: 12px; line-height: 1.2">
              <div>{{ scope.row.availableFrom }}</div>
              <div style="color: #909399">至</div>
              <div>{{ scope.row.availableTo }}</div>
            </div>
            <span v-else style="color: #909399">-</span>
          </template>
        </el-table-column>

        <el-table-column label="已分配负载" width="110" align="center">
          <template #default="scope">
            <span :style="{ fontWeight: 'bold', color: getWorkloadColor(scope.row.workloadMinutes) }">
              {{ scope.row.workloadMinutes ?? 0 }} 分钟
            </span>
          </template>
        </el-table-column>
      </el-table>

      <div style="margin-top: 12px; display: flex; justify-content: flex-end">
        <el-pagination
            v-model:current-page="workerQueryParams.pageNum"
            v-model:page-size="workerQueryParams.pageSize"
            :page-sizes="[10, 20, 50]"
            background
            layout="total, sizes, prev, pager, next"
            :total="workerTotal"
            @size-change="fetchWorkerList"
            @current-change="fetchWorkerList"
        />
      </div>

      <template #footer>
        <div class="legend-bar-container">
          <span class="legend-title">技能图例：</span>
          <div class="legend-items">
            <span>
              <i class="dot-base done-solid"></i>
              具备技能
            </span>
            <span>
              <i class="dot-base empty-solid"></i>
              无技能
            </span>
          </div>
        </div>
      </template>
    </el-dialog>

    <el-dialog v-model="fatDialogVisible" title="FAT 场次预约" width="480px" destroy-on-close>
      <el-form label-width="90px">
        <el-form-item label="柜号">
          <span>{{ fatForm.sn }}</span>
        </el-form-item>
        <el-form-item label="需要FAT">
          <el-switch v-model="fatForm.fatRequired"/>
        </el-form-item>
        <el-form-item label="FAT 日期">
          <el-date-picker
              v-model="fatForm.date"
              type="date"
              value-format="YYYY-MM-DD"
              placeholder="选择日期"
              style="width: 100%"
          />
        </el-form-item>
        <el-form-item label="半天">
          <el-radio-group v-model="fatForm.half">
            <el-radio-button label="morning">上午 08:00-12:00</el-radio-button>
            <el-radio-button label="afternoon">下午 13:00-17:00</el-radio-button>
          </el-radio-group>
        </el-form-item>
      </el-form>
      <div style="color: #909399; font-size: 12px; line-height: 1.7; padding-left: 90px">
        场次只分上午 / 下午，登记后会显示在列表里。<br/>
        当前排程仍只出耐压和功能两段，按半天预留场次的逻辑待后端接入。
      </div>
      <template #footer>
        <el-button @click="fatDialogVisible = false">取消</el-button>
        <el-button @click="submitFatBooking(true)">清空场次</el-button>
        <el-button type="primary" :loading="fatSaving" @click="submitFatBooking(false)">保存</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="runResultVisible" title="一键排程结果" width="860px" destroy-on-close class="abb-dialog">
      <div class="run-result-summary">{{ runSummaryText }}</div>
      <div v-if="runReasonGroups.length" class="run-result-groups">
        <el-tag
            v-for="g in runReasonGroups"
            :key="g.desc"
            type="warning"
            effect="light"
            size="small"
        >{{ g.desc }} × {{ g.count }}</el-tag>
      </div>
      <el-table
          :data="runFailures"
          border
          stripe
          size="small"
          max-height="380"
          class="abb-table"
          header-cell-class-name="abb-table-header"
      >
        <el-table-column prop="sn" label="SN 编号" width="150"/>
        <el-table-column prop="projectName" label="项目" min-width="150" show-overflow-tooltip/>
        <el-table-column prop="desc" label="未排原因" min-width="200" show-overflow-tooltip/>
        <el-table-column prop="code" label="原因代码" width="190" show-overflow-tooltip/>
        <el-table-column prop="voltage" label="耐压段" width="140" show-overflow-tooltip/>
        <el-table-column prop="functionStage" label="功能段" width="140" show-overflow-tooltip/>
      </el-table>
      <div class="run-result-note">
        原因取自排程结果每行的未分配标记，不是算法本轮的内部诊断。
        后端 /api/fqc/schedule/one-click 目前只返回 true，SchedulingRunResponse.diagnostics
        在控制器里被丢弃，所以"哪个候选人被占满"这类细节还看不到。
      </div>
      <template #footer>
        <el-button @click="runResultVisible = false">关闭</el-button>
        <el-button type="primary" plain @click="copyRunFailures">复制明细</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import {ref, reactive, computed, onMounted} from "vue";
import {
  User,
  Avatar,
  Close,
  ArrowDown,
  ArrowUp,
  Monitor,
  InfoFilled,
  Box,
} from "@element-plus/icons-vue";
import {ElMessage, ElMessageBox} from "element-plus";

import {
  getScheduleList,
  oneClickScheduleWithQueue,
  updateSchedule,
  getWorkpieceList,
  updateWorkpiece,
} from "@/api/abb/schedule-api";
import draggable from "vuedraggable";
import type {ScheduleRecord, ScheduleUpdatePayload, WorkpieceRow} from "@/api/abb/schedule-api";
import {getPersonnelList, getPersonnelGroups} from "@/api/abb/worker-api";
import type {Person} from "@/api/abb/worker-api";

const currentBatchId = ref("");

// 查询参数
const queryParams = reactive({
  pageNum: 1,
  pageSize: 10,
  sn: "",
  contractNo: "",
  productionLine: "",
  currentStage: "" as string,
  fatRequired: null as boolean | null,
  ddlAtStart: "",
  ddlAtEnd: "",
});

const groupOptions = ref<string[]>([]);

const fetchGroups = async () => {
  try {
    const res = await getPersonnelGroups() as any;
    groupOptions.value = (res?.list || []).map((g: any) => g.fixedGroup).filter(Boolean);
  } catch {
    groupOptions.value = [];
  }
};

// DDL日期范围绑定（辅助变量）
const ddlAtRange = ref<string[] | null>(null);

const resetQuery = () => {
  queryParams.pageNum = 1;
  queryParams.pageSize = 10;
  queryParams.sn = "";
  queryParams.contractNo = "";
  queryParams.productionLine = "";
  queryParams.currentStage = "";
  queryParams.fatRequired = null;
  queryParams.ddlAtStart = "";
  queryParams.ddlAtEnd = "";
  ddlAtRange.value = null;
  fetchTableData();
};

const tableData = ref<ScheduleRecord[]>([]);
const total = ref(0);
const loading = ref(false);
const workerList = ref<Person[]>([]);
const workerTotal = ref(0);
const workerLoading = ref(false);
const dialogVisible = ref(false);
const activeRow = ref<any>(null);
const selectedRows = ref<any[]>([]);
const isBatchMode = ref(false);
const clearing = ref(false);


// ---- 排程队列 ----
interface QueueItem {
  sn: string;
  contractNo?: string;
  ddlAt?: string;
  enabled: boolean;
  priority: number;
}

const queueList = ref<QueueItem[]>([]);
const enabledCount = computed(() => queueList.value.filter(item => item.enabled).length);
// 人员看板查询参数
const workerQueryParams = reactive({
  pageNum: 1,
  pageSize: 10,
  personName: "",
  fixedGroup: "",
});

// 工序阶段标签映射
const getStageLabel = (stage?: string) => {
  switch (stage) {
    case "WAITING":
      return "等待";
    case "VOLTAGE":
      return "耐压测试";
    case "FUNCTION":
      return "功能检测";
    case "DONE":
      return "已完成";
    case undefined:
    case "":
    case null:
      return "—";
    default:
      return stage;
  }
};


// 排程状态标签
const getScheduleStatusLabel = (status?: string) => {
  switch (status) {
    case "FROZEN":
      return "冻结";
    case "PLANNED":
      return "已计划";
    case "PLANNED_WITH_FROZEN_TASK":
      return "含冻结";
    case "UNASSIGNED":
      return "未分配";
    default:
      return status || "-";
  }
};

// 排程状态Tag类型
const getScheduleStatusType = (status?: string) => {
  switch (status) {
    case "FROZEN":
      return "danger" as const;
    case "PLANNED":
      return "success" as const;
    case "PLANNED_WITH_FROZEN_TASK":
      return "warning" as const;
    case "UNASSIGNED":
      return "info" as const;
    default:
      return "info" as const;
  }
};

// 判断人员是否可用（基于 availableFrom/availableTo）
const isWorkerAvailable = (worker: any) => {
  if (!worker.availableFrom || !worker.availableTo) return false;
  const from = new Date(worker.availableFrom);
  const to = new Date(worker.availableTo);
  const checkDate = activeRow.value?.generatedAt
      ? new Date(activeRow.value.generatedAt)
      : new Date();
  return checkDate >= from && checkDate <= to;
};

// 负载颜色
const getWorkloadColor = (minutes?: number) => {
  if (!minutes) return "#909399";
  if (minutes < 200) return "#67c23a";
  if (minutes < 400) return "#e6a23c";
  return "#f56c6c";
};

const fetchTableData = async () => {
  loading.value = true;
  try {
    const res = await getScheduleList({
      pageNum: queryParams.pageNum,
      pageSize: queryParams.pageSize,
      sn: queryParams.sn || undefined,
      contractNo: queryParams.contractNo || undefined,
      productionLine: queryParams.productionLine || undefined,
      currentStage: queryParams.currentStage || undefined,
      fatRequired: queryParams.fatRequired ?? undefined,
      ddlAtStart: queryParams.ddlAtStart || undefined,
      ddlAtEnd: queryParams.ddlAtEnd || undefined,
    }) as any;
    tableData.value = res?.list || [];
    total.value = res?.total || 0;
  } catch (error) {
    console.error("获取排程列表异常:", error);
  } finally {
    loading.value = false;
  }
};

const fetchWorkerList = async () => {
  workerLoading.value = true;
  try {
    const res = await getPersonnelList({
      pageNum: workerQueryParams.pageNum,
      pageSize: workerQueryParams.pageSize,
      personName: workerQueryParams.personName || undefined,
      fixedGroup: workerQueryParams.fixedGroup || undefined,
    }) as any;
    workerList.value = res?.list || [];
    workerTotal.value = res?.total || 0;
  } catch (error) {
    console.error("获取人员列表异常:", error);
  } finally {
    workerLoading.value = false;
  }
};


// 从表格数据构建排程队列
const fetchQueueCandidates = async () => {
  try {
    const allUnassigned: ScheduleRecord[] = [];
    let page = 1;
    const size = 500;
    while (true) {
      const res = await getScheduleList({
        pageNum: page,
        pageSize: size,
      }) as any;
      const list: ScheduleRecord[] = res?.list || [];
      allUnassigned.push(...list.filter(item => item.scheduleStatus === 'UNASSIGNED'));
      const totalCount = res?.total || 0;
      if (page * size >= totalCount) break;
      page++;
    }

    const seen = new Set<string>();
    const candidates = allUnassigned.filter(item => {
      if (seen.has(item.sn)) return false;
      seen.add(item.sn);
      return true;
    });

    const existingMap = new Map(queueList.value.map(q => [q.sn, q]));
    queueList.value = candidates.map((item, index) => {
      const existing = existingMap.get(item.sn);
      return {
        sn: item.sn,
        contractNo: item.contractNo,
        ddlAt: item.ddlAt,
        enabled: existing ? existing.enabled : true,
        priority: existing ? existing.priority : index + 1,
      };
    });
  } catch (error) {
    console.error("加载队列候选异常:", error);
  }
};


// 计算启用工件的优先级
const getEnabledPriority = (currentIndex: number) => {
  let priority = 1;
  for (let i = 0; i <= currentIndex; i++) {
    if (queueList.value[i].enabled) {
      if (i === currentIndex) return priority;
      priority++;
    }
  }
  return priority;
};

// 拖拽结束
const onDragEnd = () => {
  let priority = 1;
  queueList.value.forEach(item => {
    if (item.enabled) {
      item.priority = priority++;
    } else {
      item.priority = 0;
    }
  });
};

// 切换启用/禁用
const onToggleEnable = (item: QueueItem) => {
  let priority = 1;
  queueList.value.forEach(q => {
    if (q.enabled) {
      q.priority = priority++;
    } else {
      q.priority = 0;
    }
  });
};

// 批量关闭队列全部开关：全部置为禁用，优先级统一归 0
const disableAllQueue = () => {
  const count = enabledCount.value;
  if (count === 0) return;
  queueList.value.forEach(q => {
    q.enabled = false;
    q.priority = 0;
  });
  ElMessage.success(`已关闭 ${count} 条工件，可单独打开需要排程的条目`);
};

onMounted(() => {
  fetchTableData();
  fetchQueueCandidates();
  fetchGroups();
});

const handleGroupChange = () => {
  fetchWorkerList();
};

const handleSelectionChange = (val: any[]) => {
  selectedRows.value = val;
};

const openModal = (row: any) => {
  isBatchMode.value = false;
  activeRow.value = row;
  fetchWorkerList();
  dialogVisible.value = true;
};

const openBatchModal = () => {
  isBatchMode.value = true;
  fetchWorkerList();
  dialogVisible.value = true;
};

// 统一的无感保存分配逻辑
const selectWorker = async (workerRow: any) => {
  if (!isWorkerAvailable(workerRow)) {
    ElMessage.warning("该员工当前不在可用时段内，无法排程");
    return;
  }
  const personName = workerRow.personName || "";
  const personId = workerRow.personId || "";

  const buildUpdate = (row: any): ScheduleUpdatePayload => ({
    sn: row.sn,
    functionPersonId: personId,
    functionPersonName: personName,
    functionArea: row.functionArea || undefined,
  });

  if (isBatchMode.value) {
    const succeeded: string[] = [];
    const failed: { sn: string; reason: string }[] = [];
    for (const row of selectedRows.value) {
      try {
        await updateSchedule(buildUpdate(row));
        succeeded.push(row.sn);
      } catch (err: any) {
        failed.push({sn: row.sn, reason: err?.message || '未知错误'});
      }
    }
    if (failed.length === 0) {
      ElMessage.success(`成功为 ${succeeded.length} 台设备批量分配员工：${personName}`);
    } else {
      ElMessage.warning(
          `批量分配完成：成功 ${succeeded.length} 台，失败 ${failed.length} 台（${failed.map(f => f.sn).join('、')}）`
      );
    }
    dialogVisible.value = false;
    fetchTableData();
  } else {
    if (!activeRow.value) return;
    const row = activeRow.value;
    const oldName = row.functionPersonName;
    const oldId = row.functionPersonId;
    row.functionPersonName = personName;
    row.functionPersonId = personId;

    try {
      await updateSchedule(buildUpdate(row));
      ElMessage.success(`设备 ${row.sn} 成功分配给：${personName}`);
      dialogVisible.value = false;
    } catch (error) {
      row.functionPersonName = oldName;
      row.functionPersonId = oldId;
      ElMessage.error("分配失败，已回退数据");
    }
  }
};

// 无感删除分配
const removeEmployee = async (row: any) => {
  const oldName = row.functionPersonName;
  const oldId = row.functionPersonId;
  const oldArea = row.functionArea;
  row.functionPersonName = "";
  row.functionPersonId = "";
  row.functionArea = "";

  try {
    await updateSchedule({
      sn: row.sn,
      functionPersonId: "",
      functionPersonName: "",
      functionArea: "",
    });
    ElMessage.success("已清空该设备的人员和区域分配");
  } catch (error) {
    row.functionPersonName = oldName;
    row.functionPersonId = oldId;
    row.functionArea = oldArea;
    ElMessage.error("清空失败，已回退数据");
  }
};

// 批量清除已分配人员与区域
const handleBatchClear = async () => {
  const rows = selectedRows.value.filter((r: any) => !!r.functionPersonName);
  const skipped = selectedRows.value.length - rows.length;
  if (rows.length === 0) {
    ElMessage.warning("勾选的柜体当前都没有已分配人员");
    return;
  }
  try {
    await ElMessageBox.confirm(
        `将清除 ${rows.length} 台柜体的功能检测人员与区域${skipped > 0 ? `，另有 ${skipped} 台未分配将被跳过` : ""}，是否继续？`,
        "批量清除分配",
        {type: "warning", confirmButtonText: "清除", cancelButtonText: "取消"}
    );
  } catch {
    return;
  }
  clearing.value = true;
  const succeeded: string[] = [];
  const failed: string[] = [];
  try {
    for (const row of rows) {
      try {
        await updateSchedule({
          sn: row.sn,
          functionPersonId: "",
          functionPersonName: "",
          functionArea: "",
        });
        succeeded.push(row.sn);
      } catch {
        failed.push(row.sn);
      }
    }
  } finally {
    clearing.value = false;
  }
  if (failed.length === 0) {
    ElMessage.success(`已清除 ${succeeded.length} 台柜体的人员与区域分配`);
  } else {
    ElMessage.warning(
        `清除完成：成功 ${succeeded.length} 台，失败 ${failed.length} 台（${failed.join('、')}）`
    );
  }
  await fetchTableData();
  await fetchQueueCandidates();
};

// 无感修改区域
const handleAreaChange = async (row: any, newVal: string) => {
  try {
    await updateSchedule({
      sn: row.sn,
      functionArea: newVal,
      functionPersonId: row.functionPersonId || "",
      functionPersonName: row.functionPersonName || "",
    });
    ElMessage.success("区域更新成功");
  } catch (error) {
    ElMessage.error("区域更新失败，正在刷新数据");
    fetchTableData();
  }
};

const handleQuery = () => {
  queryParams.pageNum = 1;
  fetchTableData();
};

// 一键排程（带队列优先级）
const submitting = ref(false);

// ===== 一键排程未排明细 =====
// 后端 oneClick() 把 createRun() 的返回值丢了，成功只回 data:true，
// 逐条 diagnostics 送不到前端。所以未排原因取自 /api/fqc/schedule/list 每行的
// unassignedReasonCode / unassignedReasonDesc：
//   ASSIGNMENT_INCOMPLETE = 本轮该柜的 algo_result 行缺耐压或功能段的区域/人员
//   PENDING              = 该柜还没进入本轮排程结果（仍在 algo_pending 里）
interface RunFailureRow {
  sn: string;
  projectName: string;
  code: string;
  desc: string;
  voltage: string;
  functionStage: string;
}

const runResultVisible = ref(false);
const runSummaryText = ref("");
const runFailures = ref<RunFailureRow[]>([]);

const runReasonGroups = computed(() => {
  const map = new Map<string, number>();
  runFailures.value.forEach(f => map.set(f.desc, (map.get(f.desc) || 0) + 1));
  return [...map.entries()].map(([desc, count]) => ({desc, count}));
});

const slotText = (area?: string, person?: string) => {
  if (!area && !person) return "未分配";
  return `${area || "-"} · ${person || "-"}`;
};

const failureReason = (row: ScheduleRecord) => {
  if (row.unassignedReasonDesc) return row.unassignedReasonDesc;
  if (row.unassignedReasonCode) return row.unassignedReasonCode;
  return "后端未返回原因";
};

const buildFailures = (unassigned: ScheduleRecord[], missingSns: string[]): RunFailureRow[] => [
  ...unassigned.map(row => ({
    sn: row.sn,
    projectName: row.projectName || "",
    code: row.unassignedReasonCode || "NO_REASON",
    desc: failureReason(row),
    voltage: slotText(row.voltageArea, row.voltagePersonName),
    functionStage: slotText(row.functionArea, row.functionPersonName),
  })),
  ...missingSns.map(sn => ({
    sn,
    projectName: "",
    code: "NOT_IN_RESULT",
    desc: "排程结果列表未返回该柜",
    voltage: "未分配",
    functionStage: "未分配",
  })),
];

const handleOneClickSchedule = async () => {
  const enabledItems = queueList.value.filter(item => item.enabled);
  if (enabledItems.length === 0) {
    ElMessage.warning('没有启用的工件，无法排程');
    return;
  }
  submitting.value = true;
  const queue = enabledItems.map((item, index) => ({
    sn: item.sn,
    priority: enabledItems.length - index,
  }));
  const submittedSns = new Set(queue.map(q => q.sn));
  try {
    await oneClickScheduleWithQueue(queue);
    await fetchTableData();
    const fullPage = await getScheduleList({pageNum: 1, pageSize: 500}) as any;
    const list = (fullPage?.list || []) as ScheduleRecord[];
    const total = Number(fullPage?.total || 0);
    // 后端一次最多返回 pageSize 条；取不全时不能把"没出现在这一页"当成"没排上"
    const truncated = total > list.length;
    const rows = list.filter(r => submittedSns.has(r.sn));
    const unassigned = rows.filter(r => r.scheduleStatus === 'UNASSIGNED');
    const returnedSns = new Set(rows.map(r => r.sn));
    const failures = buildFailures(
        unassigned,
        truncated ? [] : queue.filter(q => !returnedSns.has(q.sn)).map(q => q.sn)
    );
    runSummaryText.value = `提交 ${queue.length} 条，排成 ${rows.length - unassigned.length} 条，未排上 ${failures.length} 条` +
        (truncated ? `（结果共 ${total} 条，只取了前 ${list.length} 条，未返回的柜未计入）` : "");
    runFailures.value = failures;
    if (failures.length > 0) {
      ElMessage.warning(`${runSummaryText.value}，原因见弹窗`);
      runResultVisible.value = true;
    } else {
      ElMessage.success(runSummaryText.value);
      runResultVisible.value = false;
    }
    await fetchQueueCandidates();
  } catch (error: any) {
    // 422 时后端会把逐条诊断放进 details，这里接住它，不再只留一句"排程失败"
    const serverMessage = error?.response?.data?.message || error?.message || '排程失败，请重试';
    const details: string[] = Array.isArray(error?.details) ? error.details : [];
    runFailures.value = details.map(line => {
      const at = line.indexOf('：');
      return at > 0
          ? {
            sn: line.slice(0, at).trim(),
            projectName: "",
            code: "RUN_DIAGNOSTIC",
            desc: line.slice(at + 1).trim(),
            voltage: "",
            functionStage: "",
          }
          : {sn: line, projectName: "", code: "RUN_DIAGNOSTIC", desc: serverMessage, voltage: "", functionStage: ""};
    });
    runSummaryText.value = serverMessage;
    if (runFailures.value.length > 0) {
      runResultVisible.value = true;
    } else if (!error?.handled) {
      ElMessage.error(serverMessage);
    }
  } finally {
    submitting.value = false;
  }
};

const copyRunFailures = async () => {
  const text = runFailures.value
      .map(f => `${f.sn}\t${f.code}\t${f.desc}\t耐压：${f.voltage || "-"}\t功能：${f.functionStage || "-"}`)
      .join("\n");
  try {
    await navigator.clipboard.writeText(text);
    ElMessage.success(`已复制 ${runFailures.value.length} 条明细`);
  } catch {
    ElMessage.warning('当前浏览器不允许自动复制，请手动选中表格内容');
  }
};


// ===== FAT 场次预约 =====
// 场次只分上午 / 下午两档：口径上排程看的是"落在哪个半天"，具体时刻不参与计算
// （按半天预留的逻辑后端还没接，先把场次按这个口径存下来）。
// mes_workpiece 上的 ck_mes_workpiece_1 要求 fat_begin / fat_end 同时非空且
// 结束严格大于开始，所以这里固定写成半个班的边界，只为过约束。
const FAT_MORNING = {begin: "08:00:00", end: "12:00:00", label: "上午"};
const FAT_AFTERNOON = {begin: "13:00:00", end: "17:00:00", label: "下午"};

const fatDialogVisible = ref(false);
const fatSaving = ref(false);
const fatForm = reactive({
  sn: "",
  fatRequired: true,
  date: "",
  half: "morning",
});

// 后端返回的是 OffsetDateTime（如 2026-11-21T13:30:00+08:00），取日期和半天
const fatHalfOf = (begin: string) => (Number(String(begin).slice(11, 13)) < 13 ? "上午" : "下午");

const fatLabel = (row: ScheduleRecord) => {
  if (!row.fatBegin) return "";
  return `${String(row.fatBegin).slice(0, 10)} ${fatHalfOf(row.fatBegin)}`;
};

const openFatDialog = (row: ScheduleRecord) => {
  fatForm.sn = row.sn;
  fatForm.fatRequired = row.fatRequired !== false;
  fatForm.date = row.fatBegin ? String(row.fatBegin).slice(0, 10) : "";
  fatForm.half = row.fatBegin && fatHalfOf(row.fatBegin) === "下午" ? "afternoon" : "morning";
  fatDialogVisible.value = true;
};

// clear=true 表示清空场次：begin/end 同时留空即满足 CHECK 约束，required_fat 保持原值
const submitFatBooking = async (clear: boolean) => {
  if (!clear && !fatForm.date) {
    ElMessage.warning('请先选择 FAT 日期');
    return;
  }
  fatSaving.value = true;
  try {
    // 后端的 UPDATE 是无条件覆盖六个列，先取柜体原值再改 FAT 三列
    const res = await getWorkpieceList() as any;
    const rows: WorkpieceRow[] = res?.list || [];
    const src = rows.find(r => r.sn === fatForm.sn);
    if (!src) {
      ElMessage.error('柜体不存在，未提交');
      return;
    }
    const slot = fatForm.half === "afternoon" ? FAT_AFTERNOON : FAT_MORNING;
    // 后端字段类型是 OffsetDateTime，必须带时区偏移
    const stamp = (hm: string) => `${fatForm.date}T${hm}+08:00`;
    await updateWorkpiece({
      sn: src.sn,
      contractNo: src.contractNo,
      lineNo: src.lineNo,
      projectName: src.projectName,
      productionLine: src.productionLine,
      ddlAt: src.ddlAt,
      fatRequired: clear ? src.fatRequired !== false : fatForm.fatRequired,
      fatBegin: clear ? null : stamp(slot.begin),
      fatEnd: clear ? null : stamp(slot.end),
    });
    ElMessage.success(clear ? '已清空 FAT 场次' : `FAT 已预约：${fatForm.date} ${slot.label}`);
    fatDialogVisible.value = false;
    await fetchTableData();
    await fetchQueueCandidates();
  } catch (error) {
    console.error('FAT 场次提交异常:', error);
  } finally {
    fatSaving.value = false;
  }
};

</script>

<style scoped>
.main-content {
  padding: 24px;
  background-color: #f4f6f9;
  min-height: calc(100vh - 64px);
}

.dashboard-card {
  border-radius: 8px;
  border: none;
  box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.05) !important;
  margin-bottom: 20px;
  transition: all 0.3s;
}

.dashboard-card:hover {
  box-shadow: 0 4px 16px 0 rgba(0, 0, 0, 0.1) !important;
}

.bold-label :deep(.el-form-item__label) {
  font-weight: bold;
  color: #303133;
}

.custom-input :deep(.el-input__wrapper) {
  border-radius: 20px;
  padding-left: 15px;
}

.abb-btn-danger {
  background-color: #ff0000;
  border-color: #ff0000;
  color: #fff;
  font-weight: bold;
  border-radius: 20px;
  padding: 10px 20px;
  transition: all 0.3s;
}

.abb-btn-danger:hover,
.abb-btn-danger:focus {
  background-color: #e60000;
  border-color: #e60000;
  opacity: 0.9;
  transform: translateY(-1px);
}

.abb-card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px 0;
}

.header-title {
  font-size: 18px;
  font-weight: bold;
  color: #303133;
  display: flex;
  align-items: center;
  gap: 8px;
}

.batch-btn {
  border-radius: 20px;
  font-weight: bold;
  transition: all 0.3s;
}

.batch-btn:disabled {
  opacity: 0.6;
}

.abb-table {
  border-radius: 8px;
  overflow: hidden;
}

:deep(.abb-table-header) {
  background-color: #f5f7fa !important;
  color: #606266;
  font-weight: bold;
  text-align: center;
}

:deep(.el-table__row) {
  transition: all 0.2s;
}

:deep(.el-table__row:hover > td) {
  background-color: #ecf5ff !important;
}

.expand-detail {
  padding: 15px 50px;
  background-color: #fafafa;
  border-radius: 4px;
}

.alert-box {
  margin: 5px 0;
}

.table-status-badge {
  padding: 4px 10px;
  border-radius: 12px;
  font-size: 12px;
  font-weight: bold;
}

.status-todo {
  background-color: #fef0f0;
  color: #f56c6c;
  border: 1px solid #fbc4c4;
  box-shadow: inset 0 1px 1px rgba(255, 255, 255, 0.8);
}

.status-doing {
  background-color: #fdf6ec;
  color: #e6a23c;
  border: 1px solid #f5dab1;
  box-shadow: inset 0 1px 1px rgba(255, 255, 255, 0.8);
}

.status-done {
  background-color: #f0f9eb;
  color: #67c23a;
  border: 1px solid #c2e7b0;
  box-shadow: inset 0 1px 1px rgba(255, 255, 255, 0.8);
}

.table-select :deep(.el-input__wrapper) {
  border-radius: 15px;
}

.click-input :deep(.el-input__wrapper) {
  cursor: pointer;
  border-radius: 15px;
  transition: all 0.3s;
}

.click-input :deep(.el-input__wrapper):hover {
  border-color: #ff0000;
  background-color: #fff1f1;
}

.click-input :deep(.el-input__inner) {
  cursor: pointer;
  font-weight: bold;
  color: #ff0000;
}

.employee-cell {
  display: flex;
  align-items: center;
  gap: 8px;
}

.delete-btn {
  padding: 4px;
  border-radius: 50%;
  width: 24px;
  height: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.delete-btn:hover {
  background-color: #ff4444;
  transform: scale(1.1);
}

:deep(.abb-dialog) {
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.2);
}

:deep(.abb-dialog .el-dialog__header) {
  background-color: #f5f7fa;
  margin-right: 0;
  padding: 20px 25px;
  border-bottom: 1px solid #dcdfe6;
}

:deep(.abb-dialog .el-dialog__title) {
  font-weight: bold;
  color: #303133;
  font-size: 20px;
}

.run-result-summary {
  font-size: 15px;
  font-weight: bold;
  color: #303133;
  margin-bottom: 10px;
}

.run-result-groups {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 12px;
}

.run-result-note {
  margin-top: 12px;
  color: #909399;
  font-size: 12px;
  line-height: 1.7;
}

.worker-table {
  margin: 10px 0;
}

.worker-name-btn {
  font-weight: bold;
  font-size: 14px;
  display: flex;
  align-items: center;
  gap: 4px;
}

.worker-name-btn:hover {
  text-decoration: underline;
  transform: scale(1.05);
}

.worker-name-disabled,
.worker-name-disabled:hover {
  color: #f56c6c !important;
  cursor: not-allowed;
  text-decoration: none;
  transform: none;
}

/* 组别筛选 */
.group-filter-bar {
  margin-bottom: 16px;
  display: flex;
  align-items: center;
  gap: 12px;
  background-color: #f5f7fa;
  padding: 10px 15px;
  border-radius: 8px;
}

.filter-label {
  font-size: 14px;
  font-weight: bold;
  color: #606266;
}

.worker-group-tag {
  font-size: 12px;
  color: #909399;
  margin-top: 4px;
}

.legend-bar-container {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 15px;
  padding: 10px 25px;
  background-color: #fafafa;
  border-top: 1px solid #dcdfe6;
}

.legend-title {
  font-size: 13px;
  color: #909399;
  font-weight: bold;
}

.legend-items {
  display: flex;
  align-items: center;
  gap: 18px;
  font-size: 13px;
  color: #606266;
}

.dot-base {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  display: inline-block;
  position: relative;
  top: 1px;
}

.done-solid {
  background-color: #67c23a;
  border: 1px solid #58a531;
}

.empty-solid {
  background-color: #fafafa;
  border: 1px solid #dcdfe6;
}

.drag-handle {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  min-height: 18px;
  cursor: grab;
  color: #909399;
  font-size: 14px;
  user-select: none;
}

.drag-handle:active {
  cursor: grabbing;
}

</style>
