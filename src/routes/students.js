import { Router } from 'express';
import Student from '../models/Student.js';

const router = Router();
const TYPES = { name: 'string', email: 'string', course: 'string', year: 'number' };
const fail = (status, message) => Object.assign(new Error(message), { status });

// full = true means every field is required (POST and PUT)
function readBody(req, full) {
  if (!req.is('application/json')) throw fail(415, 'Content-Type must be application/json');
  const body = req.body;
  if (!body || Array.isArray(body) || !Object.keys(body).length) throw fail(400, 'Send a JSON object with fields');
  for (const [key, value] of Object.entries(body)) {
    if (!Object.hasOwn(TYPES, key)) throw fail(400, `Unknown field: ${key}`);
    if (typeof value !== TYPES[key]) throw fail(400, `${key} must be a ${TYPES[key]}`);
  }
  const missing = Object.keys(TYPES).filter((key) => !Object.hasOwn(body, key));
  if (full && missing.length) throw fail(400, `Missing: ${missing.join(', ')}`);
  return body;
}

async function findStudent(id) {
  if (!/^[a-f\d]{24}$/i.test(id)) throw fail(400, 'Invalid id');
  const student = await Student.findById(id);
  if (!student) throw fail(404, 'Student not found');
  return student;
}

const update = (full) => async (req, res) => {
  const changes = readBody(req, full);
  const student = await findStudent(req.params.id);
  student.set(changes);
  res.json(await student.save());
};

const notAllowed = (allow) => (req, res) => {
  res.set('Allow', allow).status(405).json({ error: 'Method not allowed' });
};

router.route('/')
  .get(async (req, res) => {
    const { search = '', page = '1', limit = '10' } = req.query;
    const p = Number(page), l = Number(limit);
    if (typeof search !== 'string' || !Number.isInteger(p) || p < 1 || p > 1e6 ||
        !Number.isInteger(l) || l < 1 || l > 100) throw fail(400, 'Invalid query');
    // Escape so the search text is matched literally
    const text = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const filter = text ? { $or: ['name', 'email', 'course'].map((f) => ({ [f]: new RegExp(text, 'i') })) } : {};
    const [data, total] = await Promise.all([
      Student.find(filter).sort({ createdAt: -1, _id: -1 }).skip((p - 1) * l).limit(l),
      Student.countDocuments(filter),
    ]);
    res.json({ data, total, page: p, pages: Math.max(1, Math.ceil(total / l)) });
  })
  .post(async (req, res) => {
    const student = await Student.create(readBody(req, true));
    res.location(`${req.baseUrl}/${student.id}`).status(201).json(student);
  })
  .all(notAllowed('GET, POST'));

router.route('/:id')
  .get(async (req, res) => res.json(await findStudent(req.params.id)))
  .put(update(true))
  .patch(update(false))
  .delete(async (req, res) => {
    await (await findStudent(req.params.id)).deleteOne();
    res.status(204).end();
  })
  .all(notAllowed('GET, PUT, PATCH, DELETE'));

export default router;
