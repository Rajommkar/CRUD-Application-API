# Student Records: CRUD Application API

Node.js, Express 5, MongoDB (Mongoose 9) and a web page to manage student records.

## Run it
Needs Node.js 22.9+ and MongoDB (local, Atlas, or `docker run -d -p 27017:27017 mongo`).

```bash
npm install
cp .env.example .env   # edit MONGODB_URI if you use Atlas
npm start              # http://localhost:3000
```

## Data model
`name` (max 100), `email` (valid, unique), `course` (max 100), `year` (whole number 1–5), plus `createdAt` and `updatedAt`.

## API

| Method | Path | Purpose | Success |
|---|---|---|---|
| GET | `/api/students?search=&page=&limit=` | List, search, paginate | 200 |
| POST | `/api/students` | Create | 201 |
| GET | `/api/students/:id` | Read one | 200 |
| PUT | `/api/students/:id` | Replace all editable fields | 200 |
| PATCH | `/api/students/:id` | Change some fields | 200 |
| DELETE | `/api/students/:id` | Delete | 204 |

Errors: 400 invalid input, 404 not found, 405 wrong method, 409 duplicate email, 415 not JSON.

## Architecture decisions
- **Resource-based URLs:** the path names the resource (`/students`) and the HTTP method names the action.
- **Stateless:** each request carries everything it needs, including page and search.
- **PUT and PATCH:** PUT requires every editable field; PATCH takes only what changes.
- **Status codes:** POST returns 201 with a `Location` header. API responses are marked `no-store` so records are not stale.
- **Layers:** model, routes and server startup are separate, so tests can import the app.
- **Unique email in the database:** an index prevents duplicates even when two requests arrive together.

## Design challenges
- Mongoose converts types silently, so the route checks them first.
- Search text could be read as a regular expression, so it is escaped.
- Deleting the last record on a page leaves it empty, so the page steps back.
- Stored text could inject HTML, so the page uses `textContent`.

## Testing
With MongoDB running, run `npm test`. It uses and then drops the `student_test` database.

Manual check: add, edit, search and delete a student on the web page, then add the same email twice.

```bash
curl -i -X POST http://localhost:3000/api/students -H "Content-Type: application/json" \
  -d '{"name":"Ravi","email":"ravi@example.com","course":"ECE","year":1}'
```

## Limitations
No login, so do not store real student data on a public server. Search scans the collection, which suits small data sets. This API does not include hypermedia links.

## References
- https://restfulapi.net/
- https://mongoosejs.com/docs/guide.html
- https://expressjs.com/en/guide/routing/
