# ANICADE Academy OS

A course platform v1 for ANICADE Academy, by ANICADE TECH (Zambia).
Zero dependencies: a plain Node.js static server plus a vanilla
JavaScript frontend in the ANICADE glass theme (navy `#0B1C2D`, cyan
`#00BFFF`, gold `#C6A85C`, Orbitron/Rajdhani).

## Run it

Requires Node.js 18 or newer. There is nothing to install.

```bash
node server.js
# ANICADE Academy OS running at http://localhost:3000
```

Set a different port with the `PORT` environment variable:

```bash
PORT=8080 node server.js
```

Open the printed address in a browser. Serve it over HTTP like this —
opening `index.html` directly as a file will not work, because the
app fetches `data/courses.json`.

## What works in v1

- **Course catalogue** loaded from `data/courses.json`, with search.
  Two sample courses ship in the box, each with real lesson content:
  - **Computer Basics** — 6 lessons (what a computer is, operating
    systems, files and folders, documents, internet and email,
    staying safe online) plus a 5-question quiz.
  - **Web Development Starter** — 6 lessons (how the web works,
    HTML, CSS, JavaScript, building a first page, publishing) plus a
    5-question quiz.
- **Lesson view** with previous/next navigation and a
  "mark lesson complete" toggle.
- **Quiz per course** — multiple choice, every question must be
  answered, instant scoring with per-question explanations, and a
  pass mark per course (70% in the sample courses). The best attempt
  is kept, so a weaker retake never removes a pass.
- **Progress saved in `localStorage`** on the learner's device:
  completed lessons, best quiz result, and the certificate name.
  A "My Progress" page summarises every course.
- **Certificate generation** — after passing a quiz, the learner
  enters their name and gets a printable HTML certificate showing
  name, course, date and quiz score. The print button opens the
  browser print dialog (choose "Save as PDF" there to keep a file).
- **Hash routing** (`#/`, `#/course/<id>`,
  `#/course/<id>/lesson/<lessonId>`, `#/course/<id>/quiz`,
  `#/course/<id>/certificate`, `#/progress`), so it works on any
  static host without rewrite rules.
- **Static server** (`server.js`) with correct content types,
  `HEAD` support, 404s, and path-traversal protection.

## Honest limitations of v1

- **No accounts or login.** Progress lives in one browser's
  `localStorage`. Clearing browser data loses it, and it does not
  follow a learner between phone and computer.
- **No payments or enrolment.** Every course in the catalogue is
  open to anyone who can open the site.
- **No tutor/admin dashboard.** Courses are edited by hand in
  `data/courses.json`; there is no course editor UI.
- **Certificates are self-printed HTML**, generated in the browser.
  They are not verified or signed by a server, so they are a
  completion keepsake, not a tamper-proof credential.
- **Quiz answers ship to the browser** inside `courses.json` (that is
  how client-side scoring works), so this is for learning, not for
  high-stakes exams.
- Fonts load from Google Fonts; offline, the page falls back to
  system fonts and still works.

## Roadmap (not built yet)

- Learner accounts with server-side progress sync across devices.
- Payments and paid enrolment (mobile money first, for Zambia).
- Tutor dashboard: course editor, learner list, results overview.
- Server-verified certificates with a public verification page.
- More courses, downloadable lesson notes, and offline support.

None of the roadmap items exist in this version — the list above is
the plan, not a feature claim.

## Adding a course

Add an entry to the `courses` array in `data/courses.json`:

```json
{
  "id": "my-course",
  "title": "My Course",
  "category": "IT Foundations",
  "level": "Beginner",
  "description": "One or two sentences about the course.",
  "passMark": 70,
  "lessons": [
    {
      "id": "first-lesson",
      "title": "First Lesson",
      "durationMinutes": 10,
      "content": ["First paragraph.", "Second paragraph."],
      "keyPoints": ["The main takeaway."]
    }
  ],
  "quiz": [
    {
      "question": "What is 2 + 2?",
      "options": ["3", "4", "5"],
      "answerIndex": 1,
      "explanation": "2 + 2 = 4."
    }
  ]
}
```

Course and lesson `id`s must be unique within their scope, and
`answerIndex` must point at the correct option. The test suite
validates this schema.

## Project layout

```
server.js            zero-dependency static server (PORT env)
index.html           app shell
styles.css           ANICADE glass theme + print styles
app.js               hash router, views, quiz scoring, localStorage
data/courses.json    course catalogue, lessons and quizzes
test/smoke.test.js   server smoke tests + catalogue schema validation
```

## Tests

```bash
npm test
```

Runs `node --check` on the JavaScript, then the `node --test` smoke
suite: it starts the server on an ephemeral port and checks `/`,
`/app.js`, `/styles.css`, `/data/courses.json`, 404 handling,
path-traversal refusal, method handling, and the full
`courses.json` schema (lessons and quizzes present and valid for
every course).

## License

MIT — Copyright (c) 2026 Tresfor / ANICADE TECH. See [LICENSE](LICENSE).
