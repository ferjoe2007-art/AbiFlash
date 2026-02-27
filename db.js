/* ABIFlash – Database Layer (SQLite) – Erweitert mit Freunde, Flashcards, Rankings, Sessions */
const Database = require('better-sqlite3');
const path = require('path');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const { v4: uuidv4 } = require('uuid');

const DB_PATH = path.join(__dirname, 'abiflash.db');
const db = new Database(DB_PATH);

// Enable WAL mode for better performance
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// ─── CREATE TABLES ───
db.exec(`
    -- Users (simplified: no school_id, no teacher role)
    CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        username TEXT NOT NULL UNIQUE,
        email TEXT NOT NULL UNIQUE,
        password_hash TEXT NOT NULL,
        role TEXT NOT NULL DEFAULT 'user' CHECK(role IN ('admin','user')),
        display_name TEXT DEFAULT '',
        status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','active','banned')),
        privacy_opt_in INTEGER DEFAULT 0,
        ranking_opt_in INTEGER DEFAULT 0,
        ads_enabled INTEGER DEFAULT 1,
        created_at TEXT DEFAULT (datetime('now')),
        updated_at TEXT DEFAULT (datetime('now'))
    );

    -- Email Verifications
    CREATE TABLE IF NOT EXISTS email_verifications (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        token TEXT NOT NULL UNIQUE,
        expires_at TEXT NOT NULL,
        used INTEGER DEFAULT 0,
        created_at TEXT DEFAULT (datetime('now')),
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    -- Activity Logs (admin logs)
    CREATE TABLE IF NOT EXISTS activity_logs (
        id TEXT PRIMARY KEY,
        action TEXT NOT NULL,
        actor_id TEXT,
        target_id TEXT,
        details TEXT DEFAULT '',
        created_at TEXT DEFAULT (datetime('now'))
    );

    -- Student activity data (streaks, learning time, etc.)
    CREATE TABLE IF NOT EXISTS student_activity (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        activity_type TEXT NOT NULL CHECK(activity_type IN ('learning','streak','achievement','task','flashcard','active_recall')),
        value REAL DEFAULT 0,
        date TEXT DEFAULT (date('now')),
        details TEXT DEFAULT '',
        created_at TEXT DEFAULT (datetime('now')),
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    -- Friend Requests System
    CREATE TABLE IF NOT EXISTS friend_requests (
        id TEXT PRIMARY KEY,
        sender_id TEXT NOT NULL,
        receiver_id TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','accepted','rejected')),
        created_at TEXT DEFAULT (datetime('now')),
        updated_at TEXT DEFAULT (datetime('now')),
        FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (receiver_id) REFERENCES users(id) ON DELETE CASCADE,
        UNIQUE(sender_id, receiver_id)
    );

    -- Confirmed Friends table
    CREATE TABLE IF NOT EXISTS friends (
        user1_id TEXT NOT NULL,
        user2_id TEXT NOT NULL,
        created_at TEXT DEFAULT (datetime('now')),
        PRIMARY KEY (user1_id, user2_id),
        FOREIGN KEY (user1_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (user2_id) REFERENCES users(id) ON DELETE CASCADE
    );

    -- Flashcards
    CREATE TABLE IF NOT EXISTS flashcards (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        subject TEXT NOT NULL DEFAULT 'Allgemein',
        question TEXT NOT NULL,
        answer TEXT NOT NULL,
        difficulty INTEGER DEFAULT 0,
        repetitions INTEGER DEFAULT 0,
        ease_factor REAL DEFAULT 2.5,
        interval_days INTEGER DEFAULT 0,
        next_review TEXT DEFAULT (date('now')),
        last_reviewed TEXT,
        created_at TEXT DEFAULT (datetime('now')),
        updated_at TEXT DEFAULT (datetime('now')),
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    -- Rankings (aggregated scores, updated periodically)
    CREATE TABLE IF NOT EXISTS rankings (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL UNIQUE,
        total_learning_minutes REAL DEFAULT 0,
        tasks_completed INTEGER DEFAULT 0,
        flashcard_success_rate REAL DEFAULT 0,
        active_recall_count INTEGER DEFAULT 0,
        total_score REAL DEFAULT 0,
        updated_at TEXT DEFAULT (datetime('now')),
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    -- Sessions (active sessions tracking for admin)
    CREATE TABLE IF NOT EXISTS sessions (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        token_hash TEXT NOT NULL,
        ip_address TEXT DEFAULT '',
        user_agent TEXT DEFAULT '',
        created_at TEXT DEFAULT (datetime('now')),
        last_active TEXT DEFAULT (datetime('now')),
        expires_at TEXT NOT NULL,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    -- Visitor stats (anonymous, DSGVO-konform)
    CREATE TABLE IF NOT EXISTS visitor_stats (
        id TEXT PRIMARY KEY,
        date TEXT NOT NULL,
        page_views INTEGER DEFAULT 0,
        unique_visitors INTEGER DEFAULT 0,
        created_at TEXT DEFAULT (datetime('now'))
    );

    -- Daily visitor log (anonymized, no personal data)
    CREATE TABLE IF NOT EXISTS visitor_daily (
        id TEXT PRIMARY KEY,
        date TEXT NOT NULL,
        visitor_hash TEXT NOT NULL,
        created_at TEXT DEFAULT (datetime('now')),
        UNIQUE(date, visitor_hash)
    );

    -- Groups
    CREATE TABLE IF NOT EXISTS groups (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        creator_id TEXT NOT NULL,
        created_at TEXT DEFAULT (datetime('now')),
        FOREIGN KEY (creator_id) REFERENCES users(id) ON DELETE CASCADE
    );

    -- Group Members
    CREATE TABLE IF NOT EXISTS group_members (
        group_id TEXT NOT NULL,
        user_id TEXT NOT NULL,
        joined_at TEXT DEFAULT (datetime('now')),
        PRIMARY KEY (group_id, user_id),
        FOREIGN KEY (group_id) REFERENCES groups(id) ON DELETE CASCADE,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    -- Group Messages
    CREATE TABLE IF NOT EXISTS group_messages (
        id TEXT PRIMARY KEY,
        group_id TEXT NOT NULL,
        sender_id TEXT NOT NULL,
        message TEXT NOT NULL,
        created_at TEXT DEFAULT (datetime('now')),
        FOREIGN KEY (group_id) REFERENCES groups(id) ON DELETE CASCADE,
        FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE
    );
`);

// ─── MIGRATE: Add columns if missing (for existing DBs) ───
const migrations = [
    `ALTER TABLE users ADD COLUMN status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('pending','active','banned'))`,
    `ALTER TABLE users ADD COLUMN email TEXT DEFAULT ''`,
    `ALTER TABLE users ADD COLUMN ranking_opt_in INTEGER DEFAULT 0`,
    `ALTER TABLE users ADD COLUMN ads_enabled INTEGER DEFAULT 1`,
];
migrations.forEach(sql => {
    try { db.exec(sql); } catch (e) { /* column already exists */ }
});

// ─── SEED DEFAULT ADMIN ───
const adminExists = db.prepare('SELECT id FROM users WHERE role = ? LIMIT 1').get('admin');
if (!adminExists) {
    const adminId = uuidv4();
    const hash = bcrypt.hashSync('admin123', 12);
    db.prepare(`INSERT INTO users (id, username, email, password_hash, role, display_name, status) VALUES (?, ?, ?, ?, ?, ?, ?)`)
        .run(adminId, 'admin', 'admin@abiflash.local', hash, 'admin', 'Administrator', 'active');
    console.log('✅ Default admin created (username: admin, password: admin123)');
}

// ─── MIGRATE: Fix student_activity CHECK constraint (add flashcard + active_recall) ───
try {
    const colInfo = db.prepare("PRAGMA table_info(student_activity)").all();
    if (colInfo.length > 0) {
        // Check if the table schema needs updating by trying to insert a dummy row
        const testStmt = db.prepare(`
            INSERT INTO student_activity (id, user_id, activity_type, value, date, details)
            VALUES ('_migration_test','_test','flashcard',0,date('now'),'test')
        `);
        try {
            testStmt.run();
            db.prepare("DELETE FROM student_activity WHERE id = '_migration_test'").run();
            // Table already supports 'flashcard' type → no migration needed
        } catch (constraintErr) {
            // Constraint missing → migrate
            console.log('🔄 Migrating student_activity table (extending CHECK constraint)...');
            db.exec(`
                ALTER TABLE student_activity RENAME TO student_activity_old;
                CREATE TABLE student_activity (
                    id TEXT PRIMARY KEY,
                    user_id TEXT NOT NULL,
                    activity_type TEXT NOT NULL CHECK(activity_type IN ('learning','streak','achievement','task','flashcard','active_recall')),
                    value REAL DEFAULT 0,
                    date TEXT DEFAULT (date('now')),
                    details TEXT DEFAULT '',
                    created_at TEXT DEFAULT (datetime('now')),
                    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
                );
                INSERT INTO student_activity
                    SELECT id, user_id, activity_type, value, date, details, created_at
                    FROM student_activity_old
                    WHERE activity_type IN ('learning','streak','achievement','task','flashcard','active_recall');
                DROP TABLE student_activity_old;
            `);
            console.log('✅ student_activity migration complete');
        }
    }
} catch (e) {
    console.log('Migration check (student_activity):', e.message);
}

// ─── MIGRATE: Fix Friends System (Renaming/Restructuring) ───

try {
    const tableInfo = db.prepare("PRAGMA table_info(friends)").all();
    const hasSenderId = tableInfo.some(c => c.name === 'sender_id');
    if (hasSenderId) {
        console.log('🔄 Migrating friends table to new schema...');
        db.exec("ALTER TABLE friends RENAME TO friends_temp_migration");

        // Ensure new tables are created with correct schema
        db.exec(`
            CREATE TABLE IF NOT EXISTS friend_requests (
                id TEXT PRIMARY KEY,
                sender_id TEXT NOT NULL,
                receiver_id TEXT NOT NULL,
                status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','accepted','rejected')),
                created_at TEXT DEFAULT (datetime('now')),
                updated_at TEXT DEFAULT (datetime('now')),
                FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE,
                FOREIGN KEY (receiver_id) REFERENCES users(id) ON DELETE CASCADE,
                UNIQUE(sender_id, receiver_id)
            );
            CREATE TABLE IF NOT EXISTS friends (
                user1_id TEXT NOT NULL,
                user2_id TEXT NOT NULL,
                created_at TEXT DEFAULT (datetime('now')),
                PRIMARY KEY (user1_id, user2_id),
                FOREIGN KEY (user1_id) REFERENCES users(id) ON DELETE CASCADE,
                FOREIGN KEY (user2_id) REFERENCES users(id) ON DELETE CASCADE
            );
        `);

        // Migrate data
        db.exec(`
            -- Pending/Rejected to friend_requests
            INSERT OR IGNORE INTO friend_requests (id, sender_id, receiver_id, status, created_at, updated_at)
            SELECT id, sender_id, receiver_id, status, created_at, updated_at FROM friends_temp_migration;
            
            -- Accepted to confirmed friends
            INSERT OR IGNORE INTO friends (user1_id, user2_id, created_at)
            SELECT sender_id, receiver_id, created_at FROM friends_temp_migration WHERE status = 'accepted';
            
            DROP TABLE friends_temp_migration;
        `);
        console.log('✅ Friends system migration complete');
    }
} catch (e) {
    console.log('Migration check (friends): ' + e.message);
}

// ─── HELPER FUNCTIONS ───

// Users
const userQueries = {
    getByUsername: db.prepare('SELECT * FROM users WHERE username = ?'),
    getByEmail: db.prepare('SELECT * FROM users WHERE email = ?'),
    getByUsernameOrEmail: db.prepare('SELECT * FROM users WHERE username = ? OR email = ?'),
    getById: db.prepare('SELECT * FROM users WHERE id = ?'),
    create: db.prepare('INSERT INTO users (id, username, email, password_hash, role, display_name, status) VALUES (?, ?, ?, ?, ?, ?, ?)'),
    updateProfile: db.prepare(`UPDATE users SET display_name = ?, updated_at = datetime('now') WHERE id = ?`),
    updatePrivacy: db.prepare(`UPDATE users SET privacy_opt_in = ?, updated_at = datetime('now') WHERE id = ?`),
    updateRankingOptIn: db.prepare(`UPDATE users SET ranking_opt_in = ?, updated_at = datetime('now') WHERE id = ?`),
    updateAdsEnabled: db.prepare(`UPDATE users SET ads_enabled = ?, updated_at = datetime('now') WHERE id = ?`),
    updatePassword: db.prepare(`UPDATE users SET password_hash = ?, updated_at = datetime('now') WHERE id = ?`),
    updateStatus: db.prepare(`UPDATE users SET status = ?, updated_at = datetime('now') WHERE id = ?`),
    activate: db.prepare(`UPDATE users SET status = 'active', updated_at = datetime('now') WHERE id = ?`),
    getAll: db.prepare(`SELECT id, username, email, display_name, role, status, privacy_opt_in, ranking_opt_in, created_at FROM users WHERE role != 'admin' ORDER BY created_at DESC`),
    getAllIncludingAdmin: db.prepare(`SELECT id, username, email, display_name, role, status, privacy_opt_in, ranking_opt_in, created_at FROM users ORDER BY created_at DESC`),
    countByStatus: db.prepare(`SELECT status, COUNT(*) as count FROM users WHERE role != 'admin' GROUP BY status`),
    countTotal: db.prepare(`SELECT COUNT(*) as count FROM users WHERE role != 'admin'`),
    searchByUsername: db.prepare(`SELECT id, username, display_name FROM users WHERE username LIKE ? AND role != 'admin' AND status = 'active' LIMIT 10`),
};

// Email Verifications
const verificationQueries = {
    create: db.prepare('INSERT INTO email_verifications (id, user_id, token, expires_at) VALUES (?, ?, ?, ?)'),
    getByToken: db.prepare('SELECT * FROM email_verifications WHERE token = ? AND used = 0'),
    markUsed: db.prepare('UPDATE email_verifications SET used = 1 WHERE id = ?'),
    deleteByUser: db.prepare('DELETE FROM email_verifications WHERE user_id = ?'),
};

// Logs
const logQueries = {
    create: db.prepare('INSERT INTO activity_logs (id, action, actor_id, target_id, details) VALUES (?, ?, ?, ?, ?)'),
    getAll: db.prepare('SELECT * FROM activity_logs ORDER BY created_at DESC LIMIT 200'),
};

// Activity
const activityQueries = {
    create: db.prepare('INSERT INTO student_activity (id, user_id, activity_type, value, date, details) VALUES (?, ?, ?, ?, ?, ?)'),
    getByUser: db.prepare('SELECT * FROM student_activity WHERE user_id = ? ORDER BY created_at DESC LIMIT 50'),
    getStreak: db.prepare(`
        SELECT COUNT(DISTINCT date) as streak_days
        FROM student_activity
        WHERE user_id = ? AND activity_type = 'learning'
        AND date >= date('now', '-30 days')
    `),
};

// Friends system
const friendQueries = {
    sendRequest: db.prepare('INSERT INTO friend_requests (id, sender_id, receiver_id, status) VALUES (?, ?, ?, ?)'),
    getById: db.prepare('SELECT * FROM friend_requests WHERE id = ?'),
    getPending: db.prepare(`
        SELECT fr.*, u.username as sender_username, u.display_name as sender_display_name
        FROM friend_requests fr JOIN users u ON fr.sender_id = u.id
        WHERE fr.receiver_id = ? AND fr.status = 'pending'
        ORDER BY fr.created_at DESC
    `),
    getSentPending: db.prepare(`
        SELECT fr.*, u.username as receiver_username, u.display_name as receiver_display_name
        FROM friend_requests fr JOIN users u ON fr.receiver_id = u.id
        WHERE fr.sender_id = ? AND fr.status = 'pending'
        ORDER BY fr.created_at DESC
    `),
    createFriendship: db.prepare('INSERT INTO friends (user1_id, user2_id) VALUES (?, ?)'),
    checkFriendshipExists: db.prepare('SELECT 1 FROM friends WHERE (user1_id = ? AND user2_id = ?) OR (user1_id = ? AND user2_id = ?)'),
    getAccepted: db.prepare(`
        SELECT u.id as friend_id, u.username as friend_username, u.display_name as friend_display_name, f.created_at
        FROM friends f
        JOIN users u ON (u.id = f.user1_id OR u.id = f.user2_id)
        WHERE (f.user1_id = ? OR f.user2_id = ?) AND u.id != ?
        ORDER BY u.username ASC
    `),
    updateRequestStatus: db.prepare(`UPDATE friend_requests SET status = ?, updated_at = datetime('now') WHERE id = ? AND receiver_id = ?`),
    removeFriendship: db.prepare(`DELETE FROM friends WHERE (user1_id = ? AND user2_id = ?) OR (user1_id = ? AND user2_id = ?)`),
    removeRequest: db.prepare(`DELETE FROM friend_requests WHERE id = ? AND (sender_id = ? OR receiver_id = ?)`),
    checkExistingRequest: db.prepare(`SELECT * FROM friend_requests WHERE ((sender_id = ? AND receiver_id = ?) OR (sender_id = ? AND receiver_id = ?)) AND status != 'rejected'`),
    countAcceptedByUserId: db.prepare(`SELECT COUNT(*) as count FROM friends WHERE user1_id = ? OR user2_id = ?`),
    countPendingByUserId: db.prepare(`SELECT COUNT(*) as count FROM friend_requests WHERE receiver_id = ? AND status = 'pending'`),
    globalCountAccepted: db.prepare('SELECT COUNT(*) as count FROM friends'),
    globalCountPending: db.prepare("SELECT COUNT(*) as count FROM friend_requests WHERE status = 'pending'"),
};

// Flashcards
const flashcardQueries = {
    create: db.prepare('INSERT INTO flashcards (id, user_id, subject, question, answer) VALUES (?, ?, ?, ?, ?)'),
    getByUser: db.prepare('SELECT * FROM flashcards WHERE user_id = ? ORDER BY created_at DESC'),
    getByUserAndSubject: db.prepare('SELECT * FROM flashcards WHERE user_id = ? AND subject = ? ORDER BY created_at DESC'),
    getDueCards: db.prepare(`SELECT * FROM flashcards WHERE user_id = ? AND next_review <= date('now') ORDER BY ease_factor ASC LIMIT 20`),
    getDueCardsBySubject: db.prepare(`SELECT * FROM flashcards WHERE user_id = ? AND subject = ? AND next_review <= date('now') ORDER BY ease_factor ASC LIMIT 20`),
    getById: db.prepare('SELECT * FROM flashcards WHERE id = ? AND user_id = ?'),
    update: db.prepare(`UPDATE flashcards SET question = ?, answer = ?, subject = ?, updated_at = datetime('now') WHERE id = ? AND user_id = ?`),
    delete: db.prepare('DELETE FROM flashcards WHERE id = ? AND user_id = ?'),
    updateReview: db.prepare(`
        UPDATE flashcards SET
            difficulty = ?, repetitions = ?, ease_factor = ?,
            interval_days = ?, next_review = ?, last_reviewed = date('now'),
            updated_at = datetime('now')
        WHERE id = ? AND user_id = ?
    `),
    countByUser: db.prepare('SELECT COUNT(*) as count FROM flashcards WHERE user_id = ?'),
    getSubjects: db.prepare('SELECT DISTINCT subject FROM flashcards WHERE user_id = ? ORDER BY subject'),
    getStats: db.prepare(`
        SELECT
            COUNT(*) as total,
            SUM(CASE WHEN next_review <= date('now') THEN 1 ELSE 0 END) as due,
            AVG(ease_factor) as avg_ease,
            SUM(repetitions) as total_reviews
        FROM flashcards WHERE user_id = ?
    `),
};

// Rankings
const rankingQueries = {
    upsert: db.prepare(`
        INSERT INTO rankings (id, user_id, total_learning_minutes, tasks_completed, flashcard_success_rate, active_recall_count, total_score, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, datetime('now'))
        ON CONFLICT(user_id) DO UPDATE SET
            total_learning_minutes = excluded.total_learning_minutes,
            tasks_completed = excluded.tasks_completed,
            flashcard_success_rate = excluded.flashcard_success_rate,
            active_recall_count = excluded.active_recall_count,
            total_score = excluded.total_score,
            updated_at = datetime('now')
    `),
    getTop: db.prepare(`
        SELECT r.*, u.username, u.display_name
        FROM rankings r
        JOIN users u ON r.user_id = u.id
        WHERE u.ranking_opt_in = 1 AND u.status = 'active'
        ORDER BY r.total_score DESC
        LIMIT 50
    `),
    getByUser: db.prepare('SELECT * FROM rankings WHERE user_id = ?'),
    getUserRank: db.prepare(`
        SELECT COUNT(*) + 1 as rank
        FROM rankings r JOIN users u ON r.user_id = u.id
        WHERE u.ranking_opt_in = 1 AND u.status = 'active' AND r.total_score > (
            SELECT COALESCE(total_score, 0) FROM rankings WHERE user_id = ?
        )
    `),
};

// Sessions
const sessionQueries = {
    create: db.prepare('INSERT INTO sessions (id, user_id, token_hash, ip_address, user_agent, expires_at) VALUES (?, ?, ?, ?, ?, ?)'),
    updateLastActive: db.prepare(`UPDATE sessions SET last_active = datetime('now') WHERE token_hash = ?`),
    getActiveSessions: db.prepare(`SELECT COUNT(*) as count FROM sessions WHERE last_active >= datetime('now', '-30 minutes')`),
    deleteExpired: db.prepare(`DELETE FROM sessions WHERE expires_at < datetime('now')`),
    deleteByUser: db.prepare('DELETE FROM sessions WHERE user_id = ?'),
    countTotal: db.prepare('SELECT COUNT(*) as count FROM sessions'),
};

// Visitor Stats
const visitorQueries = {
    recordVisit: db.prepare(`
        INSERT INTO visitor_daily (id, date, visitor_hash)
        VALUES (?, date('now'), ?)
        ON CONFLICT(date, visitor_hash) DO NOTHING
    `),
    getToday: db.prepare(`
        SELECT COUNT(*) as views FROM visitor_daily WHERE date = date('now')
    `),
    getTodayUnique: db.prepare(`
        SELECT COUNT(DISTINCT visitor_hash) as unique_visitors FROM visitor_daily WHERE date = date('now')
    `),
    getLast30Days: db.prepare(`
        SELECT date, COUNT(*) as views, COUNT(DISTINCT visitor_hash) as unique_visitors
        FROM visitor_daily
        WHERE date >= date('now', '-30 days')
        GROUP BY date
        ORDER BY date DESC
    `),
    getTotalVisitors: db.prepare(`
        SELECT COUNT(DISTINCT visitor_hash) as total FROM visitor_daily
    `),
    getGrowth: db.prepare(`
        SELECT
            (SELECT COUNT(DISTINCT visitor_hash) FROM visitor_daily WHERE date >= date('now', '-7 days')) as this_week,
            (SELECT COUNT(DISTINCT visitor_hash) FROM visitor_daily WHERE date >= date('now', '-14 days') AND date < date('now', '-7 days')) as last_week
    `),
};

// Groups
const groupQueries = {
    create: db.prepare('INSERT INTO groups (id, name, creator_id) VALUES (?, ?, ?)'),
    addMember: db.prepare('INSERT INTO group_members (group_id, user_id) VALUES (?, ?)'),
    getGroup: db.prepare('SELECT * FROM groups WHERE id = ?'),
    getMembers: db.prepare(`
        SELECT u.id, u.username, u.display_name
        FROM group_members gm JOIN users u ON gm.user_id = u.id
        WHERE gm.group_id = ?
    `),
    getUserGroups: db.prepare(`
        SELECT g.*, (SELECT COUNT(*) FROM group_members WHERE group_id = g.id) as member_count
        FROM groups g JOIN group_members gm ON g.id = gm.group_id
        WHERE gm.user_id = ?
        ORDER BY g.created_at DESC
    `),
    leaveGroup: db.prepare('DELETE FROM group_members WHERE group_id = ? AND user_id = ?'),
    createMessage: db.prepare('INSERT INTO group_messages (id, group_id, sender_id, message) VALUES (?, ?, ?, ?)'),
    getMessages: db.prepare(`
        SELECT m.*, u.username, u.display_name
        FROM group_messages m JOIN users u ON m.sender_id = u.id
        WHERE m.group_id = ?
        ORDER BY m.created_at ASC
        LIMIT 100
    `),
    checkMembership: db.prepare('SELECT 1 FROM group_members WHERE group_id = ? AND user_id = ?'),
};

// Generate verification token
function generateVerificationToken() {
    return crypto.randomBytes(32).toString('hex');
}

module.exports = {
    db,
    userQueries,
    verificationQueries,
    logQueries,
    activityQueries,
    friendQueries,
    flashcardQueries,
    rankingQueries,
    sessionQueries,
    visitorQueries,
    groupQueries,
    generateVerificationToken
};
