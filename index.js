const express = require('express');
const cors = require('cors');
const mysql = require('mysql2');

const app = express();


app.use(cors({
    origin: 'http://localhost:3000',
    credentials: true
}));


app.use(express.json());

// db connect
const db = mysql.createPool({
    host: 'localhost',
    user: 'root',
    password: 'root',
    database: 'weaponsdb'
});


db.getConnection((err) => {
    if (err) return console.error('db error:', err.message);
    console.log('db connected');
});

// login route
app.post('/login', (req, res) => {
    const { username, password } = req.body;
    const sql = "SELECT * FROM users WHERE username = ? AND password = ?;";

    db.query(sql, [username, password], (err, result) => {
        if (err) return res.status(500).json({ error: 'sql err', details: err });
        if (result.length === 0) return res.status(401).json({ message: 'invalid login' });
        const u = result[0];
        res.json({ id: u.id, username: u.username, role: u.role });
    });
});

// get all weapons from database
app.get('/weapons', (req, res) => {
    db.query('SELECT * FROM weapons;', (err, r) => {
        if (err) return res.status(500).json({ error: 'sql err', details: err });
        res.json(r);
    });
});

// get one weapon
app.get('/weapons/:id', (req, res) => {
    const id = req.params.id;
    db.query('SELECT * FROM weapons WHERE id = ?;', [id], (err, r) => {
        if (err) return res.status(500).json({ error: 'sql err', details: err });
        if (r.length === 0) return res.status(404).json({ message: 'not found' });
        res.json(r[0]);
    });
});

// add weapon admin only
app.post('/addweapon', (req, res) => {
    const { role, weapon_name, type, rarity, damage, weight, description } = req.body;
    if (role !== 'admin') return res.status(403).json({ message: 'forbidden' });

    const sql = `
        INSERT INTO weapons (weapon_name, type, rarity, damage, weight, description)
        VALUES (?, ?, ?, ?, ?, ?);
    `;

    db.query(sql, [weapon_name, type, rarity, Number(damage), Number(weight), description], (err, r) => {
        if (err) return res.status(500).json({ message: 'insert fail', details: err });
        res.status(200).json({ message: 'added', id: r.insertId });
    });
});

// update weapon admin only
app.put('/updateweapon/:id', (req, res) => {
    const id = req.params.id;
    const { role, weapon_name, type, rarity, damage, weight, description } = req.body;
    if (role !== 'admin') return res.status(403).json({ message: 'forbidden' });

    const sql = `
        UPDATE weapons 
        SET weapon_name = ?, type = ?, rarity = ?, damage = ?, weight = ?, description = ?
        WHERE id = ?;
    `;

    db.query(sql, [weapon_name, type, rarity, Number(damage), Number(weight), description, id], (err, r) => {
        if (err) return res.status(500).json({ message: 'update fail', details: err });
        if (r.affectedRows === 0) return res.status(404).json({ message: 'not found' });
        res.status(200).json({ message: 'updated' });
    });
});

// delete weapon admin only
app.delete('/deleteweapon/:id', (req, res) => {
    const id = req.params.id;
    const role = req.body.role;
    if (role !== 'admin') return res.status(403).json({ message: 'forbidden' });

    db.query('DELETE FROM weapons WHERE id = ?;', [id], (err, r) => {
        if (err) return res.status(500).json({ message: 'delete fail', details: err });
        if (r.affectedRows === 0) return res.status(404).json({ message: 'not found' });
        res.status(200).json({ message: 'deleted' });
    });
});

// start server
app.listen(3001, () => console.log('server running 3001'));
