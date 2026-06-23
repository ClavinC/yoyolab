const express = require('express');
const mysql = require('mysql2');
const cors = require('cors');

const app = express();
const PORT = 3001; // Menggunakan port berbeda agar tidak bentrok

app.use(cors());
app.use(express.json());

/* =========================
   DB CONNECTION
========================= */
const db = mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'genshin_app' // Mengakses database yang sama, tapi nanti fokus ke tabel quest
});

db.connect((err) => {
    if (err) {
        console.error('Database Quest gagal connect:', err);
    } else {    
        console.log('Database Quest Connected');
    }
});

/* =========================
   QUEST CRUD
========================= */

// 1. GET ALL QUESTS
app.get('/quests', (req, res) => {
    db.query('SELECT * FROM quests ORDER BY id DESC', (err, results) => {
        if (err) return res.status(500).json({ error: err });
        res.json({
            results,
            total_results: results.length
        });
    });
});

// =========================
// UPDATE POST METHOD
// =========================
/// 1. POST (CREATE) 
app.post('/quests', (req, res) => {
    const { title, type, unlock_requirements, region, location, rewards, description } = req.body;
    db.query(
        'INSERT INTO quests (title, type, unlock_requirements, region, location, rewards, description) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [title, type, unlock_requirements, region, location, rewards, description],
        (err, result) => {
            if (err) return res.status(500).json({ error: err });

            // Trigger WebSocket
            fetch('http://localhost:3000/trigger-quest-io', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'create', title: title })
            }).catch(err => console.error(err));

            res.json({ success: true, id: result.insertId });
        }
    );
});

// 2. PUT (UPDATE) 
app.put('/quests/:id', (req, res) => {
    const { title, type, unlock_requirements, region, location, rewards, description } = req.body;
    db.query(
        'UPDATE quests SET title=?, type=?, unlock_requirements=?, region=?, location=?, rewards=?, description=? WHERE id=?',
        [title, type, unlock_requirements, region, location, rewards, description, req.params.id],
        (err) => {
            if (err) return res.status(500).json({ error: err });

            // Trigger WebSocket untuk Update
            fetch('http://localhost:3000/trigger-quest-io', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'update', title: title })
            }).catch(err => console.error(err));

            res.json({ success: true });
        }
    );
});

// 3. DELETE (DELETE) 
app.delete('/quests/:id', (req, res) => {
    db.query('DELETE FROM quests WHERE id=?', [req.params.id], (err) => {
        if (err) return res.status(500).json({ error: err });

        // Trigger WebSocket untuk Delete
        fetch('http://localhost:3000/trigger-quest-io', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'delete' })
        }).catch(err => console.error(err));

        res.json({ success: true });
    });
});


// Mengizinkan semua origin menembak service ini
app.use(cors()); 

// app.use(cors({ origin: 'http://localhost:3000' }));

/* =========================
   START SERVER
========================= */
app.listen(PORT, () => {
    console.log(`Service Quest berjalan di http://localhost:${PORT}`);
});