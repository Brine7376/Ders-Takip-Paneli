import { defineConfig } from 'vite';

export default defineConfig({
    server: {
        port: 3000,
        strictPort: true,
        watch: {
            // CRITICAL: OneDrive folders on Windows can cause massive RAM spikes if not ignored properly
            ignored: [
                '**/node_modules/**',
                '**/.git/**',
                '**/dist/**',
                '**/tmp/**',
                '**/C:/Users/batu/OneDrive/Desktop/Akıllı Ders Çalışma Paneli/.vscode/**'
            ],
            usePolling: false, // Turn off polling to save CPU/RAM on Windows
        },
        hmr: {
            overlay: false // Disable error overlay to keep browser lightweight
        }
    },
    build: {
        outDir: 'dist',
        minify: 'terser',
        sourcemap: false
    }
});
