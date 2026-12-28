import request from "@/utils/request";

/* ==========================================================
   排程看板 API (严格对齐 api.json)
========================================================== */

// 1. 排程列表查询参数
export interface ScheduleQuery {
    pageNum?: number;
    pageSize?: number;
    sn?: string;
    contractNo?: string;
    productionLine?: string;
    currentStage?: string;
    fatRequired?: boolean;
    ddlAtStart?: string;
    ddlAtEnd?: string;
    planDate?: string;
}


// 2. 排程记录（05_排程结果_前端 + 01_订单柜体表关联字段）
export interface ScheduleRecord {
    // 来自 05_排程结果_前端
    sn: string;
    projectName: string;
    productType?: string;
    ddlAt?: string;
    ddlHint?: string;
    scheduleStatus: string;       // FROZEN / PLANNED / PLANNED_WITH_FROZEN_TASK / UNASSIGNED
    voltageArea?: string;
    voltagePersonId?: string;
    voltagePersonName?: string;
    voltageStart?: string;
    voltageEnd?: string;
    functionArea?: string;
    functionPersonId?: string;
    functionPersonName?: string;
    functionStart?: string;
    functionEnd?: string;
    unassignedReasonCode?: string;
    unassignedReasonDesc?: string;
    isFrozen?: boolean;
    generatedAt?: string;
    // 来自 01_订单柜体表
    contractNo?: string;
    productionLine?: string;
    currentStage?: string;
    fatRequired?: boolean;
    fatBegin?: string;
    fatEnd?: string;
    voltageStdMinutes?: number;
    functionStdMinutes?: number;
    status?: string;              // NORMAL / ABNORMAL_HOLD / RETEST_PENDING / DONE
    abnormalType?: string;

    [key: string]: any;
}

// 3. 分页响应
export interface PageResult<T> {
    total: number;
    list: T[];
}

// 4. 修改排程请求（单条更新）
export interface ScheduleUpdatePayload {
    sn: string;
    voltageArea?: string;
    voltagePersonId?: string;
    voltagePersonName?: string;
    voltageStart?: string;
    voltageEnd?: string;
    functionArea?: string;
    functionPersonId?: string;
    functionPersonName?: string;
    functionStart?: string;
    functionEnd?: string;
}

/* ==========================================================
   排程数据看板 API（新增接口，后端待实现，契约见项目根目录
   《排程数据看板_后端接口对接.md》）
========================================================== */

// 单日排程统计
export interface DailyScheduleStats {
    date: string;        // YYYY-MM-DD
    voltage: number;     // 耐压任务数
    function: number;    // 功能检测任务数
    fat: number;         // FAT 任务数
    total: number;       // 三项合计
    cabinets: number;    // 当日涉及柜体数（按 SN 去重）
    late: number;        // 延期任务数（任务结束时间晚于 ddlAt）
    frozen: number;      // 已冻结任务数
}

// 日期范围汇总
export interface ScheduleRangeSummary {
    total: number;
    voltage: number;
    function: number;
    fat: number;
    cabinets: number;            // 范围内涉及柜体数（按 SN 去重）
    late: number;
    frozen: number;
    abnormalCabinets: number;    // 异常柜体数（按 SN 去重）
}

// 每日排程统计响应
export interface DailyScheduleStatsResult {
    startDate: string;           // 查询开始日期 YYYY-MM-DD
    endDate: string;             // 查询结束日期 YYYY-MM-DD
    days: DailyScheduleStats[];  // 覆盖范围内每一天，按日期升序
    summary: ScheduleRangeSummary;
}

export interface DailyScheduleStatsQuery {
    startDate: string;           // YYYY-MM-DD
    endDate: string;             // YYYY-MM-DD，需 >= startDate
}

// 获取每日排程统计 GET /api/fqc/schedule/daily-stats
export function getDailyScheduleStats(params: DailyScheduleStatsQuery) {
    return request<DailyScheduleStatsResult>({
        url: "/api/fqc/schedule/daily-stats",
        method: "get",
        params: params,
    });
}

/* ==========================================================
   接口请求函数
========================================================== */

// 获取排程列表 GET /api/fqc/schedule/list
export function getScheduleList(params: ScheduleQuery) {
    return request<PageResult<ScheduleRecord>>({
        url: "/api/fqc/schedule/list",
        method: "get",
        params: params,
    });
}

// 一键排程 POST /api/fqc/schedule/one-click
export function oneClickSchedule() {
    return request<boolean>({
        url: "/api/fqc/schedule/one-click",
        method: "post",
    });
}

// 修改排程分配 PUT /api/fqc/schedule/update
export function updateSchedule(data: ScheduleUpdatePayload) {
    return request<boolean>({
        url: "/api/fqc/schedule/update",
        method: "put",
        data: data,
    });
}

// 排程队列项
export interface ScheduleQueueItem {
    sn: string;
    priority: number;
}

// 一键排程汇总（后端 SchedulingSummary）
export interface SchedulingSummary {
    taskCount?: number;
    scheduledCount?: number;
    unscheduledCount?: number;
    lateCount?: number;
    resourceCount?: number;
    makespanMinutes?: number;
}

// 一键排程运行结果（后端 SchedulingRunResponse）。
// 后端 FrontendQueryController.oneClick() 调 createRun() 后把这个对象丢掉了，
// 成功响应只回 data: true，所以 diagnostics 前端目前拿不到；
// 逐条原因改从 /api/fqc/schedule/list 的 unassignedReasonCode/Desc 取。
export interface SchedulingRunResponse {
    runId?: string;
    status?: string;
    resultStatus?: string;
    summary?: SchedulingSummary;
    /** 逐条诊断，格式为 "SN：原因" */
    diagnostics?: string[];
    [key: string]: any;
}

// 一键排程（带队列参数）——后端成功时 data 固定为 true
export function oneClickScheduleWithQueue(queue: ScheduleQueueItem[]) {
    return request<boolean>({
        url: "/api/fqc/schedule/one-click",
        method: "post",
        data: {queue},
    });
}

// 柜体列表项（后端 WorkpieceRow）——含 ScheduleRow 不返回的 lineNo
export interface WorkpieceRow {
    id: number;
    sn: string;
    contractNo?: string;
    lineNo?: string;
    projectName?: string;
    productionLine?: string;
    currentStage?: string;
    readyTime?: string;
    ddlAt?: string;
    fatRequired?: boolean;
    fatBegin?: string;
    fatEnd?: string;

    [key: string]: any;
}

// 柜体字段更新（后端 WorkpieceUpdate）。
// 后端把 contract_no / line_no / project_name / required_fat / fat_begin / fat_end
// 六个列无条件覆盖，所以除 FAT 三项外必须把整行原值回传，否则会被写成 NULL。
export interface WorkpieceUpdatePayload {
    sn: string;
    contractNo?: string;
    lineNo?: string;
    projectName?: string;
    productionLine?: string;
    ddlAt?: string;
    fatRequired: boolean;
    fatBegin?: string | null;
    fatEnd?: string | null;
}

// 获取柜体列表 GET /api/fqc/workpiece/list（后端不接查询参数，一次返回全部）
export function getWorkpieceList() {
    return request<{ list: WorkpieceRow[] }>({
        url: "/api/fqc/workpiece/list",
        method: "get",
    });
}

// 修改柜体字段，FAT 场次预约走这里 PUT /api/fqc/workpiece/update
export function updateWorkpiece(data: WorkpieceUpdatePayload) {
    return request<boolean>({
        url: "/api/fqc/workpiece/update",
        method: "put",
        data: data,
    });
}