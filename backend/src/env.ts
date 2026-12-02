// Loads backend/.env (if there is one) before anything reads process.env. Real environment variables win.
try { process.loadEnvFile(); } catch { /* no .env file: use the host's environment */ }
