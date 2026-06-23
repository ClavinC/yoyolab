const express = require('express');
const mysql = require('mysql2');
const cors = require('cors');
const path = require('path');
const http = require('http');
const { Server } = require('socket.io');

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

/* =========================
   DB CONNECTION
========================= */
const db = mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'genshin_app'
});

db.connect((err) => {
    if (err) {
        console.error('Database gagal connect:', err);
    } else {    
        console.log('Database connected');
    }
});

/* =========================
   SOCKET SETUP
========================= */
const server = http.createServer(app);

const io = new Server(server, {
    cors: {
        origin: "*"
    }
});

io.on('connection', (socket) => {
    console.log('User connected:', socket.id);

    socket.on('disconnect', () => {
        console.log('User disconnected:', socket.id);
    });
});

/* =========================
   GATEWAY UNTUK SERVICE LAIN (UNIVERSAL QUEST SOCKET.IO)
========================= */
app.post('/trigger-quest-io', (req, res) => {
    const { action, title } = req.body;

    io.emit('quest-update-event', {
        action: action, 
        message: `Data quest telah di-${action}!`,
        title: title || ''
    });

    res.json({ success: true, message: `Socket.io event for ${action} emitted` });
});

/* =========================
   GATEWAY UNTUK SERVICE DEFINITIONS (PORT 3002)
========================= */
app.post('/trigger-definitions-io', (req, res) => {
    const { action, term } = req.body;

    // Emit sinyal ke frontend definitions.html
    io.emit('definitions-update-event', {
        action: action,
        term: term || ''
    });

    res.json({ success: true, message: `Socket.io event for definition ${action} emitted` });
});

/* =========================
   HOME
========================= */
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});


/* =========================
   BACKGROUND (DB)
========================= */
app.get('/homepage-background', (req, res) => {
    db.query(
        'SELECT * FROM homepage_backgrounds WHERE is_active = 1 LIMIT 1',
        (err, results) => {
            if (err) return res.status(500).json({ error: err });
            res.json(results[0] || { image: '' });
        }
    );
});

app.get('/characters-background', (req, res) => {
    db.query(
        'SELECT * FROM character_page_background WHERE is_active = 1 LIMIT 1',
        (err, results) => {
            if (err) return res.status(500).json({ error: err });
            res.json(results[0] || { image: '' });
        }
    );
});

app.get('/banners-background', (req, res) => {
    db.query(
        'SELECT * FROM banner_page_background WHERE is_active = 1 LIMIT 1',
        (err, results) => {
            if (err) return res.status(500).json({ error: err });
            res.json(results[0] || { image: '' });
        }
    );
});

app.get('/weapons-background', (req, res) => {
    db.query(
        'SELECT * FROM weapon_page_background WHERE is_active = 1 LIMIT 1',
        (err, results) => {
            if (err) return res.status(500).json({ error: err });
            res.json(results[0] || { image: '' });
        }
    );
});
/* =========================
   TRAILERS CRUD + SOCKET
========================= */

// GET
app.get('/trailers', (req, res) => {
    db.query('SELECT * FROM trailers ORDER BY id ASC', (err, results) => {
        if (err) return res.status(500).json({ error: err });

        res.json({
            results,
            total_results: results.length
        });
    });
});

// POST
app.post('/trailers', (req, res) => {
    const { title, video_url, character_name, release_date } = req.body;

    db.query(
        'INSERT INTO trailers (title, video_url, character_name, release_date) VALUES (?, ?, ?, ?)',
        [title, video_url, character_name, release_date],
        (err, result) => {
            if (err) return res.status(500).json({ error: err });

            io.emit('new-trailer', {
                message: 'Trailer baru ditambahkan!',
                title
            });

            res.json({ success: true, id: result.insertId });
        }
    );
});

// PUT
app.put('/trailers/:id', (req, res) => {
    const { title, video_url, character_name, release_date } = req.body;

    db.query(
        'UPDATE trailers SET title=?, video_url=?, character_name=?, release_date=? WHERE id=?',
        [title, video_url, character_name, release_date, req.params.id],
        (err) => {
            if (err) return res.status(500).json({ error: err });

            io.emit('update-trailer', {
                message: 'Trailer diupdate!'
            });

            res.json({ success: true });
        }
    );
});

// DELETE
app.delete('/trailers/:id', (req, res) => {
    db.query(
        'DELETE FROM trailers WHERE id=?',
        [req.params.id],
        (err) => {
            if (err) return res.status(500).json({ error: err });

            io.emit('delete-trailer', {
                message: 'Trailer dihapus!'
            });

            res.json({ success: true });
        }
    );
});

/* =========================
   START SERVER
========================= */
server.listen(PORT, () => {
    console.log(`Server jalan di http://localhost:${PORT}`);
});