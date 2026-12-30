// Shared semaphore so agents do not swamp the machine. import {slot} from './heavy.mjs'
import fs from 'fs'; import os from 'os'; import path from 'path'; import { fileURLToPath } from 'url';
const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'shots', '.slots'); fs.mkdirSync(dir, { recursive: true }); const MAX = +(process.env.SLOTS ?? 4);
/** fewer browsers while the machine is busy with other work */
const limit = () => os.loadavg()[0] > os.cpus().length * 2 ? Math.min(2, MAX) : MAX;
export async function slot() { for (;;) { const n = limit(); for (let i = 0; i < n; i++) { const f = path.join(dir, 's' + i); try { fs.writeFileSync(f, String(process.pid), { flag: 'wx' }); const rel = () => { try { fs.unlinkSync(f); } catch {} }; process.on('exit', rel); process.on('SIGINT', () => process.exit(1)); process.on('SIGTERM', () => process.exit(1)); return rel; } catch { try { const pid = +fs.readFileSync(f, 'utf8'); if (pid) try { process.kill(pid, 0); } catch { fs.unlinkSync(f); } } catch {} } } await new Promise(r => setTimeout(r, 300)); } }
