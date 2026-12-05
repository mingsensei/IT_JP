import { createProgressStore } from './progress.js';
import { phases, roadmap, weeksPerMonth } from './roadmap.js';
import { days, mastery, resources, reviewAngles, rubric, verifiedOn, vocabulary } from './week1.js';

const icons = {
  map: '<path d="m3 7 6-4 6 4 6-4v14l-6 4-6-4-6 4V7Zm6-4v14m6-10v14"/>',
  book: '<path d="M12 6a5 5 0 0 0-4-2H3v15h5a5 5 0 0 1 4 2 5 5 0 0 1 4-2h5V4h-5a5 5 0 0 0-4 2Zm0 0v15"/>',
  mic: '<rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2m-7 9v3m-3 0h6"/>',
  chart: '<path d="M4 4v16h16M9 15v-4m5 4V7m5 8v-6"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18m-13 5h2m4 0h2"/>',
  check: '<path d="m5 12 4 4 10-10"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  refresh: '<path d="M20 11a8 8 0 1 0-2 6m2-11v5h-5"/>',
  play: '<path d="m9 5 11 7-11 7V5Z"/>',
  download: '<path d="M12 3v13m-5-5 5 5 5-5M4 16v5h16v-5"/>',
  flag: '<path d="M5 22V4c4-4 9 4 15 0v11c-6 4-11-4-15 0"/>',
};
const icon = (name, size = 20) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]}</svg>`;
const esc = (value = '') => String(value).replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[char]);
const dayLabel = id => `Day ${id + 1}`;
const titles = {
  lesson: 'Buổi học', roadmap: 'Lộ trình', vocabulary: 'Từ vựng', progress: 'Tiến độ',
};
const intervals = [1, 3, 7, 14, 30];
const blank = () => ({ version: 1, days: {}, words: {}, reviews: {}, interviews: {} });
const record = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const own = (object, key) => Object.hasOwn(object, key) ? object[key] : undefined;
const datePattern = /^\d{4}-\d{2}-\d{2}$/;
const isDate = value => typeof value === 'string' && datePattern.test(value) &&
  !Number.isNaN(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;
const isNumber = (value, min, max) => Number.isInteger(value) && value >= min && value <= max;
const shortText = (value, limit) => typeof value === 'string' ? value.slice(0, limit) : '';
const today = (date = new Date()) => [date.getFullYear(), date.getMonth() + 1, date.getDate()]
  .map((value, index) => String(value).padStart(index === 0 ? 4 : 2, '0')).join('-');
const displayDate = value => isDate(value) ? value.split('-').reverse().join('/') : '—';
const plusDays = (value, count) => {
  const date = new Date(value);
  date.setUTCDate(date.getUTCDate() + count);
  return date.toISOString().slice(0, 10);
};

function validGrade(grade) {
  if (!record(grade) || !isDate(grade.date) || !record(grade.scores)) return null;
  const scores = Object.fromEntries(rubric.flatMap(([key]) => isNumber(grade.scores[key], 0, 20) ? [[key, grade.scores[key]]] : []));
  const count = Object.keys(scores).length;
  if (count < 4) return null;
  return {
    date: grade.date,
    scores,
    total: Object.values(scores).reduce((sum, value) => sum + value, 0),
    max: count * 20,
    feedback: shortText(grade.feedback, 500),
    missing: (Array.isArray(grade.missing) ? grade.missing : []).map(item => shortText(item, 160)).filter(Boolean).slice(0, 3),
    corrected: shortText(grade.corrected, 400),
    heard: shortText(grade.heard, 400),
  };
}

function validatedProgress(input) {
  if (!record(input) || input.version !== 1 ||
      !['days', 'words', 'reviews', 'interviews'].every(key => record(input[key]))) {
    throw new Error('Dữ liệu tiến độ có định dạng không hợp lệ.');
  }
  const clean = blank();
  days.forEach((day, id) => {
    const entry = own(input.days, id);
    if (record(entry)) {
      clean.days[id] = {
        attended: isDate(entry.attended) ? entry.attended : '',
        checks: day.tasks.slice(0, -1).map((_, i, tasks) => {
          const checked = entry.checks?.[i];
          if (typeof checked === 'boolean') return checked;
          // Earlier backups had no separate vocabulary step.
          return i === tasks.length - 1 && entry.quiz?.length === day.quiz.length &&
            tasks.slice(0, -1).every((_, index) => entry.checks?.[index] === true);
        }),
        quiz: Array.isArray(entry.quiz) && entry.quiz.length === day.quiz.length &&
          day.quiz.every(([, options], i) => isNumber(entry.quiz[i], 0, options.length - 1)) ? entry.quiz : [],
        quizDate: isDate(entry.quizDate) ? entry.quizDate : '',
        minutes: isNumber(entry.minutes, 0, 1440) ? entry.minutes : 0,
        level: isNumber(entry.level, 0, 4) ? entry.level : 0,
        notes: shortText(entry.notes, 1500),
      };
      if (record(entry.review)) {
        clean.days[id].review = {
          mode: entry.review.mode === 'typed' ? 'typed' : 'spoken',
          answers: day.review.map((_, i) => shortText(entry.review.answers?.[i], 1000)),
          grades: day.review.map((_, i) => validGrade(entry.review.grades?.[i])),
        };
      }
    }
    const interview = own(input.interviews, id);
    if (record(interview)) {
      const method = ['typed', 'spoken', 'recorded'].includes(interview.method) ? interview.method : 'typed';
      clean.interviews[id] = {
        response: shortText(interview.response, 3000), followup: shortText(interview.followup, 3000),
        stage: isNumber(interview.stage, 0, 2) ? interview.stage : 0, method,
        scores: Object.fromEntries(rubric.filter(([key]) => key !== 'fluency' || method !== 'typed')
          .flatMap(([key]) => isNumber(interview.scores?.[key], 0, 20) ? [[key, interview.scores[key]]] : [])),
      };
    }
    intervals.forEach(gap => {
      const key = `${id}-${gap}`;
      const entry = own(input.reviews, key);
      if (record(entry) && isDate(entry.anchor) && isDate(entry.date)) clean.reviews[key] = { anchor: entry.anchor, date: entry.date };
    });
  });
  vocabulary.forEach(([word]) => {
    const entry = own(input.words, word);
    if (isNumber(entry, 1, 4)) clean.words[word] = entry;
  });
  return clean;
}

let state = blank();

const main = document.querySelector('#main');
const topbar = document.querySelector('#topbar');
const noticeArea = document.querySelector('#notice');

let noticeTimer;
function notify(message) {
  window.clearTimeout(noticeTimer);
  noticeArea.textContent = message;
  noticeArea.classList.add('visible');
  noticeTimer = window.setTimeout(() => noticeArea.classList.remove('visible'), 4500);
}

const progressState = document.querySelector('#progress-state');
const progressMessage = progressState.querySelector('span');
const retryProgress = progressState.querySelector('button');
const controlSelector = '[data-check], [data-word], [data-review-mode], [data-review-answer], [data-grade], [data-attend], [data-retry], [data-practice-again], [data-review], #quiz-form button, #log-form button, #interview-form button[type="submit"], #score-form button';

const progress = createProgressStore({
  read: () => state,
  validate: validatedProgress,
  apply: snapshot => {
    state = structuredClone(snapshot);
    render();
  },
  update: (text, retry = false) => {
    progressMessage.textContent = text;
    progressState.hidden = !text;
    retryProgress.hidden = !retry;
  },
  notify,
});

function updateProgressControls() {
  if (progress.ready) return;
  for (const control of main.querySelectorAll(controlSelector)) control.disabled = true;
}

const save = progress.save;

const dayState = id => state.days[id] ?? { checks: [], quiz: [], level: 0, minutes: 0, notes: '' };
const interviewState = id => state.interviews[id] ?? { response: '', followup: '', stage: 0, method: 'typed', scores: {} };
const scoreOf = (id, answers) => answers.filter((answer, i) => answer === days[id].quiz[i][2]).length;
const finished = id => dayState(id).quiz.length === days[id].quiz.length && days[id].tasks.slice(0, -1).every((_, i) => dayState(id).checks[i]);
const attendedCount = () => days.filter((_, id) => Boolean(dayState(id).attended)).length;
const nextDay = () => {
  const next = days.findIndex((_, id) => !finished(id) || !dayState(id).attended);
  return next < 0 ? 7 : next + 1;
};

function reviews() {
  return days.flatMap((day, id) => {
    const anchor = dayState(id).attended;
    if (!anchor) return [];
    return intervals.map(gap => {
      const key = `${id}-${gap}`;
      const entry = state.reviews[key];
      return { id, key, gap, anchor, day, due: plusDays(anchor, gap), done: entry?.anchor === anchor ? entry.date : '' };
    });
  }).sort((a, b) => a.due.localeCompare(b.due));
}

function route() {
  const [view, value, extra, anchor] = location.hash.slice(1).split('/');
  // Old review links open the review set inside the speaking step.
  if (view === 'review') {
    const id = Number(value);
    return { view: 'lesson', id: isNumber(id, 1, days.length) ? id - 1 : 0, step: 3, resume: true, review: true };
  }
  if (view === 'lesson' || view === 'interview') {
    const count = view === 'lesson' ? 7 : 6;
    const id = Number(value);
    const day = isNumber(id, 1, count) ? id - 1 : 0;
    const step = view === 'interview' ? 3 : steps.findIndex(([key]) => key === extra);
    return { view: 'lesson', id: day, step: step < 0 ? undefined : step, resume: view === 'interview', review: anchor === 'on-tap' };
  }
  if (['roadmap', 'vocabulary', 'progress'].includes(view)) return { view, id: 0 };
  return { view: 'lesson', id: nextDay() - 1, resume: true };
}

const title = (text, subtitle, tag = '') => `<div class="page-title">${tag ? `<div class="eyebrow">${tag}</div>` : ''}
  <h1>${text}</h1><p>${subtitle}</p></div>`;
const action = (url, text, className = 'button primary') => `<a class="${className}" href="#${url}">${text}</a>`;
const heading = (glyph, text, subtitle = '') => `<div class="section-title"><div class="section-symbol">${icon(glyph, 19)}</div><div><h2>${text}</h2>${subtitle ? `<p>${subtitle}</p>` : ''}</div></div>`;
const metric = (glyph, label, value, detail, ratio) => `<article class="metric"><div class="metric-icon">${icon(glyph, 20)}</div><div><p>${label}</p><strong>${value}</strong><small>${detail}</small>
  ${ratio === undefined ? '' : `<div class="meter" aria-hidden="true"><span style="width:${Math.round(Math.min(ratio, 1) * 100)}%"></span></div>`}</div></article>`;

function renderChrome(view, id) {
  const due = reviews().filter(review => !review.done && review.due <= today()).length;
  const nav = [
    ['roadmap', 'Lộ trình'],
    [`lesson/${view === 'lesson' ? id + 1 : nextDay()}`, view === 'lesson' ? 'Buổi học' : 'Học tiếp'],
    ['vocabulary', 'Từ vựng'],
    ['progress', 'Tiến độ', due ? `<span class="badge" aria-label="${due} lượt ôn đến hạn">${due}</span>` : ''],
  ];
  topbar.innerHTML = `<div class="topbar-inner">
    <a class="brand" href="#"><img src="./icon.svg" width="28" height="28" alt=""><span>IT<span lang="ja">日本語</span></span></a>
    <nav aria-label="Điều hướng chính">${nav.map(([url, label, extra = '']) => `<a href="#${url}" ${url.split('/')[0] === view ? 'aria-current="page"' : ''}>${label}${extra}</a>`).join('')}</nav>
  </div>`;
}

function roadmapPage() {
  const technicalHours = roadmap.length * days.length * 1.5;
  return `${title(`Lộ trình ${phases.length} tháng · Java Backend`, `${roadmap.length} tuần · ${technicalHours} giờ tiếng Nhật kỹ thuật · Hướng tới N2 tháng 07/2027.`)}
    <div class="roadmap-grid">${phases.map((phase, p) => `<section class="panel phase"><div class="panel-header"><div><h2>Tháng ${p + 1} · ${phase}</h2><p>Tuần ${p * weeksPerMonth + 1}–${(p + 1) * weeksPerMonth}</p></div>${icon('map', 21)}</div>
      ${roadmap.slice(p * weeksPerMonth, (p + 1) * weeksPerMonth).map(([name, terms, output, search], i) => {
        const number = p * weeksPerMonth + i + 1;
        const current = number === 1 ? `<em class="week-status">Đang học · ${days.filter((_, id) => finished(id)).length}/${days.length}</em>` : '';
        return `<details class="roadmap-week" ${number === 1 ? 'open' : ''}><summary><span>Tuần ${String(number).padStart(2, '0')}</span><strong>${name}</strong>${current}</summary><div class="roadmap-detail">
          <p>${terms}</p><p><strong>Đầu ra</strong> · ${output}</p>
          ${number === 1 ? `<ol class="week-agenda">${days.map((day, id) => `<li${finished(id) ? ' class="done"' : ''}><span class="agenda-day">${dayLabel(id)}</span>${action(`lesson/${id + 1}`, day.title, 'text-link')}${finished(id) ? `<span class="agenda-done">${icon('check', 14)} OK</span>` : ''}</li>`).join('')}<li><span class="agenda-day">${dayLabel(days.length)}</span>${action('lesson/7', 'Nghỉ', 'text-link')}</li></ol>` : `<p class="muted">Bài học chi tiết sẽ được soạn theo tiến độ.</p><a target="_blank" rel="noopener noreferrer" href="https://www.youtube.com/results?search_query=${encodeURIComponent(search)}">Tìm trên YouTube · chưa kiểm chứng video</a>`}
        </div></details>`;
      }).join('')}</section>`).join('')}</div>
    <section class="panel padded learning-rules">${heading('flag', 'Mục tiêu dài hạn')}
      <p><strong>Từ vựng</strong> · 200–300 thuật ngữ chủ động cùng mẫu câu N3. Tập định nghĩa, giải thích cơ chế, nêu mục đích, ví dụ và đánh đổi.</p>
      <p><strong>Kỹ năng nói theo tháng</strong> · Tháng 1 nói 1 phút. Tháng 2 giải thích API trong 2–3 phút. Tháng 3 thảo luận kỹ thuật 10–15 phút. Tháng 4 trình bày kiến trúc và phỏng vấn thử 30–45 phút.</p>
      <p><strong>Minh chứng</strong> · Mục tiêu mức 3 cho kiến thức lõi, mức 4 cho nội dung về dự án của mình. Đối chiếu hành vi triển khai và tình trạng chứng chỉ trước khi trình bày trong phỏng vấn.</p>
      <details class="detail-block"><summary>Câu hỏi phỏng vấn cho các tuần sau</summary><ul lang="ja">
          <li>プロジェクトの概要と、あなたの担当を説明してください。</li>
          <li>なぜSpring Bootを選びましたか。</li>
          <li>二重予約を防ぐために、どんな対策をしましたか。</li>
          <li>JWTを使った認証の流れを説明してください。</li>
          <li>メニューが更新されたとき、Redisのキャッシュはどうしますか。</li>
          <li>SSEとWebSocketの違いは何ですか。</li>
          <li>RAGでは、質問から回答までどのような処理をしますか。</li>
          <li>Webhookを受け取るとき、どうやって安全性を確認しますか。</li>
          <li>AWSへのデプロイとロールバックの流れを説明してください。</li>
          <li>一番難しかった問題と、次に改善したい点は何ですか。</li>
        </ul></details>
    </section>`;
}

const dayTab = i => {
  const done = i < days.length && finished(i);
  return `<a href="#lesson/${i + 1}" data-day-tab="${i}"${done ? ' class="done"' : ''} aria-label="${dayLabel(i)} · ${days[i]?.title ?? 'Ngày nghỉ'}${done ? ' · Đã học xong' : ''}" ${i === dayTab.current ? 'aria-current="page"' : ''}>
      <span>${dayLabel(i)}</span>${done ? `<span class="day-ok">${icon('check', 12)} OK</span>` : ''}</a>`;
};
const dayNav = id => {
  dayTab.current = id;
  return `<nav class="day-tabs" aria-label="Chọn buổi học">${Array.from({ length: days.length + 1 }, (_, i) => dayTab(i)).join('')}</nav>`;
};
const wordCard = (id, showLevel = false) => {
  const [word, reading, meaning, phrase, example] = vocabulary[id];
  return `<article class="word-card"><h3 lang="ja">${word}</h3><span lang="ja" class="reading">${reading}</span><p>${meaning}</p>
    <details><summary>Cụm từ và câu mẫu</summary><p lang="ja">${phrase}</p><p lang="ja">${example}</p></details>
    ${showLevel ? `<label>Mức tự đánh giá<select data-word="${id}" aria-label="Mức tự đánh giá cho ${word}">${mastery.map((label, level) => `<option value="${level}" ${level === (state.words[word] ?? 0) ? 'selected' : ''}>${level} · ${label}</option>`).join('')}</select></label>` : ''}</article>`;
};

function resourceCard(key) {
  const item = resources[key];
  return `<article class="resource"><div class="resource-icon">${icon(item.type === 'Video' ? 'play' : 'book', 19)}</div>
    <div><p class="resource-meta">${item.type} · ${item.source} · Miễn phí</p>
    <h3><a lang="ja" href="${item.url}" target="_blank" rel="noopener noreferrer">${item.title}</a></h3>
    <p class="resource-meta">${item.meta}</p><p>${item.use}</p>${item.note ? `<p class="muted">${item.note}</p>` : ''}</div></article>`;
}

function quizPage(id) {
  const entry = dayState(id);
  const graded = entry.quiz.length > 0 && !quizRetries.has(id);
  return `<div class="quiz" id="daily-test">
    <form id="quiz-form">
    ${days[id].quiz.map(([question, options, correct, feedback], i) => `<fieldset lang="ja"><legend>${i + 1}. ${esc(question)}</legend>
      ${options.map((option, o) => {
        const style = graded && o === correct ? ' right' : graded && o === entry.quiz[i] ? ' wrong' : '';
        return `<label class="quiz-option${style}"><input type="radio" name="quiz-${i}" value="${o}" required ${graded && entry.quiz[i] === o ? 'checked' : ''} ${graded ? 'disabled' : ''}> <span>${esc(option)}${style ? ` <small>${style === ' right' ? '（正解）' : '（選んだ答え）'}</small>` : ''}</span></label>`;
      }).join('')}${graded ? `<p class="quiz-feedback"><strong>解説</strong> · ${feedback}</p>` : ''}</fieldset>`).join('')}
      ${graded ? `<p class="result-banner" role="status" lang="ja"><strong>${days[id].quiz.length}問中${scoreOf(id, entry.quiz)}問正解</strong> · 提出日 ${entry.quizDate || "—"}</p>
        <button class="button secondary" data-retry type="button">Làm lại test</button>` : '<button class="button primary" type="submit">Nộp test</button>'}
    </form></div>`;
}

function updateQuiz(id) {
  document.querySelector('#daily-test').outerHTML = quizPage(id);
  updateLessonCount(id);
}

const steps = [
  ['hieu', 'Hiểu bài', 20],
  ['tu-vung', 'Từ vựng', 10],
  ['code', 'Thử code', 20],
  ['noi', 'Luyện nói', 30],
  ['test', 'Tự kiểm tra', 10],
];

function lessonChecks(day) {
  const offset = Number(Boolean(day.baseline));
  return [
    day.taskSteps ? [] : day.baseline ? [0, offset] : [offset],
    [day.tasks.length - 2],
    day.taskSteps?.lab ?? [offset + 1],
    day.taskSteps?.speaking ?? [offset + 2],
    [],
  ];
}

function resumeStep(id, checks = lessonChecks(days[id])) {
  const entry = dayState(id);
  if (!entry.checks.some(Boolean) && !entry.quiz.length) return 0;
  const next = checks.findIndex(indices => indices.some(index => !entry.checks[index]));
  return next < 0 ? 4 : next;
}

function stepUrl(id, step) {
  return `lesson/${id + 1}/${steps[step][0]}`;
}

function updateLessonCount(id) {
  const entry = dayState(id);
  const complete = days[id].tasks.slice(0, -1).filter((_, i) => entry.checks[i]).length + Number(Boolean(entry.quiz.length));
  const status = document.querySelector('#lesson-status');
  if (status) status.textContent = finished(id) ? 'Đã học xong · OK' : `${complete}/${days[id].tasks.length} mục đã xong`;
  const tab = document.querySelector(`[data-day-tab="${id}"]`);
  if (tab) tab.outerHTML = dayTab(id);
  const meter = document.querySelector('#lesson-meter');
  if (meter) meter.style.width = `${Math.round(complete / days[id].tasks.length * 100)}%`;
  lessonChecks(days[id]).forEach((indices, step) => {
    const link = document.querySelector(`[data-step-link="${step}"]`);
    const indicator = link?.querySelector('.step-mark');
    const done = step === 4 ? Boolean(entry.quiz.length) : indices.length > 0 && indices.every(index => entry.checks[index]);
    if (indicator) {
      indicator.classList.toggle('step-done', done);
      indicator.innerHTML = done ? icon('check', 14) : String(step + 1);
      link.setAttribute('aria-label', `${steps[step][1]}${done ? ' · Đã xong' : ''}`);
    }
  });
}

function lessonPage(id, requestedStep) {
  const day = days[id];
  const weekNav = `<p class="week-line">Tuần 1 / ${roadmap.length} · ${roadmap[0][0]}</p>${dayNav(id)}`;
  if (!day) return `${weekNav}<section class="panel rest-day">${title('Ngày nghỉ', 'Giữ ngày nghỉ để học đều. Để các lượt ôn tới buổi học tiếp theo.')}
    <div class="inline-actions">${action('roadmap', 'Xem lộ trình')}${action('progress', 'Xem lịch ôn', 'button secondary')}</div></section>`;

  const entry = dayState(id);
  const checks = lessonChecks(day);
  const active = requestedStep ?? resumeStep(id, checks);
  const [, name, duration] = steps[active];
  const check = index => `<label class="task-check"><input type="checkbox" data-check="${index}" ${entry.checks[index] ? 'checked' : ''}><span>${day.tasks[index]}</span></label>`;
  const content = [
    () => `
      ${day.baseline ? `<details class="detail-block">
        <summary>Nói thử 60 giây trước khi học</summary>
        <p lang="ja" class="quote">${day.prompt}</p><p>${day.baseline}</p>
        ${recordingControls('Ghi âm bài nói đầu buổi')}
        ${check(0)}
      </details>` : ''}
      <h3>Tài liệu cho phần này</h3>
      <div class="resource-list">${day.resources.map(resourceCard).join('')}</div>
      <p class="muted">Đã xác minh truy cập công khai ngày ${verifiedOn}.</p>
      <h3>Đối chiếu sau khi xem hoặc đọc</h3>
      <p class="topic-jp" lang="ja">${day.jp}</p>
      <ol class="concepts">${day.points.map(point => `<li>${point}</li>`).join('')}</ol>`,
    () => `<div class="word-grid compact">${day.words.map(word => wordCard(word, true)).join('')}</div>`,
    () => `
      <p>${day.exercise}</p>
      <p class="muted">Dùng JDK 21 và lưu tệp vào thư mục bài tập riêng.</p>
      <div class="code-card"><div><strong>${day.file}</strong><button type="button" data-copy="code">Sao chép</button></div><pre><code>${esc(day.code)}</code></pre></div>
      <div class="code-card"><div><strong>Terminal</strong><button type="button" data-copy="command">Sao chép</button></div><pre><code>${esc(day.command)}</code></pre></div>
      <details class="detail-block"><summary>Đối chiếu sau khi chạy</summary><p lang="ja">${day.expected}</p></details>`,
    () => `
      <div id="speaking-practice">${interviewPractice(id)}</div>
      ${recordingControls('Ghi âm phần luyện nói')}
      <details class="detail-block">
        <summary>Tự chấm và lưu bài nói</summary>
        ${interviewScore(id)}
      </details>
      ${reviewSet(id)}`,
    () => `
      ${quizPage(id)}
      <details class="session-log">
        <summary><strong>Ghi lại buổi học</strong><span>Số phút, mức làm chủ và lỗi cần ôn</span></summary>
        <form id="log-form" class="form-stack">
          <label>Tổng số phút học<input type="number" min="0" max="1440" name="minutes" value="${entry.minutes}"></label>
          <label>Mức làm chủ (tự đánh giá)<select name="level">${mastery.map((label, i) => `<option value="${i}" ${i === entry.level ? 'selected' : ''}>${i} · ${label}</option>`).join('')}</select></label>
          <label>Minh chứng và lỗi cần ôn<textarea name="notes" maxlength="1500" rows="3" placeholder="Ghi một lỗi và cách bạn sẽ kiểm tra lại.">${esc(entry.notes)}</textarea></label>
          <button class="button secondary" type="submit">Lưu nhật ký</button>
        </form>
      </details>`,
  ];

  return `${weekNav}
    <div class="session-title">
      ${title(day.title, `<strong>Mục tiêu</strong> · ${day.goal}`)}
      <div class="attendance">
        <button class="button ${entry.attended ? 'secondary' : 'primary'}" type="button" data-attend aria-pressed="${Boolean(entry.attended)}">${entry.attended ? 'Bỏ điểm danh' : 'Điểm danh hôm nay'}</button>
        <small class="muted" id="attendance-date">${entry.attended ? `Đã điểm danh ${displayDate(entry.attended)}` : ''}</small>
      </div>
    </div>
    <p class="lesson-bridge">${day.guide.bridge}</p>
    <section class="study" aria-labelledby="study-title">
      <div class="study-heading">
        <h2 id="study-title">Tiếng Nhật kỹ thuật <span class="muted">· 90 phút</span></h2>
        <span id="lesson-status" class="completion" role="status"></span>
      </div>
      <div class="meter" aria-hidden="true"><span id="lesson-meter"></span></div>
      <nav class="lesson-steps" aria-label="Các bước trong buổi học">
        ${steps.map(([, label, minutes], i) => `<a href="#${stepUrl(id, i)}" data-step-link="${i}" ${i === active ? 'aria-current="step"' : ''}>
          <span class="step-mark" aria-hidden="true">${i + 1}</span><span class="step-text"><span>${label}</span><small aria-hidden="true">${minutes}′</small></span></a>`).join('')}
      </nav>
      <section class="panel lesson-step" aria-labelledby="step-title">
        <header class="step-header">
          <h3 id="step-title" tabindex="-1"><span class="step-count">Bước ${active + 1}/${steps.length}</span>${name}</h3>
          <span class="chip">${icon('clock', 15)} ${duration} phút</span>
        </header>
        <p class="step-instruction">${day.guide.actions[active]}</p>
        <div class="step-body">${content[active]()}</div>
        ${checks[active].length ? `<div class="step-checks">${checks[active].filter(index => !day.baseline || index !== 0).map(check).join('')}</div>` : ''}
      </section>
      <div class="session-footer">
        ${active > 0 ? action(stepUrl(id, active - 1), 'Bước trước', 'button secondary') : '<span></span>'}
        ${active < steps.length - 1
          ? action(stepUrl(id, active + 1), `Tiếp theo · ${steps[active + 1][1]}`)
          : action(`lesson/${id + 2}`, id === days.length - 1 ? 'Xem ngày nghỉ' : 'Buổi tiếp theo')}
      </div>
    </section>
    <details class="n2-plan">
      <summary><strong>Kế hoạch JLPT N2</strong><span>150 phút</span></summary>
      <ul>
        <li><strong>90 phút</strong> · Ôn từ và kanji đến hạn, học bài ngữ pháp N2 kế tiếp trong tài liệu đang dùng, rồi đặt hai câu.</li>
        <li><strong>60 phút</strong> · Làm một phần đọc và một phần nghe. So đáp án rồi ghi lại một lỗi bạn muốn sửa ở buổi sau.</li>
      </ul>
    </details>`;
}

const quizRetries = new Set();

const reviewState = id => dayState(id).review ?? { mode: 'spoken', answers: days[id].review.map(() => ''), grades: days[id].review.map(() => null) };

function gradeResult(grade) {
  if (!grade) return '';
  return `<div class="ai-result">
    <div class="ai-head"><strong>${grade.total}<span>/${grade.max}</span></strong><span class="muted">AI chấm · ${displayDate(grade.date)}</span></div>
    <ul class="ai-scores">${rubric.filter(([key]) => key in grade.scores).map(([key, label]) => `<li><span>${label}</span><b>${grade.scores[key]}/20</b></li>`).join('')}</ul>
    ${grade.heard ? `<p class="muted">AI nghe được: <span lang="ja">${esc(grade.heard)}</span></p>` : ''}
    <p>${esc(grade.feedback)}</p>
    ${grade.missing.length ? `<ul class="ai-missing">${grade.missing.map(item => `<li>${esc(item)}</li>`).join('')}</ul>` : ''}
    ${grade.corrected ? `<p class="ai-label">Câu đã sửa</p><p class="quote" lang="ja">${esc(grade.corrected)}</p>` : ''}
  </div>`;
}

function reviewSet(id) {
  const day = days[id];
  const due = reviews().find(item => item.id === id && !item.done && item.due <= today());
  const { mode, answers, grades } = reviewState(id);
  const modes = [['spoken', 'Nói', 'mic'], ['typed', 'Viết', 'book']];
  return `<section class="review-block" id="review-set" aria-labelledby="review-title" tabindex="-1">
    <div class="review-toolbar">
      <div><h4 id="review-title">Bộ 7 câu ôn tập</h4><span class="muted">${mode === 'typed' ? 'Viết' : 'Nói'} câu trả lời trước, rồi mới mở câu mẫu. Mỗi câu 2–3 câu tiếng Nhật.</span></div>
      <button type="button" class="button secondary small" data-expand aria-pressed="false">Mở tất cả câu mẫu</button>
    </div>
    <fieldset class="mode-switch"><legend>Trả lời bằng</legend>${modes.map(([value, label, glyph]) => `<label>
      <input type="radio" name="review-mode" value="${value}" data-review-mode ${mode === value ? 'checked' : ''}>${icon(glyph, 16)}<span>${label}</span></label>`).join('')}</fieldset>
    <ol class="review-set">${day.review.map(([question, answer], i) => `<li class="review-card">
      <div class="review-angle"><span class="angle-tag">${i + 1} · ${reviewAngles[i][0]}</span><span class="muted">${reviewAngles[i][1]}</span></div>
      <p class="review-question" lang="ja">${question}</p>
      ${mode === 'typed'
        ? `<label class="review-answer"><span class="sr-only">Câu trả lời cho câu ${i + 1}</span><textarea lang="ja" rows="2" maxlength="1000" data-review-answer="${i}" placeholder="日本語で2〜3文で答えてください。">${esc(answers[i])}</textarea></label>`
        : recordingControls('Ghi âm câu trả lời', false)}
      <div class="ai-grade"><button type="button" class="button secondary small" data-grade="${i}">${icon('target', 16)}${grades[i] ? 'Chấm lại bằng AI' : 'Chấm bằng AI'}</button>
        <div class="ai-output" aria-live="polite">${gradeResult(grades[i])}</div></div>
      <details><summary>Xem câu trả lời mẫu</summary><p lang="ja" class="quote">${answer}</p></details>
    </li>`).join('')}</ol>
    ${due ? `<div class="review-due"><span>Lượt ôn +${due.gap} ngày đến hạn ${displayDate(due.due)}.</span>
      <button type="button" class="button primary small" data-review="${due.key}">Đã ôn lượt này</button></div>` : ''}
  </section>`;
}

function vocabularyPage() {
  return `${title('Sổ tay từ vựng', 'Tuần 1 · Luyện cách đọc, cụm từ và câu mẫu tiếng Nhật.')}
    <section class="panel padded"><label class="search-label">Tìm bằng tiếng Nhật, kana hoặc tiếng Việt<input type="search" id="word-search" placeholder="Ví dụ: 参照, さんしょう, tham chiếu"></label>
      <div id="word-cards" class="word-grid">${vocabulary.map((_, i) => wordCard(i, true)).join('')}</div>
      <p id="word-empty" hidden>Không tìm thấy từ vựng phù hợp.</p>
    </section>`;
}

function recordingControls(label, hint = true) {
  return `<div class="recording-box" data-recorder><button type="button" class="button secondary${hint ? '' : ' small'}" data-record>${icon('mic', 17)}${label}</button>
    ${hint ? '<p class="muted">Tải bản ghi trước khi chuyển bước nếu muốn nghe lại.</p>' : ''}
    <div class="recording-output"></div></div>`;
}

function interviewPractice(id) {
  const entry = interviewState(id);
  const day = days[id];
  const questionTitle = ['Câu chính', 'Câu hỏi tiếp theo', 'Đối chiếu sau khi trả lời'][entry.stage];
  const result = (prompt, response, model) => `<p lang="ja">${prompt}</p>
    ${response ? `<p class="typed-answer" lang="ja">${esc(response)}</p>` : ''}
    <p lang="ja" class="quote">${model}</p>`;
  return `<h4 class="practice-title" tabindex="-1">${questionTitle}</h4>
    ${entry.stage > 0 ? `<details class="detail-block" ${entry.stage === 1 ? 'open' : ''}>
      <summary>Câu mẫu cho câu chính</summary>
      ${result(day.prompt, entry.response, day.model)}
      <p>Sửa một ý kỹ thuật và một cách diễn đạt trước khi trả lời câu tiếp theo.</p>
    </details>` : ''}
    ${entry.stage === 2 ? `
      <div class="callout"><strong>Câu hỏi tiếp theo</strong>${result(day.followup, entry.followup, day.followModel)}</div>
      <button type="button" class="button secondary" data-practice-again>Luyện lại từ câu chính</button>` : `
      <p class="quote" lang="ja">${entry.stage === 0 ? day.prompt : day.followup}</p>
      <form id="interview-form" class="form-stack">
        <label>Ghi lại câu trả lời nếu muốn<textarea lang="ja" rows="3" maxlength="3000" name="answer">${esc(entry.stage === 0 ? entry.response : entry.followup)}</textarea></label>
        <button type="submit" class="button secondary">Đối chiếu câu mẫu</button>
      </form>`}`;
}

function interviewScore(id) {
  const entry = interviewState(id);
  const scoreEntries = rubric.filter(([key]) => Number.isInteger(entry.scores[key]));
  const total = scoreEntries.reduce((sum, [key]) => sum + entry.scores[key], 0);
  return `<form id="score-form" class="form-stack">
    <label>Hình thức trả lời<select name="method">
      ${[['typed', 'Văn bản'], ['spoken', 'Tự đánh giá bài nói'], ['recorded', 'Đã nghe lại bản ghi']].map(([value, label]) => `<option value="${value}" ${entry.method === value ? 'selected' : ''}>${label}</option>`).join('')}
    </select></label>
    ${rubric.map(([key, label]) => `<label>${label} (0–20)<input name="${key}" type="number" min="0" max="20" value="${entry.scores[key] ?? ''}" ${key === 'fluency' && entry.method === 'typed' ? 'disabled' : ''}></label>`).join('')}
    <p class="muted">Chấm độ trôi chảy khi có bài nói.</p>
    <button class="button secondary" type="submit">Lưu điểm tự chấm</button>
    <p id="score-total" class="result-banner" role="status" ${scoreEntries.length ? '' : 'hidden'}>${total}/${scoreEntries.length * 20} điểm theo ${scoreEntries.length} tiêu chí đã chấm</p>
  </form>`;
}

function updatePractice(id) {
  const practice = document.querySelector('#speaking-practice');
  practice.innerHTML = interviewPractice(id);
  practice.querySelector('.practice-title').focus({ preventScroll: true });
}

function progressPage() {
  const entries = reviews();
  const due = entries.filter(item => !item.done && item.due <= today());
  const upcoming = entries.filter(item => !item.done && item.due > today());
  const done = entries.filter(item => item.done);
  const studiedMinutes = days.reduce((sum, _, id) => sum + dayState(id).minutes, 0);
  const reviewList = items => `<div class="review-list">${items.map(item => `<article class="review-row">
    <div><strong>${item.day.title}</strong><small>+${item.gap} ngày · ${displayDate(item.due)}${item.done ? ` · Đã ôn ${displayDate(item.done)}` : ''}</small></div>
    <div class="inline-actions">${action(`${stepUrl(item.id, 3)}/on-tap`, 'Ôn 7 câu', 'button secondary small')}
    <button type="button" class="button ${item.done ? 'secondary' : 'primary'} small" data-review="${item.key}">${item.done ? 'Bỏ đánh dấu' : 'Đã ôn'}</button></div></article>`).join('')}</div>`;
  return `${title('Tiến độ học tập', 'Theo dõi điểm danh, điểm test, minh chứng và các lượt ôn cách quãng.')}
    <section class="metrics" aria-label="Tổng kết">
      ${metric('calendar', 'Điểm danh', `${attendedCount()}<span>/6 ngày</span>`, 'Tuần 01', attendedCount() / days.length)}
      ${metric('clock', 'Thời gian đã ghi', `${studiedMinutes}<span> phút</span>`, 'Từ nhật ký từng buổi')}
      ${metric('target', 'Hoàn thành checklist', `${days.filter((_, id) => finished(id)).length}<span>/6 bài</span>`, 'Bao gồm test cuối ngày', days.filter((_, id) => finished(id)).length / days.length)}
    </section>
    <div class="stack">
    <section class="panel padded">${heading('refresh', 'Lịch ôn cách quãng', 'Lịch tính từ ngày điểm danh. Mỗi lượt ôn trả lời 7 câu What → Example từ trí nhớ trước khi mở câu mẫu.')}
      <h3>Đến hạn (${due.length})</h3>${due.length ? reviewList(due) : '<p class="muted">Hiện chưa có lượt ôn đến hạn.</p>'}
      ${upcoming.length ? `<details class="detail-block" open><summary>Sắp tới (${upcoming.length})</summary>${reviewList(upcoming)}</details>` : ''}
      ${done.length ? `<details class="detail-block"><summary>Đã ôn (${done.length})</summary>${reviewList(done)}</details>` : ''}
    </section>
    <section class="panel padded">${heading('chart', 'Nhật ký và điểm test')}
      <div class="table-wrap"><table><thead><tr><th>Bài học</th><th>Điểm danh</th><th>Phút học</th><th>Test</th><th>Mức</th><th>Minh chứng và lỗi</th></tr></thead>
      <tbody>${days.map((day, id) => {
        const entry = dayState(id);
        return `<tr><th scope="row">${action(`lesson/${id + 1}`, day.title, 'text-link')}</th><td>${displayDate(entry.attended)}</td><td>${entry.minutes}</td><td>${entry.quiz.length ? `${scoreOf(id, entry.quiz)}/${day.quiz.length}` : '—'}</td><td>${entry.level}</td><td class="notes-cell">${esc(entry.notes) || '—'}</td></tr>`;
      }).join('')}</tbody></table></div>
    </section>
    </div>`;
}

let recording = null;
function stopRecording() {
  if (recording?.recorder.state === 'recording') recording.recorder.stop();
  recording?.stream.getTracks().forEach(track => track.stop());
  recording = null;
}

const recordingUrls = new Set();
let visibleLesson;
function render(focus = false) {
  const { view, id, step, resume, review } = route();
  const replacingStep = focus && view === 'lesson' && visibleLesson === id && step !== undefined;
  stopRecording();
  recordingUrls.forEach(url => URL.revokeObjectURL(url));
  recordingUrls.clear();
  const activeStep = view === 'lesson' && days[id] ? step ?? resumeStep(id) : undefined;
  if (view === 'lesson' && (resume || (step === undefined && activeStep !== undefined))) {
    history.replaceState(null, '', `#${activeStep === undefined ? `lesson/${id + 1}` : stepUrl(id, activeStep)}`);
  }
  const pages = { roadmap: roadmapPage, lesson: lessonPage, vocabulary: vocabularyPage, progress: progressPage };
  renderChrome(view, id);
  document.title = `${titles[view]} · IT日本語`;
  main.innerHTML = pages[view](id, activeStep);
  visibleLesson = view === 'lesson' ? id : undefined;
  if (view === 'lesson' && days[id]) updateLessonCount(id);
  updateProgressControls();
  const reviewSection = review && document.querySelector('#review-set');
  if (reviewSection) {
    reviewSection.scrollIntoView({ block: 'start' });
    reviewSection.focus({ preventScroll: true });
  } else if (replacingStep) {
    document.querySelector('.lesson-steps').scrollIntoView({ block: 'start' });
    document.querySelector('#step-title').focus({ preventScroll: true });
  } else if (focus) {
    window.scrollTo(0, 0);
    main.focus({ preventScroll: true });
  }
}

window.addEventListener('hashchange', () => {
  const key = readOpeningKey();
  if (key) {
    openingKey = key;
    void loadWorkspace();
  } else {
    render(true);
  }
});
document.addEventListener('input', event => {
  const element = event.target;
  if (element.id === 'word-search') {
    const query = element.value.trim().toLocaleLowerCase('vi');
    let visible = 0;
    document.querySelectorAll('.word-card').forEach((card, index) => {
      const matches = vocabulary[index].join(' ').toLocaleLowerCase('vi').includes(query);
      card.hidden = !matches;
      if (matches) visible += 1;
    });
    document.querySelector('#word-empty').hidden = visible > 0;
  }
});

document.addEventListener('change', event => {
  const element = event.target;
  const { id } = route();
  if (element.matches('[data-check]')) {
    const entry = state.days[id] ??= dayState(id);
    entry.checks[Number(element.dataset.check)] = element.checked;
    save();
    updateLessonCount(id);
  }
  if (element.matches('[data-review-mode]')) {
    const entry = state.days[id] ??= dayState(id);
    entry.review = { ...reviewState(id), mode: element.value };
    save();
    stopRecording();
    const section = document.querySelector('#review-set');
    section.outerHTML = reviewSet(id);
    document.querySelector(`[data-review-mode][value="${element.value}"]`).focus();
  }
  if (element.matches('[data-review-answer]')) {
    const entry = state.days[id] ??= dayState(id);
    const review = entry.review = structuredClone(reviewState(id));
    review.answers[Number(element.dataset.reviewAnswer)] = element.value.trim().slice(0, 1000);
    save('Đã lưu câu trả lời.');
  }
  if (element.matches('[data-word]')) {
    const [word] = vocabulary[Number(element.dataset.word)];
    state.words[word] = Number(element.value);
    save('Đã lưu mức từ vựng.');
  }
  if (element.matches('#score-form [name="method"]')) {
    const fluency = element.form.elements.fluency;
    fluency.disabled = element.value === 'typed';
    if (fluency.disabled) fluency.value = '';
  }
});

document.addEventListener('submit', event => {
  const form = event.target;
  if (!['quiz-form', 'log-form', 'interview-form', 'score-form'].includes(form.id)) return;
  event.preventDefault();
  if (!progress.ready) return;
  const { id } = route();
  const fields = new FormData(form);
  if (form.id === 'quiz-form') {
    const answers = days[id].quiz.map((_, i) => fields.get(`quiz-${i}`));
    if (!answers.every((answer, i) => answer !== null && isNumber(Number(answer), 0, days[id].quiz[i][1].length - 1))) return;
    const entry = state.days[id] ??= dayState(id);
    entry.quiz = answers.map(Number);
    entry.quizDate = today();
    quizRetries.delete(id);
    save('Đã lưu bài test.');
    updateQuiz(id);
    document.querySelector('#daily-test .result-banner')?.scrollIntoView({ block: 'nearest' });
  }
  if (form.id === 'log-form') {
    const entry = state.days[id] ??= dayState(id);
    entry.minutes = Number(fields.get('minutes'));
    entry.level = Number(fields.get('level'));
    entry.notes = String(fields.get('notes')).trim();
    save('Đã lưu nhật ký.');
  }
  if (form.id === 'interview-form') {
    const entry = state.interviews[id] ??= interviewState(id);
    entry[entry.stage === 0 ? 'response' : 'followup'] = String(fields.get('answer')).trim();
    entry.stage = Math.min(entry.stage + 1, 2);
    save();
    updatePractice(id);
  }
  if (form.id === 'score-form') {
    const entry = state.interviews[id] ??= interviewState(id);
    entry.method = fields.get('method');
    entry.scores = Object.fromEntries(rubric.flatMap(([key]) => {
      const value = fields.get(key);
      return value !== null && value !== '' && isNumber(Number(value), 0, 20) ? [[key, Number(value)]] : [];
    }));
    save('Đã lưu điểm tự chấm.');
    const score = document.querySelector('#score-total');
    const values = Object.values(entry.scores);
    score.hidden = !values.length;
    score.textContent = `${values.reduce((sum, value) => sum + value, 0)}/${values.length * 20} điểm theo ${values.length} tiêu chí đã chấm`;
  }
});

const gradeErrors = {
  missing_access: 'Mở app bằng liên kết riêng để dùng AI chấm.',
  not_configured: 'Máy chủ chưa cấu hình khóa AI.',
  empty_answer: 'AI không nhận được câu trả lời. Hãy nói hoặc viết lại.',
  invalid_audio: 'Bản ghi không hợp lệ hoặc quá dài. Hãy ghi lại ngắn hơn.',
  too_large: 'Bản ghi quá dài. Hãy trả lời trong khoảng 1 phút.',
};

async function gradeAnswer(button, id) {
  const index = Number(button.dataset.grade);
  const card = button.closest('.review-card');
  const { mode } = reviewState(id);
  const form = new FormData();
  form.append('day', String(id));
  form.append('question', String(index));
  if (mode === 'typed') {
    const answer = card.querySelector('[data-review-answer]').value.trim();
    if (!answer) return notify('Viết câu trả lời trước khi chấm.');
    form.append('answer', answer);
  } else {
    const clip = card.querySelector('[data-recorder]')?.clip;
    if (!clip) return notify('Ghi âm câu trả lời trước khi chấm.');
    if (recording) recording.recorder.stop();
    form.append('audio', clip, `answer.${clip.type.includes('mp4') ? 'm4a' : clip.type.includes('ogg') ? 'ogg' : 'webm'}`);
  }
  const label = button.innerHTML;
  button.disabled = true;
  button.textContent = 'AI đang chấm…';
  try {
    const response = await fetch('/api/grade', { method: 'POST', body: form, credentials: 'same-origin', signal: AbortSignal.timeout(45000) });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(gradeErrors[result.error] ?? 'AI chưa chấm được. Thử lại sau ít phút.');
    const grade = validGrade({ ...result, date: today() });
    if (!grade) throw new Error('AI trả về kết quả không hợp lệ. Thử lại.');
    const entry = state.days[id] ??= dayState(id);
    const review = entry.review = structuredClone(reviewState(id));
    if (mode === 'typed') review.answers[index] = card.querySelector('[data-review-answer]').value.trim().slice(0, 1000);
    review.grades[index] = grade;
    save('Đã lưu kết quả AI chấm.');
    if (card.isConnected) card.querySelector('.ai-output').innerHTML = gradeResult(grade);
    button.innerHTML = `${icon('target', 16)}Chấm lại bằng AI`;
  } catch (error) {
    notify(error.name === 'TimeoutError' ? 'AI phản hồi quá lâu. Thử lại.' : error.message);
    button.innerHTML = label;
  } finally {
    button.disabled = !progress.ready;
  }
}

async function toggleRecording(button) {
  if (recording) {
    const current = recording.button === button;
    recording.recorder.stop();
    if (current) return;
  }
  if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
    notify('Trình duyệt hiện tại không hỗ trợ ghi âm. Bạn có thể ghi âm bằng ứng dụng trên thiết bị.');
    return;
  }
  button.disabled = true;
  let stream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    if (!button.isConnected) {
      stream.getTracks().forEach(track => track.stop());
      return;
    }
    const recorder = new MediaRecorder(stream);
    const chunks = [];
    const output = button.closest('[data-recorder]').querySelector('.recording-output');
    recording = { recorder, stream, button };
    recorder.addEventListener('dataavailable', event => { if (event.data.size) chunks.push(event.data); });
    recorder.addEventListener('stop', () => {
      stream.getTracks().forEach(track => track.stop());
      if (recording?.recorder === recorder) recording = null;
      if (!output.isConnected) return;
      button.textContent = 'Ghi âm lại';
      if (!chunks.length) return;
      const previous = output.querySelector('audio')?.src;
      if (previous) {
        URL.revokeObjectURL(previous);
        recordingUrls.delete(previous);
      }
      const clip = new Blob(chunks, { type: recorder.mimeType });
      const extension = clip.type.includes('mp4') ? 'm4a' : clip.type.includes('ogg') ? 'ogg' : 'webm';
      button.closest('[data-recorder]').clip = clip;
      const url = URL.createObjectURL(clip);
      recordingUrls.add(url);
      output.innerHTML = `<audio controls aria-label="Bản ghi luyện nói" src="${url}"></audio><a download="luyen-noi-${today()}.${extension}" href="${url}">Tải bản ghi</a>`;
    });
    recorder.start();
    button.textContent = 'Dừng ghi âm';
  } catch {
    stream?.getTracks().forEach(track => track.stop());
    recording = null;
    notify('Không mở được micro. Hãy kiểm tra quyền truy cập micro của trình duyệt.');
  } finally {
    button.disabled = false;
  }
}

document.addEventListener('click', async event => {
  const button = event.target.closest('button');
  if (!button) return;
  const { id } = route();
  if (button.matches('[data-attend]')) {
    const entry = state.days[id] ??= dayState(id);
    entry.attended = entry.attended ? '' : today();
    save(entry.attended ? 'Đã điểm danh và tạo lịch ôn.' : 'Đã bỏ điểm danh.');
    button.setAttribute('aria-pressed', Boolean(entry.attended));
    button.classList.toggle('primary', !entry.attended);
    button.classList.toggle('secondary', Boolean(entry.attended));
    button.textContent = entry.attended ? 'Bỏ điểm danh' : 'Điểm danh hôm nay';
    document.querySelector('#attendance-date').textContent = entry.attended ? `Đã điểm danh ${displayDate(entry.attended)}` : '';
  }
  if (button.matches('[data-retry]')) {
    quizRetries.add(id);
    updateQuiz(id);
    document.querySelector('#quiz-form input').focus();
  }
  if (button.matches('[data-copy]')) {
    try {
      const content = days[id][button.dataset.copy];
      await navigator.clipboard.writeText(content);
      notify('Đã sao chép.');
    } catch { notify('Hãy chọn đoạn mã và sao chép thủ công.'); }
  }
  if (button.matches('[data-practice-again]')) {
    state.interviews[id].stage = 0;
    save();
    updatePractice(id);
  }
  if (button.matches('[data-record]')) await toggleRecording(button);
  if (button.matches('[data-grade]')) await gradeAnswer(button, id);
  if (button.matches('[data-expand]')) {
    const open = button.getAttribute('aria-pressed') !== 'true';
    document.querySelectorAll('.review-card details').forEach(detail => { detail.open = open; });
    button.setAttribute('aria-pressed', open);
    button.textContent = open ? 'Ẩn tất cả câu mẫu' : 'Mở tất cả câu mẫu';
  }
  if (button.matches('[data-review]')) {
    const item = reviews().find(review => review.key === button.dataset.review);
    if (!item) return;
    if (item.done) delete state.reviews[item.key];
    else state.reviews[item.key] = { anchor: item.anchor, date: today() };
    save(item.done ? 'Đã bỏ đánh dấu lượt ôn.' : 'Đã ghi nhận lượt ôn.');
    render();
  }

});

document.querySelector('.skip').addEventListener('click', event => {
  event.preventDefault();
  main.focus();
});
function readOpeningKey() {
  const key = location.hash.match(/^#mo\/([0-9a-f]{64})$/)?.[1];
  if (key) history.replaceState(null, '', location.pathname + location.search);
  return key;
}

let openingKey = readOpeningKey();

async function loadWorkspace() {
  await progress.load(openingKey);
  if (!progress.ready) render();
}

retryProgress.addEventListener('click', () => {
  if (progress.ready) void progress.flush();
  else void loadWorkspace();
});

void loadWorkspace();
