const express = require('express');
const fs = require('fs').promises;
const path = require('path');
const cors = require('cors');
const { exec } = require('child_process');

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());
app.use(express.static('public'));

const TARGET_FOLDERS = ['node_modules', 'dist', 'build', '.next'];

// דילוג על תיקיות מערכת כבדות, סביבות מותקנות ותיקיית המנקה כדי למנוע באגים ופגיעה בליבה
const IGNORE_DIRS = [
    'windows',
    'program files',
    'program files (x86)',
    'programdata',
    'appdata',
    '$recycle.bin',
    'system volume information',
    'temp',
    'flutter',       // מניעת פגיעה ב-Flutter SDK
    'android-33',    // מניעת פגיעה ב-Android SDK
    'android-34',
    'android-35',
    'venv',          // סביבות עבודה של Python
    '.venv',
    'cleaner'        // המנקה עצמו - לא למחוק את עצמנו
];

async function getFolderSize(dirPath) {
    let totalSize = 0;
    const stack = [dirPath];

    while (stack.length > 0) {
        const currentPath = stack.pop();
        try {
            const entries = await fs.readdir(currentPath, { withFileTypes: true });
            for (const entry of entries) {
                const fullPath = path.join(currentPath, entry.name);
                if (entry.isDirectory()) {
                    stack.push(fullPath);
                } else if (entry.isFile()) {
                    const stats = await fs.stat(fullPath).catch(() => null);
                    if (stats) totalSize += stats.size;
                }
            }
        } catch (e) { }
    }
    return totalSize;
}

function getWindowsDrives() {
    return new Promise((resolve) => {
        exec('wmic logicaldisk get name', (error, stdout) => {
            if (error) {
                return resolve(['C:\\']);
            }
            const drives = stdout.split('\n')
                .filter(line => /[A-Z]:/.test(line))
                .map(line => line.trim() + '\\');
            resolve(drives);
        });
    });
}

app.get('/api/scan', async (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');

    res.write(`data: ${JSON.stringify({ type: 'start' })}\n\n`);

    const drives = await getWindowsDrives();
    const stack = [...drives];
    let pendingSizeCalculations = 0;
    let isScanning = true;

    const checkFinished = () => {
        if (!isScanning && pendingSizeCalculations === 0) {
            res.write(`data: ${JSON.stringify({ type: 'done' })}\n\n`);
            res.end();
        }
    };

    while (stack.length > 0) {
        await new Promise(r => setTimeout(r, 0)); // שחרור ה־Event Loop

        const current = stack.pop();
        try {
            const entries = await fs.readdir(current, { withFileTypes: true });
            for (const entry of entries) {
                if (entry.isDirectory()) {
                    const lcName = entry.name.toLowerCase();
                    // בדיקה האם זו תיקייה שאנחנו אמורים להתעלם ממנה
                    if (IGNORE_DIRS.some(ignored => lcName === ignored || lcName.includes('android-'))) continue;
                    // חסימה נוספת למניעת קריסת ה־flutter, Android ו-Public בתוך נתיבים
                    if (current.toLowerCase().includes('\\flutter\\') || current.toLowerCase().includes('\\public\\sources\\')) continue;
                    if (current.toLowerCase().includes('\\venv\\') || current.toLowerCase().includes('\\.venv\\')) continue;

                    if (TARGET_FOLDERS.includes(entry.name)) {
                        const fullPath = path.join(current, entry.name);
                        const id = Buffer.from(fullPath).toString('base64');

                        // הגנה נוספת למונע מחיקת המנקה במקרה והשם שלו שונה
                        if (fullPath.replace(/\\/g, '/').includes('/cleaner/node_modules')) continue;

                        res.write(`data: ${JSON.stringify({ type: 'found', id, path: fullPath, name: entry.name })}\n\n`);

                        pendingSizeCalculations++;
                        getFolderSize(fullPath).then(size => {
                            res.write(`data: ${JSON.stringify({ type: 'size', id, size })}\n\n`);
                            pendingSizeCalculations--;
                            checkFinished();
                        });
                    } else if (!entry.name.startsWith('.')) {
                        stack.push(path.join(current, entry.name));
                    }
                }
            }
        } catch (e) {
            // התעלמות מתיקיות חסומות
        }
    }

    isScanning = false;
    checkFinished();
});

app.post('/api/delete', async (req, res) => {
    const { paths } = req.body;
    if (!paths || !Array.isArray(paths)) return res.status(400).json({ error: 'Paths array is required' });

    const results = [];
    for (const dirPath of paths) {
        try {
            // בטיחות נוספת בצד השרת למניעת מחיקת המנקה שלנו או flutter
            if (dirPath.toLowerCase().includes('\\cleaner\\node_modules') ||
                dirPath.toLowerCase().includes('\\flutter\\')) {
                results.push({ path: dirPath, status: 'error', error: 'Protected directory' });
                continue;
            }

            await fs.rm(dirPath, { recursive: true, force: true });
            results.push({ path: dirPath, status: 'success' });
        } catch (e) {
            results.push({ path: dirPath, status: 'error', error: e.message });
        }
    }
    res.json({ results });
});

app.listen(PORT, () => {
    console.log(`🚀 Cleaner API is running on http://localhost:${PORT}`);
});
