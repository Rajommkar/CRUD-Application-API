import express from 'express';
import { fileURLToPath } from 'node:url';
import students from './routes/students.js';

const app = express();
app.use(express.json({ limit: '10kb' }));
app.use(express.static(fileURLToPath(new URL('../public', import.meta.url))));
app.use('/api', (req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });
app.use('/api/students', students);

app.use((err, req, res, next) => {
  let status = err.status ?? 500;
  let message = err.message;
  if (err.name === 'ValidationError') status = 400;
  if (err.code === 11000) [status, message] = [409, 'That email is already registered'];
  if (status === 500) { console.error(err); message = 'Server error'; }
  res.status(status).json({ error: message });
});

export default app;
