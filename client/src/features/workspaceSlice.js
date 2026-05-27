import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { getProjects, getUsers } from "../api/client";
import { normalizeProject } from "../api/normalize";
import { assets } from "../assets/assets";

const APP_WORKSPACE_ID = "app";

const defaultWorkspace = {
    id: APP_WORKSPACE_ID,
    name: "My Projects",
    slug: "app",
    description: "Projects from your account",
    projects: [],
    members: [],
    image_url: assets.workspace_img_default,
};

const initialState = {
    workspaces: [defaultWorkspace],
    currentWorkspace: defaultWorkspace,
    loading: false,
    loaded: false,
};

/** Load projects and team users from Django API (persists across refresh). */
export const fetchWorkspaceData = createAsyncThunk(
    "workspace/fetchWorkspaceData",
    async (_, { rejectWithValue }) => {
        try {
            const [projects, users] = await Promise.all([getProjects(), getUsers()]);
            return {
                projects: projects.map((p) => normalizeProject(p)),
                members: users.map((u) => ({
                    id: `m-${u.id}`,
                    userId: u.id,
                    user: u,
                })),
            };
        } catch (err) {
            return rejectWithValue(err.message || "Failed to load projects");
        }
    }
);

const workspaceSlice = createSlice({
    name: "workspace",
    initialState,
    reducers: {
        setWorkspaces: (state, action) => {
            state.workspaces = action.payload;
        },
        setCurrentWorkspace: (state, action) => {
            const id = action.payload;
            localStorage.setItem("currentWorkspaceId", id);
            state.currentWorkspace =
                state.workspaces.find((w) => w.id === id) || state.workspaces[0];
        },
        addProject: (state, action) => {
            if (!state.currentWorkspace.projects) {
                state.currentWorkspace.projects = [];
            }
            state.currentWorkspace.projects.push(action.payload);
            state.workspaces = state.workspaces.map((w) =>
                w.id === state.currentWorkspace.id
                    ? { ...w, projects: [...state.currentWorkspace.projects] }
                    : w
            );
        },
        updateProject: (state, action) => {
            const updated = action.payload;
            state.currentWorkspace.projects = (state.currentWorkspace.projects || []).map(
                (p) => (String(p.id) === String(updated.id) ? updated : p)
            );
            state.workspaces = state.workspaces.map((w) =>
                w.id === state.currentWorkspace.id
                    ? { ...w, projects: state.currentWorkspace.projects }
                    : w
            );
        },
        addTask: (state, action) => {
            const projectId = action.payload.projectId;

            state.currentWorkspace.projects = (state.currentWorkspace.projects || []).map(
                (p) => {
                    if (String(p.id) === String(projectId)) {
                        if (!p.tasks) p.tasks = [];
                        p.tasks.push(action.payload);
                    }
                    return p;
                }
            );

            state.workspaces = state.workspaces.map((w) =>
                w.id === state.currentWorkspace.id
                    ? {
                          ...w,
                          projects: w.projects.map((p) =>
                              String(p.id) === String(projectId)
                                  ? { ...p, tasks: (p.tasks || []).concat(action.payload) }
                                  : p
                          ),
                      }
                    : w
            );
        },
        updateTask: (state, action) => {
            const projectId = action.payload.projectId;
            state.currentWorkspace.projects = (state.currentWorkspace.projects || []).map(
                (p) => {
                    if (String(p.id) === projectId) {
                        p.tasks = (p.tasks || []).map((t) =>
                            t.id === action.payload.id ? action.payload : t
                        );
                    }
                    return p;
                }
            );
            state.workspaces = state.workspaces.map((w) =>
                w.id === state.currentWorkspace.id
                    ? {
                          ...w,
                          projects: w.projects.map((p) =>
                              String(p.id) === String(projectId)
                                  ? {
                                        ...p,
                                        tasks: p.tasks.map((t) =>
                                            t.id === action.payload.id
                                                ? action.payload
                                                : t
                                        ),
                                    }
                                  : p
                          ),
                      }
                    : w
            );
        },
        deleteTask: (state, action) => {
            const ids = action.payload;
            state.currentWorkspace.projects = (state.currentWorkspace.projects || []).map(
                (p) => {
                    p.tasks = (p.tasks || []).filter((t) => !ids.includes(t.id));
                    return p;
                }
            );
            state.workspaces = state.workspaces.map((w) =>
                w.id === state.currentWorkspace.id
                    ? {
                          ...w,
                          projects: w.projects.map((p) => ({
                              ...p,
                              tasks: (p.tasks || []).filter((t) => !ids.includes(t.id)),
                          })),
                      }
                    : w
            );
        },
    },
    extraReducers: (builder) => {
        builder
            .addCase(fetchWorkspaceData.pending, (state) => {
                state.loading = true;
            })
            .addCase(fetchWorkspaceData.fulfilled, (state, action) => {
                const { projects, members } = action.payload;
                state.loading = false;
                state.loaded = true;
                state.currentWorkspace = {
                    ...state.currentWorkspace,
                    projects,
                    members,
                };
                state.workspaces = state.workspaces.map((w) =>
                    w.id === APP_WORKSPACE_ID
                        ? { ...w, projects, members }
                        : w
                );
            })
            .addCase(fetchWorkspaceData.rejected, (state) => {
                state.loading = false;
                state.loaded = true;
                state.currentWorkspace.projects = [];
            });
    },
});

export const {
    setWorkspaces,
    setCurrentWorkspace,
    addProject,
    updateProject,
    addTask,
    updateTask,
    deleteTask,
} = workspaceSlice.actions;
export default workspaceSlice.reducer;
