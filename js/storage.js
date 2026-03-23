const Storage = {
    SAVE_KEYS: {
        TASKS: 'study_tasks',
        SESSIONS: 'study_sessions',
        SETTINGS: 'study_settings',
        STREAK: 'study_streak',
        NOTES: 'study_notes'
    },

    save(key, data) {
        localStorage.setItem(key, JSON.stringify(data));
    },

    load(key, defaultValue = []) {
        try {
            const data = localStorage.getItem(key);
            if (!data) return defaultValue;

            if (data.length > 1024 * 1024) {
                console.error(`Data for ${key} is too large, clearing it.`);
                localStorage.removeItem(key);
                return defaultValue;
            }

            return JSON.parse(data);
        } catch (e) {
            console.error("Storage Error:", e);
            return defaultValue;
        }
    },

    // Task Methods
    getTasks() {
        return this.load(this.SAVE_KEYS.TASKS);
    },

    saveTask(task) {
        const tasks = this.getTasks();
        tasks.unshift({
            id: Date.now(),
            text: task.text,
            subject: task.subject || 'Genel',
            duration: task.duration || 0,
            questions: task.questions || 0,
            completed: false,
            createdAt: new Date().toISOString()
        });
        this.save(this.SAVE_KEYS.TASKS, tasks);
        return tasks;
    },

    toggleTask(id) {
        const tasks = this.getTasks();
        const index = tasks.findIndex(t => t.id === id);
        if (index !== -1) {
            tasks[index].completed = !tasks[index].completed;
            this.save(this.SAVE_KEYS.TASKS, tasks);
        }
        return tasks;
    },

    // Session Methods
    getSessions() {
        return this.load(this.SAVE_KEYS.SESSIONS);
    },

    saveSession(session) {
        const sessions = this.getSessions();
        sessions.push({
            id: Date.now(),
            subject: session.subject,
            duration: session.duration,
            timestamp: new Date().toISOString()
        });
        this.save(this.SAVE_KEYS.SESSIONS, sessions);
        return sessions;
    },

    // Settings Methods
    getSettings() {
        return this.load(this.SAVE_KEYS.SETTINGS, {});
    },

    saveSettings(settings) {
        this.save(this.SAVE_KEYS.SETTINGS, settings);
    },

    getPomodoroSettings() {
        try {
            const settings = this.getSettings();
            return {
                work: parseInt(settings.work) || 25,
                break: parseInt(settings.break) || 5
            };
        } catch (e) {
            return { work: 25, break: 5 };
        }
    },

    savePomodoroSettings(work, breakTime) {
        const settings = this.getSettings();
        settings.work = parseInt(work) || 25;
        settings.break = parseInt(breakTime) || 5;
        this.saveSettings(settings);
    },

    getTheme() {
        return localStorage.getItem('study_theme') || 'default';
    },

    saveTheme(theme) {
        localStorage.setItem('study_theme', theme);
    },

    getNotes() {
        return localStorage.getItem(this.SAVE_KEYS.NOTES) || '';
    },

    saveNotes(notes) {
        localStorage.setItem(this.SAVE_KEYS.NOTES, notes);
    }
};
