const $ = (s) => document.querySelector(s);
const form = $('#form');
let page = 1;
let editingId = null;

async function api(path = '', method = 'GET', body) {
  const res = await fetch('/api/students' + path, {
    method,
    headers: body && { 'Content-Type': 'application/json' },
    body: body && JSON.stringify(body),
  });
  const data = res.status === 204 ? null : await res.json();
  if (!res.ok) throw new Error(data.error);
  return data;
}

async function load() {
  const query = new URLSearchParams({ search: $('#search').value, page });
  const result = await api(`?${query}`);
  if (page > result.pages) { page = result.pages; return load(); }
  $('#rows').replaceChildren(...result.data.map(row));
  $('#info').textContent = `Page ${page} of ${result.pages}, ${result.total} records`;
  $('#prev').disabled = page === 1;
  $('#next').disabled = page === result.pages;
}

async function run(action, done = '') {
  try {
    await action?.();
    await load();
    $('#message').textContent = done;
  } catch (err) {
    $('#message').textContent = err.message;
  }
}

// textContent keeps stored text from being read as HTML
function row(student) {
  const tr = document.createElement('tr');
  for (const key of ['name', 'email', 'course', 'year']) tr.insertCell().textContent = student[key];
  const actions = tr.insertCell();
  const button = (label, onclick) => actions.append(Object.assign(document.createElement('button'), { textContent: label, onclick }));
  button('Edit', () => {
    for (const key of ['name', 'email', 'course', 'year']) form.elements[key].value = student[key];
    editingId = student.id;
    $('#save').textContent = 'Save changes';
    form.elements.name.focus();
  });
  button('Delete', () => confirm(`Delete ${student.name}?`) && run(async () => {
    await api(`/${student.id}`, 'DELETE');
    if (editingId === student.id) form.reset();
  }, 'Student deleted'));
  return tr;
}

form.onreset = () => { editingId = null; $('#save').textContent = 'Add student'; };
form.onsubmit = (e) => {
  e.preventDefault();
  const body = Object.fromEntries(new FormData(form));
  body.year = Number(body.year);
  run(async () => {
    await api(editingId ? `/${editingId}` : '', editingId ? 'PUT' : 'POST', body);
    form.reset();
  }, editingId ? 'Changes saved' : 'Student added');
};
$('#search').oninput = () => { page = 1; run(); };
$('#prev').onclick = () => { page--; run(); };
$('#next').onclick = () => { page++; run(); };
run();
