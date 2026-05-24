'use strict';
const express = require('express');
const multer  = require('multer');
const path    = require('path');
const fs      = require('fs');

const app  = express();
const PORT = process.env.PORT || 3000;

const IMAGES_DIR   = path.join(__dirname, 'public', 'images');
const UPLOADS_DIR  = path.join(__dirname, 'uploads');
const COMMENTS_FILE = path.join(__dirname, 'comments.json');

fs.mkdirSync(IMAGES_DIR,  { recursive: true });
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

// Init comments file
if (!fs.existsSync(COMMENTS_FILE)) {
  fs.writeFileSync(COMMENTS_FILE, JSON.stringify([]));
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOADS_DIR),
  filename:    (req, file, cb) => cb(null, 'trombi.pdf')
});
const upload = multer({ storage, limits: { fileSize: 300 * 1024 * 1024 } });

app.use(express.static(path.join(__dirname, 'public')));
app.use(express.json({ limit: '2mb' }));

// ── GET /api/comments?page=1&limit=30 ────────────────────────────
app.get('/api/comments', (req, res) => {
  try {
    const page  = Math.max(1, parseInt(req.query.page)  || 1);
    const limit = Math.min(50, parseInt(req.query.limit) || 30);
    const raw   = fs.readFileSync(COMMENTS_FILE, 'utf-8');
    const all   = JSON.parse(raw);
    const total = all.length;
    const pages = Math.ceil(total / limit);
    // Newest first
    const sorted = [...all].reverse();
    const items  = sorted.slice((page - 1) * limit, page * limit);
    res.json({ items, total, page, pages });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// ── POST /api/comments ────────────────────────────────────────────
app.post('/api/comments', (req, res) => {
  try {
    const { text } = req.body;
    if (!text || !text.trim()) return res.status(400).json({ error: 'Commentaire vide.' });
    if (text.trim().length > 500) return res.status(400).json({ error: 'Trop long (500 caractères max).' });

    const raw  = fs.readFileSync(COMMENTS_FILE, 'utf-8');
    const all  = JSON.parse(raw);
    const comment = {
      id:   Date.now() + Math.random().toString(36).slice(2),
      text: text.trim().slice(0, 500),
      date: new Date().toISOString(),
    };
    all.push(comment);
    fs.writeFileSync(COMMENTS_FILE, JSON.stringify(all, null, 2));
    res.json({ ok: true, comment });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// ── Images status ─────────────────────────────────────────────────
app.get('/api/images-status', (req, res) => {
  const files = fs.existsSync(IMAGES_DIR)
    ? fs.readdirSync(IMAGES_DIR).filter(f => /\.(jpg|jpeg|png)$/i.test(f))
    : [];
  res.json({ count: files.length });
});

// ── PDF upload ────────────────────────────────────────────────────
app.post('/api/upload-pdf', upload.single('pdf'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Aucun PDF reçu.' });
  res.json({ ok: true, size: req.file.size });
});

app.post('/api/extract-pdf', async (req, res) => {
  const pdfPath = path.join(UPLOADS_DIR, 'trombi.pdf');
  if (!fs.existsSync(pdfPath))
    return res.status(400).json({ error: 'PDF non trouvé.' });
  const { spawn } = require('child_process');
  const pythonCmd = process.platform === 'win32' ? 'python' : 'python3';
  const proc = spawn(pythonCmd, [path.join(__dirname, 'server', 'extract_pdf.py'), pdfPath, IMAGES_DIR]);
  let stdout = '', stderr = '';
  proc.stdout.on('data', d => stdout += d.toString());
  proc.stderr.on('data', d => stderr += d.toString());
  proc.on('close', code => {
    if (code !== 0) return res.status(500).json({ error: stderr.slice(0, 400) });
    try { res.json({ ok: true, ...JSON.parse(stdout.trim()) }); }
    catch(e) { res.json({ ok: true, message: stdout.trim() }); }
  });
  proc.on('error', err => res.status(500).json({ error: 'Python non disponible: ' + err.message }));
});

app.listen(PORT, () => {
  const imgCount = fs.existsSync(IMAGES_DIR)
    ? fs.readdirSync(IMAGES_DIR).filter(f => /\.(jpg|jpeg|png)$/i.test(f)).length : 0;
  console.log(`\n✅  Fine Shyt Finder  →  http://localhost:${PORT}`);
  console.log(`    1367 élèves | ${imgCount} photos\n`);
});
