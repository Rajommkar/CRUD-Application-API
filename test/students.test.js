import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import app from '../src/app.js';
import Student from '../src/models/Student.js';

let server, base;
const send = (path, method = 'GET', body) =>
  fetch(base + path, { method, headers: body && { 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) });
const asha = { name: 'Asha', email: 'asha@example.com', course: 'CSE', year: 2 };

before(async () => {
  // A separate database, so real records are safe
  await mongoose.connect(process.env.MONGODB_URI ?? 'mongodb://127.0.0.1:27017', { dbName: 'student_test' });
  await Student.init(); // wait for the unique email index
  server = app.listen(0);
  base = `http://localhost:${server.address().port}/api/students`;
});

after(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
  server.close();
});

test('create, read, update, delete', async () => {
  const created = await send('', 'POST', asha);
  assert.equal(created.status, 201);
  const { id } = await created.json();
  assert.equal((await send('', 'POST', asha)).status, 409);
  assert.equal((await (await send('?search=ash')).json()).total, 1);
  const updated = await (await send(`/${id}`, 'PATCH', { year: 3 })).json();
  assert.equal(updated.year, 3);
  assert.equal((await send(`/${id}`, 'PUT', { name: 'Only a name' })).status, 400);
  assert.equal((await send(`/${id}`, 'DELETE')).status, 204);
  assert.equal((await send(`/${id}`)).status, 404);
});

test('rejects bad input', async () => {
  for (const change of [{ name: '  ' }, { email: 'bad' }, { year: 9 }, { year: '2' }, { extra: 'x' }]) {
    assert.equal((await send('', 'POST', { ...asha, ...change })).status, 400, JSON.stringify(change));
  }
  assert.equal((await send('/abc')).status, 400);
});
