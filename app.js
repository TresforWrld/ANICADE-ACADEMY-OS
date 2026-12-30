'use strict';

/**
 * ANICADE Academy OS v1 — vanilla JS frontend.
 *
 * Hash routing:
 *   #/                              course catalogue
 *   #/course/<courseId>             course detail + lesson list
 *   #/course/<courseId>/lesson/<id> lesson view
 *   #/course/<courseId>/quiz        course quiz
 *   #/course/<courseId>/certificate certificate (after passing the quiz)
 *   #/progress                      my progress overview
 *
 * Progress is saved in localStorage on this device only. There are no
 * accounts in v1, so progress does not follow the learner between
 * devices. See README.md.
 */

var STORAGE_KEY = 'anicade-academy-os-progress-v1';
var appEl = document.getElementById('app');
var courses = [];

function escapeHtml(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function loadProgress() {
  try {
    var raw = window.localStorage.getItem(STORAGE_KEY);
    var parsed = raw ? JSON.parse(raw) : null;
    if (parsed && typeof parsed === 'object') {
      return {
        name: typeof parsed.name === 'string' ? parsed.name : '',
        completed: parsed.completed && typeof parsed.completed === 'object' ? parsed.completed : {},
        quiz: parsed.quiz && typeof parsed.quiz === 'object' ? parsed.quiz : {},
      };
    }
  } catch (err) {
    /* localStorage unavailable (private mode etc.) — run without saving */
  }
  return { name: '', completed: {}, quiz: {} };
}

function saveProgress(progress) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch (err) {
    /* saving is best-effort in v1 */
  }
}

function findCourse(courseId) {
  for (var i = 0; i < courses.length; i++) {
    if (courses[i].id === courseId) return courses[i];
  }
  return null;
}

function completedLessons(progress, course) {
  var done = progress.completed[course.id] || [];
  return course.lessons.filter(function (lesson) { return done.indexOf(lesson.id) !== -1; }).length;
}

function coursePercent(progress, course) {
  if (!course.lessons.length) return 0;
  return Math.round((completedLessons(progress, course) / course.lessons.length) * 100);
}

function quizResult(progress, course) {
  return progress.quiz[course.id] || null;
}

function progressBar(percent) {
  return '<div class="progress-track" role="progressbar" aria-valuenow="' + percent +
    '" aria-valuemin="0" aria-valuemax="100"><div class="progress-fill" style="width:' +
    percent + '%"></div></div>';
}

/* ---------------- Views ---------------- */

function viewHome() {
  var progress = loadProgress();
  var cards = courses.map(function (course) {
    var pct = coursePercent(progress, course);
    var result = quizResult(progress, course);
    var quizLine = result
      ? (result.passed
          ? '<span class="result-pass">Quiz passed (' + result.percent + '%)</span>'
          : '<span class="result-fail">Quiz best: ' + result.percent + '% — pass mark ' + course.passMark + '%</span>')
      : 'Quiz pass mark: ' + course.passMark + '%';
    return '<article class="card course-card" data-search="' +
      escapeHtml((course.title + ' ' + course.category + ' ' + course.description).toLowerCase()) + '">' +
      '<span class="tag">' + escapeHtml(course.category) + '</span>' +
      '<h2>' + escapeHtml(course.title) + '</h2>' +
      '<p>' + escapeHtml(course.description) + '</p>' +
      '<p class="meta">' + escapeHtml(course.level) + ' · ' + course.lessons.length +
      ' lessons · ' + course.quiz.length + ' quiz questions</p>' +
      progressBar(pct) +
      '<p class="meta">' + pct + '% complete · ' + quizLine + '</p>' +
      '<div class="btn-row"><a class="btn" href="#/course/' + encodeURIComponent(course.id) + '">' +
      (pct > 0 ? 'Continue course' : 'Start course') + '</a></div></article>';
  }).join('');

  appEl.innerHTML =
    '<section class="hero"><h1>Learn. Build. <span class="gold">Grow.</span></h1>' +
    '<p>Practical IT and web development courses from ANICADE Academy, ANICADE TECH — Zambia. ' +
    'Work through the lessons, pass the quiz, and earn your certificate.</p></section>' +
    '<label class="field" for="course-search">Search courses</label>' +
    '<input type="text" id="course-search" placeholder="e.g. computer, web, HTML" autocomplete="off">' +
    '<section class="course-grid" id="course-grid">' + cards + '</section>' +
    '<p class="muted" id="no-results" hidden>No courses match your search.</p>';

  var search = document.getElementById('course-search');
  search.addEventListener('input', function () {
    var term = search.value.trim().toLowerCase();
    var visible = 0;
    document.querySelectorAll('#course-grid .course-card').forEach(function (card) {
      var show = !term || card.getAttribute('data-search').indexOf(term) !== -1;
      card.hidden = !show;
      if (show) visible++;
    });
    document.getElementById('no-results').hidden = visible !== 0;
  });
}

function viewCourse(course) {
  var progress = loadProgress();
  var done = progress.completed[course.id] || [];
  var pct = coursePercent(progress, course);
  var result = quizResult(progress, course);

  var lessons = course.lessons.map(function (lesson, index) {
    var isDone = done.indexOf(lesson.id) !== -1;
    return '<li><a href="#/course/' + encodeURIComponent(course.id) + '/lesson/' +
      encodeURIComponent(lesson.id) + '"><span>' + (index + 1) + '. ' + escapeHtml(lesson.title) +
      ' <span class="meta">(' + lesson.durationMinutes + ' min)</span></span>' +
      (isDone ? '<span class="done-badge">Completed</span>' : '<span class="todo-badge">Not started</span>') +
      '</a></li>';
  }).join('');

  var quizLine = result
    ? (result.passed
        ? '<span class="result-pass">Passed with ' + result.percent + '%</span> on ' + escapeHtml(result.date)
        : '<span class="result-fail">Best score ' + result.percent + '%</span> — pass mark is ' + course.passMark + '%. Try again!')
    : 'Not attempted yet. Pass mark: ' + course.passMark + '%.';

  appEl.innerHTML =
    '<p><a href="#/">&larr; All courses</a></p>' +
    '<section class="card"><span class="tag">' + escapeHtml(course.category) + '</span>' +
    '<h1>' + escapeHtml(course.title) + '</h1>' +
    '<p>' + escapeHtml(course.description) + '</p>' +
    '<p class="meta">' + escapeHtml(course.level) + ' · ' + course.lessons.length + ' lessons</p>' +
    progressBar(pct) + '<p class="meta">' + pct + '% of lessons complete</p>' +
    '<h2>Lessons</h2><ol class="lesson-list">' + lessons + '</ol>' +
    '<h2>Course quiz</h2><p>' + quizLine + '</p>' +
    '<div class="btn-row"><a class="btn" href="#/course/' + encodeURIComponent(course.id) + '/quiz">' +
    (result ? 'Retake quiz' : 'Take the quiz') + '</a>' +
    (result && result.passed
      ? '<a class="btn btn-gold" href="#/course/' + encodeURIComponent(course.id) + '/certificate">View certificate</a>'
      : '') +
    '</div></section>';
}

function viewLesson(course, lesson) {
  var progress = loadProgress();
  var done = progress.completed[course.id] || [];
  var isDone = done.indexOf(lesson.id) !== -1;
  var index = course.lessons.indexOf(lesson);
  var prev = course.lessons[index - 1];
  var next = course.lessons[index + 1];

  var paragraphs = lesson.content.map(function (p) { return '<p>' + escapeHtml(p) + '</p>'; }).join('');
  var keyPoints = (lesson.keyPoints || []).map(function (point) {
    return '<li>' + escapeHtml(point) + '</li>';
  }).join('');

  appEl.innerHTML =
    '<p><a href="#/course/' + encodeURIComponent(course.id) + '">&larr; ' + escapeHtml(course.title) + '</a></p>' +
    '<article class="card"><p class="meta">Lesson ' + (index + 1) + ' of ' + course.lessons.length +
    ' · about ' + lesson.durationMinutes + ' minutes</p>' +
    '<h1>' + escapeHtml(lesson.title) + '</h1>' +
    '<div class="lesson-body">' + paragraphs + '</div>' +
    (keyPoints ? '<div class="key-points"><h3>Key points</h3><ul>' + keyPoints + '</ul></div>' : '') +
    '<div class="btn-row">' +
    '<button type="button" class="btn' + (isDone ? ' btn-ghost' : '') + '" id="toggle-complete">' +
    (isDone ? 'Completed — tap to undo' : 'Mark lesson complete') + '</button>' +
    (prev ? '<a class="btn btn-ghost" href="#/course/' + encodeURIComponent(course.id) + '/lesson/' +
      encodeURIComponent(prev.id) + '">&larr; Previous</a>' : '') +
    (next ? '<a class="btn btn-ghost" href="#/course/' + encodeURIComponent(course.id) + '/lesson/' +
      encodeURIComponent(next.id) + '">Next lesson &rarr;</a>'
      : '<a class="btn btn-gold" href="#/course/' + encodeURIComponent(course.id) + '/quiz">Take the quiz &rarr;</a>') +
    '</div></article>';

  document.getElementById('toggle-complete').addEventListener('click', function () {
    var current = loadProgress();
    var list = current.completed[course.id] || [];
    if (list.indexOf(lesson.id) === -1) {
      list.push(lesson.id);
    } else {
      list = list.filter(function (id) { return id !== lesson.id; });
    }
    current.completed[course.id] = list;
    saveProgress(current);
    viewLesson(course, lesson);
  });
}

function viewQuiz(course) {
  var questions = course.quiz.map(function (q, qi) {
    var options = q.options.map(function (option, oi) {
      return '<label class="option" data-q="' + qi + '" data-o="' + oi + '">' +
        '<input type="radio" name="q' + qi + '" value="' + oi + '"> ' + escapeHtml(option) + '</label>';
    }).join('');
    return '<fieldset class="quiz-question" style="border:0;padding:0;margin-left:0;margin-right:0">' +
      '<legend>' + (qi + 1) + '. ' + escapeHtml(q.question) + '</legend>' + options +
      '<p class="explanation" id="explanation-' + qi + '" hidden></p></fieldset>';
  }).join('');

  appEl.innerHTML =
    '<p><a href="#/course/' + encodeURIComponent(course.id) + '">&larr; ' + escapeHtml(course.title) + '</a></p>' +
    '<section class="card"><h1>' + escapeHtml(course.title) + ' — Quiz</h1>' +
    '<p class="meta">' + course.quiz.length + ' questions · pass mark ' + course.passMark +
    '% · answer every question, then submit.</p>' +
    '<form id="quiz-form">' + questions +
    '<p class="result-fail" id="quiz-error" hidden>Please answer every question before submitting.</p>' +
    '<div id="quiz-result" aria-live="polite"></div>' +
    '<div class="btn-row"><button type="submit" class="btn" id="quiz-submit">Submit answers</button>' +
    '<button type="button" class="btn btn-ghost" id="quiz-retake" hidden>Retake quiz</button></div>' +
    '</form></section>';

  document.getElementById('quiz-retake').addEventListener('click', function () { viewQuiz(course); });

  document.getElementById('quiz-form').addEventListener('submit', function (event) {
    event.preventDefault();
    var answers = course.quiz.map(function (_, qi) {
      var chosen = document.querySelector('input[name="q' + qi + '"]:checked');
      return chosen ? Number(chosen.value) : null;
    });
    var errorEl = document.getElementById('quiz-error');
    if (answers.indexOf(null) !== -1) {
      errorEl.hidden = false;
      return;
    }
    errorEl.hidden = true;

    var score = 0;
    course.quiz.forEach(function (q, qi) {
      var correct = answers[qi] === q.answerIndex;
      if (correct) score++;
      document.querySelectorAll('.option[data-q="' + qi + '"]').forEach(function (label) {
        var oi = Number(label.getAttribute('data-o'));
        if (oi === q.answerIndex) label.classList.add('correct');
        else if (oi === answers[qi]) label.classList.add('wrong');
        label.querySelector('input').disabled = true;
      });
      var explanation = document.getElementById('explanation-' + qi);
      explanation.textContent = (correct ? 'Correct. ' : 'Not quite. ') + (q.explanation || '');
      explanation.hidden = false;
    });

    var percentScore = Math.round((score / course.quiz.length) * 100);
    var passed = percentScore >= course.passMark;
    var today = new Date().toISOString().slice(0, 10);

    var progress = loadProgress();
    var previous = progress.quiz[course.id];
    // Keep the best attempt, so a weaker retake never removes a pass.
    if (!previous || percentScore >= previous.percent) {
      progress.quiz[course.id] = {
        score: score,
        total: course.quiz.length,
        percent: percentScore,
        passed: passed,
        date: today,
      };
      saveProgress(progress);
    }

    document.getElementById('quiz-result').innerHTML =
      '<p class="' + (passed ? 'result-pass' : 'result-fail') + '">You scored ' + score +
      ' out of ' + course.quiz.length + ' (' + percentScore + '%). ' +
      (passed ? 'Congratulations — you passed!' : 'The pass mark is ' + course.passMark + '%. Review the lessons and try again.') +
      '</p>' +
      (passed
        ? '<div class="btn-row"><a class="btn btn-gold" href="#/course/' +
          encodeURIComponent(course.id) + '/certificate">Get your certificate</a></div>'
        : '');

    document.getElementById('quiz-submit').disabled = true;
    document.getElementById('quiz-retake').hidden = false;
  });
}

function viewCertificate(course) {
  var progress = loadProgress();
  var result = quizResult(progress, course);

  if (!result || !result.passed) {
    appEl.innerHTML =
      '<p><a href="#/course/' + encodeURIComponent(course.id) + '">&larr; ' + escapeHtml(course.title) + '</a></p>' +
      '<section class="card"><h1>Certificate not available yet</h1>' +
      '<p>Pass the ' + escapeHtml(course.title) + ' quiz (pass mark ' + course.passMark +
      '%) to unlock your certificate.</p>' +
      '<div class="btn-row"><a class="btn" href="#/course/' + encodeURIComponent(course.id) +
      '/quiz">Take the quiz</a></div></section>';
    return;
  }

  var name = progress.name || 'Your Name';
  appEl.innerHTML =
    '<p class="no-print"><a href="#/course/' + encodeURIComponent(course.id) + '">&larr; ' +
    escapeHtml(course.title) + '</a></p>' +
    '<section class="card no-print"><h2>Your certificate</h2>' +
    '<label class="field" for="cert-name-input">Name to print on the certificate</label>' +
    '<input type="text" id="cert-name-input" maxlength="60" value="' + escapeHtml(progress.name) +
    '" placeholder="e.g. Chanda Mwansa">' +
    '<div class="btn-row"><button type="button" class="btn" id="cert-save-name">Update name</button>' +
    '<button type="button" class="btn btn-gold" id="cert-print">Print / save as PDF</button></div>' +
    '<p class="muted">Printing uses your browser print dialog — choose “Save as PDF” there to keep a file.</p></section>' +
    '<section class="certificate" style="margin-top:1.4rem">' +
    '<p class="cert-academy">ANICADE ACADEMY</p>' +
    '<h1>Certificate of Completion</h1>' +
    '<p>This is to certify that</p>' +
    '<p class="cert-name">' + escapeHtml(name) + '</p>' +
    '<p>has successfully completed the course</p>' +
    '<p class="cert-course">' + escapeHtml(course.title) + '</p>' +
    '<p class="cert-meta">Quiz score: ' + result.percent + '% (' + result.score + '/' + result.total +
    ') · Date: ' + escapeHtml(result.date) + '</p>' +
    '<p class="cert-meta">ANICADE TECH · Zambia</p>' +
    '</section>';

  document.getElementById('cert-save-name').addEventListener('click', function () {
    var current = loadProgress();
    current.name = document.getElementById('cert-name-input').value.trim();
    saveProgress(current);
    viewCertificate(course);
  });
  document.getElementById('cert-print').addEventListener('click', function () { window.print(); });
}

function viewProgress() {
  var progress = loadProgress();
  var rows = courses.map(function (course) {
    var pct = coursePercent(progress, course);
    var result = quizResult(progress, course);
    var quizLine = result
      ? (result.passed ? 'Quiz passed (' + result.percent + '%)' : 'Quiz best ' + result.percent + '% / pass ' + course.passMark + '%')
      : 'Quiz not attempted';
    return '<article class="card" style="margin-bottom:1rem"><h2 style="margin-top:0">' +
      escapeHtml(course.title) + '</h2>' + progressBar(pct) +
      '<p class="meta">' + completedLessons(progress, course) + ' of ' + course.lessons.length +
      ' lessons complete (' + pct + '%) · ' + quizLine + '</p>' +
      '<div class="btn-row"><a class="btn" href="#/course/' + encodeURIComponent(course.id) + '">Open course</a>' +
      (result && result.passed
        ? '<a class="btn btn-gold" href="#/course/' + encodeURIComponent(course.id) + '/certificate">Certificate</a>'
        : '') +
      '</div></article>';
  }).join('');

  appEl.innerHTML = '<h1>My Progress</h1>' +
    '<p class="muted">Saved on this device only. Clearing browser data or switching devices will not carry this progress over — accounts are on the roadmap, not in v1.</p>' +
    rows;
}

function viewNotFound(message) {
  appEl.innerHTML = '<section class="card"><h1>Not found</h1><p>' +
    escapeHtml(message || 'That page does not exist.') +
    '</p><div class="btn-row"><a class="btn" href="#/">Back to courses</a></div></section>';
}

/* ---------------- Router ---------------- */

function route() {
  var hash = window.location.hash.replace(/^#/, '') || '/';
  var parts = hash.split('/').filter(Boolean).map(decodeURIComponent);
  window.scrollTo(0, 0);

  if (parts.length === 0) return viewHome();
  if (parts.length === 1 && parts[0] === 'progress') return viewProgress();
  if (parts[0] === 'course' && parts.length >= 2) {
    var course = findCourse(parts[1]);
    if (!course) return viewNotFound('That course does not exist.');
    if (parts.length === 2) return viewCourse(course);
    if (parts.length === 4 && parts[2] === 'lesson') {
      var lesson = null;
      course.lessons.forEach(function (item) { if (item.id === parts[3]) lesson = item; });
      if (!lesson) return viewNotFound('That lesson does not exist.');
      return viewLesson(course, lesson);
    }
    if (parts.length === 3 && parts[2] === 'quiz') return viewQuiz(course);
    if (parts.length === 3 && parts[2] === 'certificate') return viewCertificate(course);
  }
  return viewNotFound();
}

fetch('data/courses.json')
  .then(function (response) {
    if (!response.ok) throw new Error('HTTP ' + response.status);
    return response.json();
  })
  .then(function (data) {
    courses = Array.isArray(data.courses) ? data.courses : [];
    window.addEventListener('hashchange', route);
    route();
  })
  .catch(function () {
    appEl.innerHTML = '<section class="card"><h1>Could not load courses</h1>' +
      '<p>The course catalogue (data/courses.json) failed to load. ' +
      'Make sure the site is served over HTTP — run <strong>node server.js</strong> ' +
      'and open the address it prints, rather than opening index.html as a file.</p></section>';
  });
