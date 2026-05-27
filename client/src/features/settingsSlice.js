import { createSlice } from "@reduxjs/toolkit";

const STORAGE_KEY = "pm_app_settings";

const defaults = {
    emailNotifications: true,
    taskReminders: true,
    compactTables: false,
    defaultHome: "dashboard",
};

function readStored() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return { ...defaults };
        return { ...defaults, ...JSON.parse(raw) };
    } catch {
        return { ...defaults };
    }
}

function persist(state) {
    const { emailNotifications, taskReminders, compactTables, defaultHome } = state;
    localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ emailNotifications, taskReminders, compactTables, defaultHome })
    );
}

const settingsSlice = createSlice({
    name: "settings",
    initialState: readStored(),
    reducers: {
        loadSettings: (state) => {
            Object.assign(state, readStored());
        },
        setEmailNotifications: (state, action) => {
            state.emailNotifications = action.payload;
            persist(state);
        },
        setTaskReminders: (state, action) => {
            state.taskReminders = action.payload;
            persist(state);
        },
        setCompactTables: (state, action) => {
            state.compactTables = action.payload;
            persist(state);
        },
        setDefaultHome: (state, action) => {
            state.defaultHome = action.payload;
            persist(state);
        },
        resetSettings: (state) => {
            Object.assign(state, defaults);
            persist(state);
        },
    },
});

export const {
    loadSettings,
    setEmailNotifications,
    setTaskReminders,
    setCompactTables,
    setDefaultHome,
    resetSettings,
} = settingsSlice.actions;

export default settingsSlice.reducer;
