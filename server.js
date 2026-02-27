/* ABIFlash – Main Server */
const express = require('express');
const cors = require('cors');
const path = require('path');
const crypto = require('crypto');

const authRoutes = require('./routes/auth');
const adminRoutes = require('./routes/admin');
const userRoutes = require('./routes/student');
const friendRoutes = require('./routes/friends');
const flashcardRoutes = require('./routes/flashcards');
const rankingRoutes = require('./routes/rankings');
const groupRoutes = require('./routes/groups');
const abiRoutes = require('./routes/abi');

const { v4: uuidv4 } = require('uuid');
const { db, visitorQueries, sessionQueries } = require('./db');

const app = express();
const PORT = process.env.PORT || 4000;

// Middleware
app.use(cors());
app.use(express.json({ limit: '10mb' }));

// ─── VISITOR TRACKING (anonymous, DSGVO-konform) ───
app.use((req, res, next) => {
    try {
        if (!req.path.startsWith('/api')) {
            const dayKey = new Date().toISOString().split('T')[0];
            const raw = (req.ip || '') + (req.headers['user-agent'] || '') + dayKey;
            const visitorHash = crypto.createHash('sha256').update(raw).digest('hex').slice(0, 16);
            visitorQueries.recordVisit.run(uuidv4(), visitorHash);
        }
    } catch (e) { /* silent fail for tracking */ }
    next();
});

// Serve static frontend files
app.use(express.static(path.join(__dirname, '..')));

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/user', userRoutes);
app.use('/api/friends', friendRoutes);
app.use('/api/flashcards', flashcardRoutes);
app.use('/api/rankings', rankingRoutes);
app.use('/api/groups', groupRoutes);
app.use('/api/abi', abiRoutes);

// Fallback to index.html for SPA (but NOT for /api/ routes)
app.use((req, res, next) => {
    if (req.path.startsWith('/api')) {
        return res.status(404).json({ error: 'API-Endpunkt nicht gefunden' });
    }
    res.sendFile(path.join(__dirname, '..', 'index.html'));
});

// Error handler
app.use((err, req, res, next) => {
    console.error('Server error:', err);
    res.status(500).json({ error: 'Interner Serverfehler' });
});

// ─── CLEANUP: Remove expired sessions periodically ───
const cleanupInterval = setInterval(() => {
    try { sessionQueries.deleteExpired.run(); } catch (e) { }
}, 60 * 60 * 1000);

const server = app.listen(PORT, () => {
    console.log(`\n⚡ ABIFlash Server läuft auf http://localhost:${PORT}`);
    console.log(`📚 Admin-Login: admin / admin123\n`);
});

// ─── GRACEFUL SHUTDOWN ───
function shutdown(signal) {
    console.log(`\n[Server] ${signal} empfangen – fahre sauber herunter...`);
    clearInterval(cleanupInterval);
    server.close(() => {
        try { db.close(); } catch (e) { }
        console.log('[Server] Beendet.');
        process.exit(0);
    });
    // Force exit after 3 seconds if still hanging
    setTimeout(() => { process.exit(0); }, 4000);
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
