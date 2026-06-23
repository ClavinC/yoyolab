const express = require('express');
const mysql = require('mysql2');
const cors = require('cors');

const app = express();
const PORT = 3002;

app.use(cors());
app.use(express.json());

const db = mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'genshin_app'
});

db.connect((err) => {
    if (err) console.error('Database Definitions gagal connect:', err);
    else console.log('Database Definitions Connected');
});

// 1. GET ALL
app.get('/definitions', (req, res) => {
    const { search } = req.query;
    let query = 'SELECT * FROM definitions WHERE 1=1';
    let params = [];

    if (search) {
        query += ' AND term LIKE ?';
        params.push(`%${search}%`);
    }
    query += ' ORDER BY term ASC';

    db.query(query, params, (err, results) => {
        if (err) return res.status(500).json({ error: err });
        res.json({ results, total_results: results.length });
    });
});

// 2. POST (CREATE WITH IMAGES)
// 2. POST (CREATE WITH IMAGES)
app.post('/definitions', async (req, res) => { 
    const { term, category, icon_image, banner_image, attributes, definition } = req.body;
    const attrString = attributes ? JSON.stringify(attributes) : null;

    db.query(
        'INSERT INTO definitions (term, category, icon_image, banner_image, attributes, definition) VALUES (?, ?, ?, ?, ?, ?)',
        [term, category, icon_image, banner_image, attrString, definition],
        async (err, result) => { 
            if (err) return res.status(500).json({ error: err });

            try {
                await fetch('http://localhost:3000/trigger-definitions-io', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ action: 'create', term: term })
                });
                console.log(`[WebSocket] Sinyal 'create' untuk "${term}" sukses dikirim ke Port 3000`);
            } catch (socketErr) {
                console.error('[WebSocket Error] Gagal kontak Port 3000:', socketErr.message);
            }

            res.json({ success: true, id: result.insertId });
        }
    );
});

// 3. PUT (UPDATE)
app.put('/definitions/:id', async (req, res) => { // TAMBAHKAN ASYNC DI SINI
    const { term, category, icon_image, banner_image, attributes, definition } = req.body;
    const attrString = attributes ? JSON.stringify(attributes) : null;

    db.query(
        'UPDATE definitions SET term=?, category=?, icon_image=?, banner_image=?, attributes=?, definition=? WHERE id=?',
        [term, category, icon_image, banner_image, attrString, definition, req.params.id],
        async (err) => { 
            if (err) return res.status(500).json({ error: err });

            try {
                await fetch('http://localhost:3000/trigger-definitions-io', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ action: 'update', term: term })
                });
                console.log(`[WebSocket] Sinyal 'update' untuk "${term}" sukses dikirim ke Port 3000`);
            } catch (socketErr) {
                console.error('[WebSocket Error] Gagal kontak Port 3000:', socketErr.message);
            }

            res.json({ success: true });
        }
    );
});

// 4. DELETE
app.delete('/definitions/:id', async (req, res) => { // TAMBAHKAN ASYNC DI SINI
    db.query('DELETE FROM definitions WHERE id=?', [req.params.id], async (err) => { 
        if (err) return res.status(500).json({ error: err });

        try {
            await fetch('http://localhost:3000/trigger-definitions-io', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'delete' })
            });
            console.log(`[WebSocket] Sinyal 'delete' sukses dikirim ke Port 3000`);
        } catch (socketErr) {
            console.error('[WebSocket Error] Gagal kontak Port 3000:', socketErr.message);
        }

        res.json({ success: true });
    });
});

app.listen(PORT, () => {
    console.log(`Service Definitions berjalan di http://localhost:${PORT}`);
});