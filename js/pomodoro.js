const Pomodoro = {
    timer: null,
    timeLeft: 25 * 60,
    isRunning: false,
    mode: 'work', // work, short-break, long-break
    sessionsCompleted: 0,
    workSecondsElapsed: 0,

    init() {
        this.refreshSettings();
        this.updateDisplay();
    },

    refreshSettings() {
        const settings = Storage.getPomodoroSettings();
        console.log('Pomodoro Settings Refreshed:', settings);

        // Update timeLeft if not running to reflect new settings immediately
        if (!this.isRunning) {
            this.timeLeft = (this.mode === 'work' ? settings.work : settings.break) * 60;
            this.updateDisplay();
            this.updateButtonStates();
        }
    },

    updateButtonStates() {
        const toggleBtns = document.querySelectorAll('.timer-toggle-btn');
        const settings = Storage.getPomodoroSettings();
        toggleBtns.forEach(btn => {
            const btnText = btn.querySelector('.btn-text') || btn;
            const icon = btn.querySelector('.material-symbols-outlined') || btn.querySelector('i');

            if (this.isRunning) {
                if (btnText) btnText.textContent = 'Duraklat';
                if (icon) icon.textContent = 'pause_circle';
                btn.classList.replace('btn-gradient', 'bg-white/5');
            } else {
                const isInitial = this.timeLeft === (this.mode === 'work' ? settings.work * 60 : settings.break * 60);
                if (btnText) btnText.textContent = isInitial ? 'Başlat' : 'Devam Et';
                if (icon) icon.textContent = 'play_circle';
                btn.classList.replace('bg-white/5', 'btn-gradient');
            }
        });
    },

    toggle() {
        if (this.isRunning) {
            this.pause();
        } else {
            this.start();
        }
    },

    start() {
        if (this.isRunning) return;
        this.isRunning = true;
        this.updateButtonStates();

        if (this.timer) clearInterval(this.timer);

        this.timer = setInterval(() => {
            this.timeLeft--;
            if (this.mode === 'work') this.workSecondsElapsed++;
            this.updateDisplay();

            if (this.timeLeft <= 0) {
                this.complete();
            }
        }, 1000);
    },

    pause() {
        this.saveCurrentProgress();
        this.isRunning = false;
        clearInterval(this.timer);
        this.updateButtonStates();
    },

    reset() {
        this.saveCurrentProgress();
        this.pause();
        const settings = Storage.getPomodoroSettings();
        this.timeLeft = (this.mode === 'work' ? settings.work : settings.break) * 60;
        this.updateDisplay();
        this.updateButtonStates();
    },

    saveCurrentProgress() {
        if (this.mode === 'work' && this.workSecondsElapsed >= 30) {
            const minutes = Math.round(this.workSecondsElapsed / 60);
            if (minutes > 0 && window.App) {
                window.App.onSessionComplete(minutes);
                this.workSecondsElapsed = 0; // Reset after saving
            }
        } else if (this.mode !== 'work') {
            this.workSecondsElapsed = 0; // Reset if we switched mode
        }
    },

    getTimeString() {
        const minutes = Math.floor(this.timeLeft / 60);
        const seconds = this.timeLeft % 60;
        return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    },

    updateDisplay() {
        const timeStr = this.getTimeString();
        const displays = document.querySelectorAll('.timer-display');
        displays.forEach(d => d.textContent = timeStr);
        document.title = `${timeStr} - Akıllı Panel`;
    },

    complete() {
        this.saveCurrentProgress();
        this.pause();
        this.sessionsCompleted++;

        const modeText = document.getElementById('pomodoro-mode-text');
        const settings = Storage.getPomodoroSettings();

        if (this.mode === 'work') {
            this.mode = 'short-break';
            this.timeLeft = settings.break * 60;
            if (modeText) modeText.textContent = 'Mola vakti! Güzel bir dinlenmeyi hak ettin.';
        } else {
            this.mode = 'work';
            this.timeLeft = settings.work * 60;
            if (modeText) modeText.textContent = 'Mola bitti, haydi derse! Odaklanma zamanı.';
        }

        this.updateDisplay();
        this.updateButtonStates();

        // Confetti for work completion
        if (this.mode === 'short-break' && typeof confetti === 'function') {
            confetti({ particleCount: 150, spread: 100, origin: { y: 0.6 } });
        }

        // Notification
        if ("Notification" in window && Notification.permission === "granted") {
            new Notification(this.mode === 'work' ? "Mola Bitti!" : "Seans Tamamlandı!", {
                body: this.mode === 'work' ? "Hazırsan tekrar başlayalım." : "5 dakikalık bir mola ver."
            });
        }
    }
};

window.Pomodoro = Pomodoro;
Pomodoro.init();
