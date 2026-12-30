'use strict';

const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createServer } = require('../server.js');

const ROOT = path.join(__dirname, '..');
let server;
let base;

before(async () => {
  server = createServer();
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  await new Promise((resolve) => server.close(resolve));
});

test('GET / serves the app shell', async () => {
  const res = await fetch(`${base}/`);
  assert.equal(res.status, 200);
  assert.match(res.headers.get('content-type'), /text\/html/);
  const body = await res.text();
  assert.match(body, /ANICADE Academy/);
  assert.match(body, /app\.js/);
  assert.match(body, /styles\.css/);
});

test('GET /app.js and /styles.css are served with the right types', async () => {
  const js = await fetch(`${base}/app.js`);
  assert.equal(js.status, 200);
  assert.match(js.headers.get('content-type'), /javascript/);
  assert.match(await js.text(), /anicade-academy-os-progress-v1/);

  const css = await fetch(`${base}/styles.css`);
  assert.equal(css.status, 200);
  assert.match(css.headers.get('content-type'), /text\/css/);
  const cssBody = await css.text();
  assert.match(cssBody, /#0B1C2D/i);
  assert.match(cssBody, /#00BFFF/i);
  assert.match(cssBody, /#C6A85C/i);
});

test('GET /data/courses.json serves the catalogue', async () => {
  const res = await fetch(`${base}/data/courses.json`);
  assert.equal(res.status, 200);
  assert.match(res.headers.get('content-type'), /application\/json/);
  const data = await res.json();
  assert.ok(Array.isArray(data.courses));
  assert.ok(data.courses.length >= 2);
});

test('unknown paths return 404 and traversal is refused', async () => {
  const missing = await fetch(`${base}/no-such-page.html`);
  assert.equal(missing.status, 404);

  for (const attempt of ['/%2e%2e/%2e%2e/etc/passwd', '/data/../../etc/passwd', '/..%2fserver.js']) {
    const res = await fetch(`${base}${attempt}`);
    assert.ok(res.status === 403 || res.status === 404, `${attempt} -> ${res.status}`);
    const body = await res.text();
    assert.doesNotMatch(body, /root:/);
  }
});

test('only GET and HEAD are allowed', async () => {
  const res = await fetch(`${base}/`, { method: 'POST' });
  assert.equal(res.status, 405);
  const head = await fetch(`${base}/`, { method: 'HEAD' });
  assert.equal(head.status, 200);
});

test('courses.json schema: every course has real lessons and a valid quiz', () => {
  const data = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'courses.json'), 'utf8'));
  assert.ok(Array.isArray(data.courses) && data.courses.length >= 2, 'at least two sample courses');

  const courseIds = new Set();
  for (const course of data.courses) {
    assert.equal(typeof course.id, 'string');
    assert.ok(course.id.length > 0);
    assert.ok(!courseIds.has(course.id), `duplicate course id ${course.id}`);
    courseIds.add(course.id);
    assert.equal(typeof course.title, 'string');
    assert.ok(course.title.length > 0);
    assert.equal(typeof course.description, 'string');
    assert.ok(course.description.length > 0);
    assert.equal(typeof course.passMark, 'number');
    assert.ok(course.passMark > 0 && course.passMark <= 100);

    assert.ok(Array.isArray(course.lessons), `${course.id} lessons`);
    assert.ok(course.lessons.length >= 4, `${course.id} has at least 4 lessons`);
    const lessonIds = new Set();
    for (const lesson of course.lessons) {
      assert.equal(typeof lesson.id, 'string');
      assert.ok(!lessonIds.has(lesson.id), `duplicate lesson id ${lesson.id}`);
      lessonIds.add(lesson.id);
      assert.equal(typeof lesson.title, 'string');
      assert.ok(lesson.title.length > 0);
      assert.ok(Array.isArray(lesson.content) && lesson.content.length >= 2, `${lesson.id} has real content`);
      for (const paragraph of lesson.content) {
        assert.equal(typeof paragraph, 'string');
        assert.ok(paragraph.length > 40, `${lesson.id} paragraph is substantive`);
      }
    }

    assert.ok(Array.isArray(course.quiz), `${course.id} quiz`);
    assert.ok(course.quiz.length >= 3, `${course.id} quiz has questions`);
    for (const q of course.quiz) {
      assert.equal(typeof q.question, 'string');
      assert.ok(q.question.length > 0);
      assert.ok(Array.isArray(q.options) && q.options.length >= 2);
      assert.ok(Number.isInteger(q.answerIndex));
      assert.ok(q.answerIndex >= 0 && q.answerIndex < q.options.length, 'answerIndex in range');
      assert.equal(new Set(q.options).size, q.options.length, 'options are distinct');
    }
  }

  const titles = data.courses.map((c) => c.title);
  assert.ok(titles.includes('Computer Basics'));
  assert.ok(titles.includes('Web Development Starter'));
});
