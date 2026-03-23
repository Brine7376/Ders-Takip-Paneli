const App = {
    currentView: 'dashboard',
    charts: {
        mini: null,
        full: null,
        category: null
    },
    period: 'week',
    filter: 'all',
    searchTerm: '',

    init() {
        this.cacheDOM();
        this.bindEvents();
        this.renderTasks();
        this.initCharts();
        this.updateGreeting();
        this.startClock();

        // Initialize Pomodoro
        if (window.Pomodoro) {
            window.Pomodoro.init();
        }

        // Request notification permission
        if ("Notification" in window && Notification.permission !== "denied") {
            Notification.requestPermission();
        }

        // Initialize Theme
        const savedTheme = Storage.getTheme();
        this.applyTheme(savedTheme);

        // Initialize Notebook
        this.initNotes();

        window.App = this;
    },

    cacheDOM() {
        this.views = document.querySelectorAll('.view');
        this.navLinks = document.querySelectorAll('.nav-link');
        this.pageTitle = document.getElementById('page-title');
        this.clockEl = document.getElementById('clock');
        this.greeting = document.getElementById('greeting');
        this.streakCount = document.getElementById('streak-count');
        this.headerScore = document.getElementById('header-score');
        this.dashboardTaskList = document.getElementById('dashboard-task-list');
        this.mainTaskList = document.getElementById('main-task-list');
        this.settingsModal = document.getElementById('settings-modal');
        this.notebookArea = document.getElementById('notebook-area');
        this.notesStatus = document.getElementById('notes-status');
        this.workInput = document.getElementById('setting-work-time');
        this.breakInput = document.getElementById('setting-break-time');
    },

    bindEvents() {
        if (this.notebookArea) {
            this.notebookArea.addEventListener('input', () => this.handleNotesInput());
        }
    },

    startClock() {
        const update = () => {
            const now = new Date();
            this.clockEl.textContent = now.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) +
                ' — ' + now.toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'short' });
        };
        setInterval(update, 1000);
        update();
    },

    updateGreeting() {
        const hour = new Date().getHours();
        let text = 'Merhaba! 👋';
        if (hour < 12) text = 'Günaydın! ☀️';
        else if (hour < 18) text = 'İyi günler! 🌤️';
        else text = 'İyi akşamlar! 🌙';
        if (this.greeting) this.greeting.textContent = text;
    },

    switchView(viewId) {
        this.currentView = viewId;

        // Update Nav
        this.navLinks.forEach(link => {
            if (link.id === `nav-${viewId}`) link.classList.add('active');
            else link.classList.remove('active');
        });

        // Update Title
        const titles = {
            'dashboard': 'Panel',
            'tasks': 'Görevler',
            'pomodoro': 'Pomodoro',
            'notes': 'Notlarım',
            'stats': 'İstatistikler'
        };
        this.pageTitle.textContent = titles[viewId] || 'Panel';

        // Switch Views with transition
        this.views.forEach(view => {
            view.classList.add('hidden');
            view.classList.remove('animate-fade-in');
        });

        const target = document.getElementById(`${viewId}-view`);
        if (target) {
            target.classList.remove('hidden');
            target.classList.add('animate-fade-in');
        }

        // Specific re-renders
        if (viewId === 'dashboard' || viewId === 'tasks') this.renderTasks();
        if (viewId === 'stats') this.updateCharts();
    },

    handleSearch(query) {
        this.searchTerm = query.toLowerCase().trim();
        this.renderTasks();
    },

    renderTasks() {
        const tasks = Storage.getTasks();

        // Dashboard Mini List
        if (this.dashboardTaskList) {
            const miniTasks = tasks.filter(t => !t.completed).slice(0, 3);
            if (miniTasks.length === 0) {
                this.dashboardTaskList.innerHTML = '<div class="text-slate-500 text-sm text-center py-4">Bekleyen görev yok.</div>';
            } else {
                this.dashboardTaskList.innerHTML = miniTasks.map(t => this.generateTaskHTML(t, 'mini')).join('');
            }
        }

        // Main Tasks View
        if (this.mainTaskList) {
            let filtered = tasks;

            // Apply Status Filter
            if (this.filter === 'pending') filtered = tasks.filter(t => !t.completed);
            else if (this.filter === 'completed') filtered = tasks.filter(t => t.completed);

            // Apply Search Term
            if (this.searchTerm) {
                filtered = filtered.filter(t => t.text.toLowerCase().includes(this.searchTerm) ||
                    t.subject.toLowerCase().includes(this.searchTerm));
            }

            if (filtered.length === 0) {
                this.mainTaskList.innerHTML = '<div class="col-span-full py-10 text-center text-slate-500">Gösterilecek görev yok.</div>';
            } else {
                this.mainTaskList.innerHTML = filtered.map(t => this.generateTaskHTML(t, 'full')).join('');
            }
        }

        this.updateTaskProgress();
    },

    generateTaskHTML(task, type) {
        const colorClass = this.getSubjectColor(task.subject);
        const isComp = task.completed;

        if (type === 'mini') {
            return `
                <div class="glass-panel p-4 rounded-xl flex items-center justify-between border-l-2 border-l-${colorClass}-500 hover:bg-white/5 transition-all">
                    <div class="flex items-center gap-3">
                        <div class="size-2 rounded-full bg-${colorClass}-500"></div>
                        <span class="text-sm font-medium">${task.text}</span>
                    </div>
                    <span class="text-[10px] font-bold text-slate-500 uppercase">${task.subject}</span>
                </div>
            `;
        }

        return `
            <div class="glass-panel p-5 rounded-2xl flex flex-col border-l-4 border-l-${colorClass}-500 group animate-fade-in gap-4">
                <div class="flex items-center justify-between">
                    <div class="flex items-center gap-4">
                        <div class="relative flex items-center justify-center">
                            <input type="checkbox" ${isComp ? 'checked' : ''} onclick="App.toggleTask(${task.id})" 
                                   class="size-6 rounded-lg bg-transparent border-2 border-${colorClass}-500/50 checked:bg-${colorClass}-500 transition-all cursor-pointer appearance-none"/>
                            <span class="material-symbols-outlined absolute text-white ${isComp ? 'scale-100' : 'scale-0'} transition-transform text-sm pointer-events-none">check</span>
                        </div>
                        <div>
                            <h4 class="font-bold ${isComp ? 'line-through text-slate-500' : 'text-white'}">${task.text}</h4>
                            <span class="text-xs text-slate-500 font-medium">${task.subject}</span>
                        </div>
                    </div>
                    <button onclick="App.deleteTask(${task.id})" class="size-10 rounded-xl bg-white/5 hover:bg-accent/10 text-slate-500 hover:text-accent transition-all flex items-center justify-center">
                        <span class="material-symbols-outlined text-lg">delete</span>
                    </button>
                </div>
                
                ${(!isComp && (task.duration || task.questions)) ? `
                <div class="flex flex-wrap gap-2 pt-2 border-t border-white/5">
                    ${task.duration ? `
                    <span class="flex items-center gap-1.5 text-[10px] font-bold text-slate-400 bg-white/5 px-2.5 py-1 rounded-lg border border-white/10 uppercase tracking-tight">
                        <span class="material-symbols-outlined text-sm">schedule</span> ${task.duration} Saat
                    </span>` : ''}
                    ${task.questions ? `
                    <span class="flex items-center gap-1.5 text-[10px] font-bold text-slate-400 bg-white/5 px-2.5 py-1 rounded-lg border border-white/10 uppercase tracking-tight">
                        <span class="material-symbols-outlined text-sm">quiz</span> ${task.questions} Soru
                    </span>` : ''}
                </div>` : ''}
            </div>
        `;
    },

    getSubjectColor(subject) {
        const colors = {
            'Matematik': 'secondary',
            'Türkçe': 'primary',
            'Fen Bilimleri': 'emerald',
            'Sosyal Bilgiler': 'orange',
            'Yabancı Dil': 'accent',
            'Genel': 'slate'
        };
        return colors[subject] || 'primary';
    },

    addTask() {
        const input = document.getElementById('new-task-input');
        const subjectEl = document.getElementById('new-task-subject');
        const durationEl = document.getElementById('new-task-duration');
        const questionsEl = document.getElementById('new-task-questions');

        const text = input.value.trim();
        const subject = subjectEl.value;
        const duration = parseFloat(durationEl.value) || 0;
        const questions = parseInt(questionsEl.value) || 0;

        if (text) {
            Storage.saveTask({ text, subject, duration, questions });
            input.value = '';
            durationEl.value = '';
            questionsEl.value = '';
            this.renderTasks();

            if (typeof confetti === 'function') {
                confetti({
                    particleCount: 50,
                    spread: 60,
                    origin: { y: 0.8 },
                    colors: ['#8c2bee', '#3b82f6']
                });
            }
        }
    },

    toggleTask(id) {
        Storage.toggleTask(id);
        this.renderTasks();

        // If completed just now
        const task = Storage.getTasks().find(t => t.id === id);
        if (task && task.completed && typeof confetti === 'function') {
            confetti({
                particleCount: 80,
                spread: 70,
                origin: { y: 0.6 }
            });
        }
    },

    deleteTask(id) {
        const tasks = Storage.getTasks().filter(t => t.id !== id);
        Storage.save(Storage.SAVE_KEYS.TASKS, tasks);
        this.renderTasks();
    },

    setFilter(filter, btn) {
        this.filter = filter;
        document.querySelectorAll('.filter-btn').forEach(b => {
            b.classList.remove('bg-primary', 'text-white');
            b.classList.add('text-slate-400');
        });
        btn.classList.add('bg-primary', 'text-white');
        btn.classList.remove('text-slate-400');
        this.renderTasks();
    },

    updateTaskProgress() {
        const tasks = Storage.getTasks();
        const total = tasks.length;
        const completed = tasks.filter(t => t.completed).length;
        const percent = total > 0 ? Math.round((completed / total) * 100) : 0;

        if (this.headerScore) this.headerScore.textContent = (completed * 10) + (Storage.getSessions().length * 25);

        const dashboardPercent = document.getElementById('dashboard-completed-percent');
        const progressIndicator = document.getElementById('progress-indicator');

        if (dashboardPercent) dashboardPercent.textContent = `${percent}%`;
        if (progressIndicator) {
            progressIndicator.style.clipPath = `inset(${100 - percent}% 0 0 0)`;
        }
    },

    onSessionComplete(duration) {
        Storage.saveSession({ subject: 'Genel', duration });
        this.updateCharts();
        this.updateTaskProgress();
    },

    initCharts() {
        const miniCtx = document.getElementById('miniChart');
        const fullCtx = document.getElementById('statsFullChart');
        const catCtx = document.getElementById('categoryChart');

        if (!miniCtx) return;

        const sessions = Storage.getSessions();
        const { labels, data } = this.processChartData(sessions);

        const barConfig = {
            type: 'bar',
            data: {
                labels: labels,
                datasets: [{
                    label: 'Dakika',
                    data: data,
                    backgroundColor: 'rgba(var(--primary-rgb), 0.5)',
                    borderColor: 'var(--primary)',
                    borderWidth: 1,
                    borderRadius: 8
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    y: { beginAtZero: true, grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#64748b' } },
                    x: { grid: { display: false }, ticks: { color: '#64748b' } }
                },
                plugins: { legend: { display: false } }
            }
        };

        this.charts.mini = new Chart(miniCtx, barConfig);
        if (fullCtx) {
            this.charts.full = new Chart(fullCtx, JSON.parse(JSON.stringify(barConfig)));
        }

        if (catCtx) {
            const catData = this.processCategoryData();
            this.charts.category = new Chart(catCtx, {
                type: 'doughnut',
                data: {
                    labels: catData.labels,
                    datasets: [{
                        data: catData.data,
                        backgroundColor: [
                            '#8c2bee', '#3b82f6', '#10b981', '#f97316', '#f43f5e', '#64748b'
                        ],
                        borderWidth: 0,
                        hoverOffset: 10
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: { position: 'bottom', labels: { color: '#64748b', font: { family: 'Space Grotesk' } } }
                    },
                    cutout: '70%'
                }
            });
        }

        this.updateStatsSummary();
    },

    processCategoryData() {
        const tasks = Storage.getTasks().filter(t => t.completed);
        const counts = {};
        tasks.forEach(t => {
            counts[t.subject] = (counts[t.subject] || 0) + 1;
        });

        const labels = Object.keys(counts);
        const data = Object.values(counts);

        if (labels.length === 0) return { labels: ['Veri Yok'], data: [1] };
        return { labels, data };
    },

    processChartData(sessions) {
        const now = new Date();
        let labels = [];
        let data = [];

        if (this.period === 'day') {
            labels = Array.from({ length: 24 }, (_, i) => `${i}:00`);
            data = Array(24).fill(0);
            sessions.forEach(s => {
                const date = new Date(s.timestamp);
                if (date.toDateString() === now.toDateString()) {
                    data[date.getHours()] += s.duration;
                }
            });
        } else if (this.period === 'week') {
            labels = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];
            data = Array(7).fill(0);
            sessions.forEach(s => {
                const date = new Date(s.timestamp);
                const diff = (now - date) / (1000 * 60 * 60 * 24);
                if (diff < 7) {
                    const dayIndex = (date.getDay() + 6) % 7;
                    data[dayIndex] += s.duration;
                }
            });
        } else if (this.period === 'year') {
            labels = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];
            data = Array(12).fill(0);
            sessions.forEach(s => {
                const date = new Date(s.timestamp);
                if (date.getFullYear() === now.getFullYear()) {
                    data[date.getMonth()] += s.duration;
                }
            });
        }

        return { labels, data };
    },

    updateCharts() {
        const sessions = Storage.getSessions();
        const { labels, data } = this.processChartData(sessions);

        if (this.charts.mini) {
            this.charts.mini.data.labels = labels;
            this.charts.mini.data.datasets[0].data = data;
            this.charts.mini.update();
        }
        if (this.charts.full) {
            this.charts.full.data.labels = labels;
            this.charts.full.data.datasets[0].data = data;
            this.charts.full.update();
        }
        if (this.charts.category) {
            const catData = this.processCategoryData();
            this.charts.category.data.labels = catData.labels;
            this.charts.category.data.datasets[0].data = catData.data;
            this.charts.category.update();
        }
        this.updateStatsSummary();
    },

    setChartPeriod(period, btn) {
        this.period = period;
        document.querySelectorAll('.chart-period-btn').forEach(b => {
            b.classList.remove('bg-primary', 'text-white');
            b.classList.add('text-slate-400');
        });
        btn.classList.add('bg-primary', 'text-white');
        btn.classList.remove('text-slate-400');
        this.updateCharts();
    },

    updateStatsSummary() {
        const sessions = Storage.getSessions();
        const totalMinutes = sessions.reduce((sum, s) => sum + s.duration, 0);
        const totalSessions = sessions.length;

        const uniqueDays = new Set(sessions.map(s => new Date(s.timestamp).toDateString())).size;
        const dailyAverage = uniqueDays > 0 ? Math.round(totalMinutes / uniqueDays) : 0;

        const studyScore = Math.floor(totalMinutes * 1.5 + totalSessions * 10);

        const elements = {
            'total-study-time': `${totalMinutes} dk`,
            'daily-average': `${dailyAverage} dk`,
            'total-sessions': totalSessions,
            'study-score': studyScore
        };

        for (const [id, value] of Object.entries(elements)) {
            const el = document.getElementById(id);
            if (el) el.textContent = value;
        }
    },
    // Settings
    showSettings() {
        if (this.settingsModal) {
            this.settingsModal.classList.remove('hidden');

            // Set active theme swatch
            const activeTheme = Storage.getTheme();
            const swatches = document.querySelectorAll('.theme-swatch');
            swatches.forEach(s => {
                s.classList.remove('active');
                if (s.getAttribute('onclick').includes(`'${activeTheme}'`)) {
                    s.classList.add('active');
                }
            });

            // Load Pomodoro Settings
            const pomodoroSettings = Storage.getPomodoroSettings();
            if (this.workInput) this.workInput.value = pomodoroSettings.work;
            if (this.breakInput) this.breakInput.value = pomodoroSettings.break;
        }
    },

    saveAndCloseSettings() {
        const workInput = document.getElementById('setting-work-time');
        const breakInput = document.getElementById('setting-break-time');

        if (workInput && breakInput) {
            const workVal = parseInt(workInput.value) || 25;
            const breakVal = parseInt(breakInput.value) || 5;

            Storage.savePomodoroSettings(workVal, breakVal);

            if (window.Pomodoro) {
                window.Pomodoro.refreshSettings();
            }

            // Visual feedback
            const saveBtn = event?.currentTarget;
            if (saveBtn) {
                const originalContent = saveBtn.innerHTML;
                saveBtn.innerHTML = '<span class="material-symbols-outlined">check_circle</span> Uygulandı!';
                saveBtn.classList.replace('btn-gradient', 'bg-emerald-500');

                setTimeout(() => {
                    saveBtn.innerHTML = originalContent;
                    saveBtn.classList.replace('bg-emerald-500', 'btn-gradient');
                    if (this.settingsModal) this.settingsModal.classList.add('hidden');
                }, 800);
            } else {
                if (this.settingsModal) this.settingsModal.classList.add('hidden');
            }
        } else {
            if (this.settingsModal) this.settingsModal.classList.add('hidden');
        }
    },

    setTheme(theme, btn) {
        Storage.saveTheme(theme);
        this.applyTheme(theme);

        // Update UI
        document.querySelectorAll('.theme-swatch').forEach(s => s.classList.remove('active'));
        if (btn) btn.classList.add('active');
    },

    applyTheme(theme) {
        const body = document.body;
        // Remove all theme classes
        body.classList.forEach(cls => {
            if (cls.startsWith('theme-')) body.classList.remove(cls);
        });

        if (theme !== 'default') {
            body.classList.add(`theme-${theme}`);
        }
    },

    // Notebook Logic
    initNotes() {
        if (this.notebookArea) {
            this.notebookArea.value = Storage.getNotes();
        }
    },

    handleNotesInput() {
        if (this.notesStatus) {
            this.notesStatus.innerHTML = '<span class="size-1.5 rounded-full bg-orange-400 animate-pulse"></span> Yazılıyor...';
            this.notesStatus.classList.replace('text-emerald-500', 'text-orange-400');
            this.notesStatus.classList.replace('border-emerald-500/20', 'border-orange-400/20');
            this.notesStatus.classList.replace('bg-emerald-500/10', 'bg-orange-400/10');
        }

        clearTimeout(this.saveTimeout);
        this.saveTimeout = setTimeout(() => {
            Storage.saveNotes(this.notebookArea.value);
            if (this.notesStatus) {
                this.notesStatus.innerHTML = '<span class="size-1.5 rounded-full bg-emerald-500"></span> Kaydedildi';
                this.notesStatus.classList.replace('text-orange-400', 'text-emerald-500');
                this.notesStatus.classList.replace('border-orange-400/20', 'border-emerald-500/20');
                this.notesStatus.classList.replace('bg-orange-400/10', 'bg-emerald-500/10');
            }
        }, 1000);
    },

    clearNotes() {
        if (confirm('Tüm notları silmek istediğine emin misin?')) {
            if (this.notebookArea) {
                this.notebookArea.value = '';
                Storage.saveNotes('');
            }
        }
    }
};

document.addEventListener('DOMContentLoaded', () => App.init());
