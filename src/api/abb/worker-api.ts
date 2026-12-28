import request from "@/utils/request";

/* ==========================================================
   人员管理 API (严格对齐 api.json)
========================================================== */

// 1. 人员数据对象（02_人员表）
export interface Person {
    personId: string;
    personName: string;
    shiftCode?: string;
    availableFrom?: string;
    availableTo?: string;
    skillVoltage?: boolean;
    skillFunction?: boolean;
    skillFat?: boolean;
    fixedGroup?: string;
    fatLocked?: boolean;
    workloadMinutes?: number;

    [key: string]: any;
}

// 2. 人员分页查询参数
export interface PersonnelQuery {
    pageNum?: number;
    pageSize?: number;
    personName?: string;
    fixedGroup?: string;
    shiftCode?: string;
}

// 3. 新增人员请求
export interface AddPersonPayload {
    personId: string;
    personName: string;
    shiftCode?: string;
    skillVoltage?: boolean;
    skillFunction?: boolean;
    skillFat?: boolean;
    skillVoltageCode?: number;
    skillFunctionCode?: number;
    skillFatCode?: number;
    fixedGroup?: string;
    bizDate?: string;
    availableFrom?: string;
    availableTo?: string;
}

// 4. 更新考勤请求
export interface AttendanceUpdatePayload {
    personId: string;
    availableFrom?: string;
    availableTo?: string;
}

// 5. 分页响应
export interface PageResult<T> {
    total: number;
    list: T[];
}

/* ==========================================================
   接口请求函数
========================================================== */

// 获取人员列表 GET /api/fqc/personnel/list
export function getPersonnelList(params: PersonnelQuery) {
    return request<PageResult<Person>>({
        url: "/api/fqc/personnel/list",
        method: "get",
        params: params,
    });
}

// 新增人员 POST /api/fqc/personnel/add
export function addPersonnel(data: AddPersonPayload) {
    return request<boolean>({
        url: "/api/fqc/personnel/add",
        method: "post",
        data: data,
    });
}

// 更新人员可用时间 PUT /api/fqc/personnel/attendance
export function updateAttendance(data: AttendanceUpdatePayload) {
    return request<boolean>({
        url: "/api/fqc/personnel/attendance",
        method: "put",
        data: data,
    });
}

// 获取班组列表 GET /api/fqc/personnel/groups
export function getPersonnelGroups() {
    return request<PageResult<{ fixedGroup: string }>>({
        url: "/api/fqc/personnel/groups",
        method: "get",
    });
}

