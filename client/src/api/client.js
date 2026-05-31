// Empty = same-origin via Vite proxy (/api → Django). Required for session cookies in dev.
const API_BASE = import.meta.env.VITE_API_URL ?? "";

async function apiRequest(path, options = {}) {
    const res = await fetch(`${API_BASE}${path}`, {
        credentials: "include",
        headers: { "Content-Type": "application/json", ...options.headers },
        ...options,
    });
    let json;
    try {
        json = await res.json();
    } catch {
        throw new Error(
            res.ok
                ? "Invalid server response"
                : "Cannot reach API. Start Django on port 8000 and use npm run dev (Vite proxy)."
        );
    }
    if (!json.success) {
        const err = new Error(json.message || "Request failed");
        err.response = { data: json };
        throw err;
    }
    return json.data;
}

// Auth
export const login = (body) =>
    apiRequest("/api/auth/login/", { method: "POST", body: JSON.stringify(body) });
export const register = (body) =>
    apiRequest("/api/auth/register/", { method: "POST", body: JSON.stringify(body) });
export const logout = () => apiRequest("/api/auth/logout/", { method: "POST" });
export const getMe = () => apiRequest("/api/auth/me/");
export const getPermissions = () => apiRequest("/api/auth/permissions/");
export const getHierarchyRules = () => apiRequest("/api/users/hierarchy/");
export const assignUserRole = (userId, role) =>
    apiRequest(`/api/users/assign-role/${userId}/`, {
        method: "POST",
        body: JSON.stringify({ role }),
    });
export const getActivityLogs = () => apiRequest("/api/users/activity/");

// Users
export const getUsers = () => apiRequest("/api/users/");
export const createUser = (body) =>
    apiRequest("/api/users/create/", { method: "POST", body: JSON.stringify(body) });

// Projects
export const getProjects = (params = "") => apiRequest(`/api/projects/${params}`);
export const getProject = (id) => apiRequest(`/api/projects/${id}/`);
export const getProjectAssignees = (projectId) =>
    apiRequest(`/api/projects/${projectId}/assignees/`);
export const searchProjects = (q) => apiRequest(`/api/projects/search/?q=${encodeURIComponent(q)}`);
export const createProject = (body) =>
    apiRequest("/api/projects/create/", { method: "POST", body: JSON.stringify(body) });
export const updateProject = (id, body) =>
    apiRequest(`/api/projects/update/${id}/`, { method: "POST", body: JSON.stringify(body) });
export const deleteProject = (id) =>
    apiRequest(`/api/projects/delete/${id}/`, { method: "POST" });

// Tasks
export const getTasks = (query = "") => apiRequest(`/api/tasks/${query}`);
export const getTask = (id) => apiRequest(`/api/tasks/${id}/`);
export const getTasksByProject = (projectId) => apiRequest(`/api/tasks/project/${projectId}/`);
export const getMyTasks = (userId) => apiRequest(`/api/tasks/my/?user_id=${userId}`);
export const createTask = (body) =>
    apiRequest("/api/tasks/create/", { method: "POST", body: JSON.stringify(body) });
export const updateTask = (id, body) =>
    apiRequest(`/api/tasks/update/${id}/`, { method: "POST", body: JSON.stringify(body) });
export const updateTaskStatus = (id, status) =>
    apiRequest(`/api/tasks/status/${id}/`, {
        method: "POST",
        body: JSON.stringify({ status }),
    });
export const deleteTask = (id) =>
    apiRequest(`/api/tasks/delete/${id}/`, { method: "POST" });

// Comments
export const getComments = (taskId) => apiRequest(`/api/comments/task/${taskId}/`);
export const createComment = (body) =>
    apiRequest("/api/comments/create/", { method: "POST", body: JSON.stringify(body) });

// Dashboard
export const getDashboardStats = (userId) =>
    apiRequest(userId ? `/api/dashboard/stats/?user_id=${userId}` : "/api/dashboard/stats/");
export const getSidebarData = (userId) =>
    apiRequest(userId ? `/api/dashboard/sidebar/?user_id=${userId}` : "/api/dashboard/sidebar/");

// Project chatbot
export const getProjectChat = (projectId) =>
    apiRequest(`/api/chatbot/project/${projectId}/`);
export const sendProjectChat = (projectId, message) =>
    apiRequest(`/api/chatbot/project/${projectId}/send/`, {
        method: "POST",
        body: JSON.stringify({ message }),
    });
export const clearProjectChat = (projectId) =>
    apiRequest(`/api/chatbot/project/${projectId}/clear/`, { method: "POST" });

// RACI matrix
export const getRaciMatrix = (projectId) =>
    apiRequest(`/api/raci/project/${projectId}/`);
export const createRaciRow = (projectId, body) =>
    apiRequest(`/api/raci/project/${projectId}/rows/`, {
        method: "POST",
        body: JSON.stringify(body),
    });
export const deleteRaciRow = (projectId, rowId) =>
    apiRequest(`/api/raci/project/${projectId}/rows/${rowId}/`, { method: "POST" });
export const updateRaciRowAssignments = (projectId, rowId, body) =>
    apiRequest(`/api/raci/project/${projectId}/rows/${rowId}/assignments/`, {
        method: "POST",
        body: JSON.stringify(body),
    });
