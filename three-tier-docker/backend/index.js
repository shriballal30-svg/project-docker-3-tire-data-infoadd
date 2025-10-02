const express = require('express');
const mysql = require('mysql2/promise');
const cors = require('cors');

const app = express();
app.use(express.json());
app.use(cors()); // safe even if nginx proxies

const DB_HOST = process.env.DB_HOST || 'todo-db';
const DB_USER = process.env.DB_USER || 'admin';
const DB_PASSWORD = process.env.DB_PASSWORD || 'password';
const DB_NAME = process.env.DB_NAME || 'todos_db';
const DB_PORT = process.env.DB_PORT || 3306;

let pool = null;

async function initDb() {
  let tries = 12;
  while (tries--) {
    try {
      pool = mysql.createPool({
        host: DB_HOST,
        user: DB_USER,
        password: DB_PASSWORD,
        database: DB_NAME,
        port: DB_PORT,
        waitForConnections: true,
        connectionLimit: 10,
      });
      await pool.query('SELECT 1');
      console.log('Connected to MySQL');
      return;
    } catch (err) {
      console.log('DB not ready, retrying in 3s...', err.message);
      await new Promise(r => setTimeout(r, 3000));
    }
  }
  console.error('Could not connect to DB - exiting');
  process.exit(1);
}

app.post('/api/users', async (req, res) => {
  try {
    const { name, phone, place, age } = req.body;
    if (!name || !phone) return res.status(400).json({ error: 'name and phone required' });
    const [result] = await pool.execute(
      'INSERT INTO users (name, phone, place, age) VALUES (?, ?, ?, ?)',
      [name, phone, place || null, age || null]
    );
    res.json({ success: true, id: result.insertId });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

app.get('/health', (req, res) => res.send('ok'));

const PORT = process.env.PORT || 3001;
initDb().then(() => app.listen(PORT, () => console.log('Backend listening on', PORT)));
