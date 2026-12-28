import axios, { type AxiosRequestConfig } from "axios";
import {ElMessage} from "element-plus";

const httpRequest = axios.create({
    timeout: 50000,
    headers: {"Content-Type": "application/json;charset=utf-8"},
    withCredentials: true,
    xsrfCookieName: 'none',
    xsrfHeaderName: 'none',
});

// CSRF token 缓存
let csrfToken: string | null = null;
let csrfHeaderName = "X-XSRF-TOKEN"; // 默认 header 名

// 获取 CSRF token
async function fetchCsrfToken(): Promise<string | null> {
    if (csrfToken) return csrfToken;

    try {
        // 后端 CSRF endpoint: /api/auth/csrf
        const response = await axios.get("/api/auth/csrf");
        const data = response.data;
        // 响应格式：{ token: "xxx", headerName: "X-XSRF-TOKEN" }
        if (data?.token) {
            csrfToken = data.token;
            if (data.headerName) {
                csrfHeaderName = data.headerName;
            }
            console.log("CSRF token 获取成功，header:", csrfHeaderName);
            return csrfToken;
        }
        console.warn("CSRF token 解析失败:", data);
        return null;
    } catch (error) {
        console.warn("获取 CSRF token 失败:", error);
        return null;
    }
}

// 请求拦截器：为写操作添加 CSRF token
httpRequest.interceptors.request.use(
    async (config) => {
        // POST/PUT/DELETE 需要 CSRF token
        const method = config.method?.toLowerCase();
        if (method && ["post", "put", "delete"].includes(method)) {
            const token = await fetchCsrfToken();
            if (token) {
                config.headers[csrfHeaderName] = token;
            }
        }
        return config;
    },
    (error) => Promise.reject(error)
);

httpRequest.interceptors.response.use(
    (response) => {
        const {code, data, message, msg} = response.data;
        if (code === 200 || code === "200") {
            return data;
        }
        ElMessage.error(message || msg || "系统出错");
        const err: any = new Error(message || msg || "Business Error");
        err.details = response.data.details;
        err.handled = true; // 已经弹过提示，调用方不必重复
        return Promise.reject(err);
    },
    (error) => {
        const status = error.response?.status;
        const serverMsg = error.response?.data?.message;
        // 后端 422 的 details 里带逐条诊断（"SN：原因"），挂到 error 上给调用方展示
        const details = error.response?.data?.details;
        if (Array.isArray(details)) {
            error.details = details;
        }
        let displayMsg: string;
        if (status === 401) {
            displayMsg = "未登录或会话已过期";
        } else if (status === 403) {
            displayMsg = "权限不足或安全校验失败";
        } else if (status === 422) {
            displayMsg = serverMsg || "排程约束校验未通过";
        } else {
            displayMsg = serverMsg || error.message || "请求失败";
        }
        ElMessage.error(displayMsg);
        error.handled = true; // 已经弹过提示，调用方不必重复
        return Promise.reject(error);
    }
);


interface HttpRequest {
    <T = any>(config: AxiosRequestConfig): Promise<T>;
}

export default httpRequest as unknown as HttpRequest;
