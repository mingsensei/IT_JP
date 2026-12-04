import { createProgressSync } from './sync.js';
import { phases, roadmap, weeksPerMonth } from './roadmap.js';
import { days, mastery, resources, rubric, verifiedOn, vocabulary } from './week1.js';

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
const weekdays = ['Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy', 'Chủ nhật'];
const titles = {
  lesson: 'Buổi học', roadmap: 'Lộ trình', vocabulary: 'Từ vựng', interview: 'Phỏng vấn', progress: 'Tiến độ',
};
const intervals = [1, 3, 7, 14, 30];
const storageKey = 'itnihongo.progress.v1';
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

function validatedBackup(input) {
  if (!record(input) || input.version !== 1 ||
      !['days', 'words', 'reviews', 'interviews'].every(key => record(input[key]))) {
    throw new Error('Tệp sao lưu cần đúng định dạng IT日本語, phiên bản 1.');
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

let loadWarning = '';
let state = blank();
try {
  const stored = localStorage.getItem(storageKey);
  if (stored) state = validatedBackup(JSON.parse(stored));
} catch {
  loadWarning = 'Không đọc được tiến độ đã lưu. Bạn có thể khôi phục từ tệp sao lưu.';
}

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

function save(message, queueSync = true) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(state));
    if (message) notify(message);
  } catch {
    notify('Trình duyệt không lưu được tiến độ. Hãy xuất bản sao trong mục Tiến độ.');
  }
  if (queueSync) cloud.schedule();
}

const cloud = createProgressSync({
  read: () => state,
  validate: validatedBackup,
  blank,
  apply: synced => {
    state = synced;
    save(undefined, false);
    render();
  },
  update: updateSyncPanel,
});

function syncControls() {
  return cloud.key
    ? `<button type="button" class="button primary" data-sync-now ${cloud.busy ? 'disabled' : ''}>Đồng bộ ngay</button>
       <button type="button" class="button secondary" data-copy-sync ${cloud.busy ? 'disabled' : ''}>Sao chép mã đồng bộ</button>
       <p class="muted">Dùng mã này ở thiết bị khác để mở cùng tiến độ. Giữ mã riêng tư.</p>`
    : `<form id="sync-form" class="form-stack">
         <label>Mã đồng bộ<input type="password" name="code" required maxlength="64" autocomplete="off" spellcheck="false"></label>
         <button class="button primary" type="submit">Kết nối</button>
       </form>`;
}

function updateSyncPanel() {
  const status = document.querySelector('#sync-status');
  const controls = document.querySelector('#sync-controls');
  if (!status || !controls) return;
  status.textContent = cloud.status;
  const connected = String(Boolean(cloud.key));
  if (controls.dataset.connected !== connected) {
    controls.innerHTML = syncControls();
    controls.dataset.connected = connected;
  }
  for (const button of controls.querySelectorAll('button')) button.disabled = cloud.busy;
}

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
  const [view, value, extra] = location.hash.slice(1).split('/');
  if (view === 'lesson' || view === 'interview') {
    const count = view === 'lesson' ? 7 : 6;
    const id = Number(value);
    return { view, id: isNumber(id, 1, count) ? id - 1 : 0, quiz: view === 'lesson' && extra === 'test' };
  }
  if (['roadmap', 'vocabulary', 'progress'].includes(view)) return { view, id: 0 };
  return { view: 'lesson', id: nextDay() - 1, resume: true };
}

const title = (text, subtitle, tag = '') => `<div class="page-title">${tag ? `<div class="eyebrow">${tag}</div>` : ''}
  <h1>${text}</h1><p>${subtitle}</p></div>`;
const action = (url, text, className = 'button primary') => `<a class="${className}" href="#${url}">${text}</a>`;
const heading = (glyph, text, subtitle = '') => `<div class="section-title"><div class="section-symbol">${icon(glyph, 19)}</div><div><h2>${text}</h2>${subtitle ? `<p>${subtitle}</p>` : ''}</div></div>`;
const metric = (glyph, label, value, detail) => `<article class="metric"><div class="metric-icon">${icon(glyph, 20)}</div><div><p>${label}</p><strong>${value}</strong><small>${detail}</small></div></article>`;

function renderChrome(view, id) {
  const due = reviews().filter(review => !review.done && review.due <= today()).length;
  const current = view === 'interview' ? id + 1 : nextDay();
  const nav = [
    ['roadmap', 'Lộ trình'],
    [`lesson/${view === 'lesson' ? id + 1 : current}`, view === 'lesson' ? 'Buổi học' : view === 'interview' ? 'Quay lại buổi học' : 'Tiếp tục học'],
    ['progress', due ? `Tiến độ · ${due} lượt ôn` : 'Tiến độ'],
  ];
  topbar.innerHTML = `<div class="topbar-inner">
    <a class="brand" href="#overview"><img src="./icon.svg" width="27" height="27" alt=""><span>IT<span lang="ja">日本語</span></span></a>
    <nav aria-label="Điều hướng chính">${nav.map(([url, label]) => `<a href="#${url}" ${url.split('/')[0] === view ? 'aria-current="page"' : ''}>${label}</a>`).join('')}</nav>
  </div>`;
}

function roadmapPage() {
  const technicalHours = roadmap.length * days.length * 1.5;
  return `${title(`Lộ trình ${phases.length} tháng · Java Backend`, `${roadmap.length} tuần · ${technicalHours} giờ tiếng Nhật kỹ thuật · Hướng tới N2 tháng 07/2027.`)}
    <div class="roadmap-grid">${phases.map((phase, p) => `<section class="panel phase"><div class="panel-header"><div><h2>Tháng ${p + 1} · ${phase}</h2><p>Tuần ${p * weeksPerMonth + 1}–${(p + 1) * weeksPerMonth}</p></div>${icon('map', 21)}</div>
      ${roadmap.slice(p * weeksPerMonth, (p + 1) * weeksPerMonth).map(([name, terms, output, search], i) => {
        const number = p * weeksPerMonth + i + 1;
        return `<details class="roadmap-week" ${number === 1 ? 'open' : ''}><summary><span>Tuần ${String(number).padStart(2, '0')}</span><strong>${name}</strong></summary><div class="roadmap-detail">
          <p>${terms}</p><p><strong>Đầu ra</strong> · ${output}</p>
          ${number === 1 ? `<ol class="week-agenda">${days.map((day, id) => `<li>${action(`lesson/${id + 1}`, day.title, 'text-link')}${finished(id) ? ` <span class="muted">· Đã xong</span>` : ''}</li>`).join('')}<li>${action('lesson/7', 'Chủ nhật nghỉ', 'text-link')}</li></ol>` : `<p class="muted">Bài học chi tiết sẽ được soạn theo tiến độ.</p><a target="_blank" rel="noopener noreferrer" href="https://www.youtube.com/results?search_query=${encodeURIComponent(search)}">Tìm trên YouTube · chưa kiểm chứng video</a>`}
        </div></details>`;
      }).join('')}</section>`).join('')}</div>
    <section class="panel padded learning-rules">${heading('flag', 'Mục tiêu dài hạn')}
      <p><strong>Từ vựng</strong> · 200–300 thuật ngữ chủ động cùng mẫu câu N3. Tập định nghĩa, giải thích cơ chế, nêu mục đích, ví dụ và đánh đổi.</p>
      <p><strong>Kỹ năng nói theo tháng</strong> · Tháng 1 nói 1 phút. Tháng 2 giải thích API trong 2–3 phút. Tháng 3 thảo luận kỹ thuật 10–15 phút. Tháng 4 trình bày kiến trúc và phỏng vấn thử 30–45 phút.</p>
      <p><strong>Minh chứng</strong> · Mục tiêu mức 3 cho kiến thức lõi, mức 4 cho nội dung về dự án của mình. Đối chiếu hành vi triển khai và tình trạng chứng chỉ trước khi trình bày trong phỏng vấn.</p>
    </section>`;
}

const dayNav = (id, section, count) => {
  const labels = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
  return `<nav class="day-tabs" aria-label="Chọn buổi học">${weekdays.slice(0, count).map((label, i) => {
    const done = i < days.length && finished(i) && dayState(i).attended;
    return `<a href="#${section}/${i + 1}" aria-label="${label} · ${days[i]?.title ?? 'Ngày nghỉ'}${done ? ' · Đã xong' : ''}" ${i === id ? 'aria-current="page"' : ''}>
      <span class="day-short" aria-hidden="true">${labels[i]}</span><span class="day-long" aria-hidden="true">${label}</span>${done ? icon('check', 13) : ''}</a>`;
  }).join('')}</nav>`;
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
    ${graded ? `<p class="result-banner"><strong>${scoreOf(id, entry.quiz)}/${days[id].quiz.length} câu đúng</strong> · Nộp ngày ${displayDate(entry.quizDate)}</p>` : ''}
    <form id="quiz-form">
    ${days[id].quiz.map(([question, options, correct, feedback], i) => `<fieldset><legend lang="ja">${i + 1}. ${esc(question)}</legend>
      ${options.map((option, o) => {
        const style = graded && o === correct ? ' right' : graded && o === entry.quiz[i] ? ' wrong' : '';
        return `<label class="quiz-option${style}"><input type="radio" name="quiz-${i}" value="${o}" required ${graded && entry.quiz[i] === o ? 'checked' : ''} ${graded ? 'disabled' : ''}> <span>${esc(option)}${style ? ` <small>${style === ' right' ? '(Đáp án đúng)' : '(Đã chọn)'}</small>` : ''}</span></label>`;
      }).join('')}${graded ? `<p class="quiz-feedback">${feedback}</p>` : ''}</fieldset>`).join('')}
      ${graded ? '<button class="button secondary" data-retry type="button">Làm lại test</button>' : '<button class="button primary" type="submit">Nộp test</button>'}
    </form></div>`;
}

const rhythmTask = (day, index) => day.rhythm[index].split(' · ')[1];

function lessonPage(id, test) {
  const day = days[id];
  const weekNav = `<p class="week-line">Tuần 1 / ${roadmap.length} · ${roadmap[0][0]}</p>${dayNav(id, 'lesson', 7)}`;
  if (!day) return `${weekNav}${title('Chủ nhật nghỉ', 'Giữ ngày nghỉ để học đều. Để các lượt ôn tới buổi học tiếp theo.')}
    <div class="inline-actions">${action('roadmap', 'Xem lộ trình')}${action('progress', 'Xem lịch ôn', 'button secondary')}</div>`;

  const entry = dayState(id);
  const offset = day.baseline ? 1 : 0;
  const vocabIndex = day.tasks.length - 2;
  const theoryChecks = day.taskSteps ? [] : [offset];
  const labChecks = day.taskSteps?.lab ?? [offset + 1];
  const speakingChecks = day.taskSteps?.speaking ?? [offset + 2];
  const checkOrder = [...(day.baseline ? [0] : []), ...theoryChecks, vocabIndex, ...labChecks, ...speakingChecks];
  const nextCheck = checkOrder.find(index => !entry.checks[index]);
  const completeCount = day.tasks.slice(0, -1).filter((_, i) => entry.checks[i]).length + Number(Boolean(entry.quiz.length));
  const openTest = test || quizRetries.has(id) || (nextCheck === undefined && !entry.quiz.length);
  const check = index => `<label class="task-check"><input type="checkbox" data-check="${index}" ${entry.checks[index] ? 'checked' : ''}><span>${day.tasks[index]}</span></label>`;
  const stage = (name, duration, instruction, body, { checks = [], open = false, done = false } = {}) => {
    const hasStatus = checks.length > 0 || name === 'Test cuối buổi';
    const complete = done || (checks.length > 0 && checks.every(index => entry.checks[index]));
    return `
    <details class="study-step" ${open ? 'open' : ''}>
      <summary>
        <span class="step-status${complete ? ' complete' : ''}${hasStatus ? '' : ' untracked'}" role="img" aria-label="${complete ? 'Đã xong' : 'Chưa xong'}" ${hasStatus ? '' : 'aria-hidden="true"'}>${complete ? icon('check', 13) : ''}</span>
        <span class="step-heading"><strong>${name}</strong><span>${instruction}</span></span>
        ${duration ? `<span class="step-duration">${duration} phút</span>` : ''}
      </summary>
      <div class="step-body">${body}${checks.map(check).join('')}</div>
    </details>`;
  };

  return `${weekNav}
    <div class="session-title">
      ${title(day.title, `<strong>Mục tiêu:</strong> ${day.goal}`)}
      <div class="attendance">
        <button class="button ${entry.attended ? 'secondary' : 'primary'}" type="button" data-attend aria-pressed="${Boolean(entry.attended)}">${entry.attended ? 'Bỏ điểm danh' : 'Điểm danh hôm nay'}</button>
        <small class="muted" id="attendance-date">${entry.attended ? `Đã điểm danh ${displayDate(entry.attended)}` : ''}</small>
      </div>
    </div>
    <details class="n2-plan">
      <summary><strong>JLPT N2</strong><span>150 phút</span></summary>
      <ul>
        <li><strong>90 phút</strong> · Ôn từ và kanji đến hạn, học bài ngữ pháp N2 kế tiếp trong tài liệu đang dùng, rồi đặt hai câu.</li>
        <li><strong>60 phút</strong> · Làm một phần đọc và một phần nghe. So đáp án rồi ghi lại một lỗi bạn muốn sửa ở buổi sau.</li>
      </ul>
    </details>
    <section class="study" aria-labelledby="study-title">
      <div class="study-heading">
        <div><h2 id="study-title">Tiếng Nhật kỹ thuật</h2><span class="muted">90 phút · Làm lần lượt từ trên xuống</span></div>
        <span id="lesson-status" class="completion" role="status">${completeCount}/${day.tasks.length} mục đã xong</span>
      </div>
      <div class="study-steps">
        ${day.baseline ? stage('Đánh giá đầu vào', '', 'Nói 60 giây trước khi mở video.', `
          <p lang="ja" class="quote">${day.prompt}</p><p>${day.baseline}</p>
          ${action(`interview/${id + 1}`, 'Mở phần ghi âm', 'text-link')}`,
          { checks: [0], open: !test && nextCheck === 0 }) : ''}
        ${stage('Học kiến thức', 20, rhythmTask(day, 0), `
          <div class="resource-list">${day.resources.map(resourceCard).join('')}</div>
          <p class="muted">Đã xác minh truy cập công khai ngày ${verifiedOn}.</p>
          <h3>Ý cần nắm</h3><p lang="ja" class="quote">${day.jp}</p>
          <ol class="concepts">${day.points.map(point => `<li>${point}</li>`).join('')}</ol>`,
          { checks: theoryChecks, open: !test && nextCheck === (theoryChecks[0] ?? vocabIndex) })}
        ${stage('Ôn từ vựng', 10, rhythmTask(day, 1), `
          <p>Đọc thành tiếng, tự nhắc nghĩa, rồi mở câu mẫu để kiểm tra.</p>
          <div class="word-grid compact">${day.words.map(word => wordCard(word)).join('')}</div>
          ${action('vocabulary', 'Mở sổ từ vựng và tự đánh giá', 'text-link')}`,
          { checks: [vocabIndex], open: !test && nextCheck === vocabIndex && theoryChecks.length > 0 })}
        ${stage('Làm bài Java', 20, rhythmTask(day, 2), `
          <p>${day.exercise}</p>
          <p class="muted">Dùng JDK 21 và lưu tệp vào thư mục bài tập riêng.</p>
          <div class="code-card"><div><strong>${day.file}</strong><button type="button" data-copy="code">Sao chép</button></div><pre><code>${esc(day.code)}</code></pre></div>
          <div class="code-card"><div><strong>Terminal</strong><button type="button" data-copy="command">Sao chép</button></div><pre><code>${esc(day.command)}</code></pre></div>
          <details class="detail-block"><summary>Xem kết quả đối chiếu</summary><p>${day.expected}</p></details>`,
          { checks: labChecks, open: !test && labChecks.includes(nextCheck) })}
        ${stage('Luyện nói tiếng Nhật', 30, `15 phút ${rhythmTask(day, 3)} · 15 phút ${rhythmTask(day, 4)}`, `
          <p>Trong phần tự giải thích, dành 5–10 phút nói từ trí nhớ.</p>
          <p lang="ja" class="quote">${day.prompt}</p>
          <details class="detail-block"><summary>Mở câu mẫu để luyện đọc</summary>
            <p lang="ja">${day.model}</p>
            <p>Mẫu câu <span lang="ja">～とは、～という仕組みです</span> và <span lang="ja">～によって</span>.</p>
          </details>
          ${action(`interview/${id + 1}`, 'Luyện câu tiếp theo, ghi âm và tự chấm', 'text-link')}`,
          { checks: speakingChecks, open: !test && speakingChecks.includes(nextCheck) })}
        ${stage('Test cuối buổi', 10, entry.quiz.length && !quizRetries.has(id)
          ? `Đã nộp · ${scoreOf(id, entry.quiz)}/${day.quiz.length} câu đúng`
          : `Làm ${day.quiz.length} câu từ trí nhớ, rồi xem lời giải.`,
          quizPage(id), { open: openTest, done: Boolean(entry.quiz.length) })}
      </div>
    </section>
    <details class="session-log">
      <summary><strong>Ghi lại buổi học</strong><span>Số phút, mức làm chủ và lỗi cần ôn</span></summary>
      <form id="log-form" class="form-stack">
        <label>Tổng số phút học<input type="number" min="0" max="1440" name="minutes" value="${entry.minutes}"></label>
        <label>Mức làm chủ (tự đánh giá)<select name="level">${mastery.map((label, i) => `<option value="${i}" ${i === entry.level ? 'selected' : ''}>${i} · ${label}</option>`).join('')}</select></label>
        <label>Minh chứng và lỗi cần ôn<textarea name="notes" maxlength="1500" rows="3" placeholder="Ví dụ: còn nhầm JDK và JVM.">${esc(entry.notes)}</textarea></label>
        <button class="button secondary" type="submit">Lưu nhật ký</button>
      </form>
    </details>
    <div class="session-footer">
      ${action('roadmap', 'Xem lộ trình', 'text-link')}
      ${action(`lesson/${id + 2}`, id === days.length - 1 ? 'Xem ngày nghỉ' : 'Buổi tiếp theo')}
    </div>`;
}

const quizRetries = new Set();

function vocabularyPage() {
  return `${title('Sổ tay từ vựng', 'Tuần 1 · Luyện cách đọc, cụm từ và câu mẫu tiếng Nhật.')}
    <section class="panel padded"><label class="search-label">Tìm bằng tiếng Nhật, kana hoặc tiếng Việt<input type="search" id="word-search" placeholder="Ví dụ: 参照, さんしょう, tham chiếu"></label>
      <div id="word-cards" class="word-grid">${vocabulary.map((_, i) => wordCard(i, true)).join('')}</div>
      <p id="word-empty" hidden>Không tìm thấy từ vựng phù hợp.</p>
    </section>`;
}

function interviewPage(id) {
  const entry = interviewState(id);
  const day = days[id];
  const scoreEntries = rubric.filter(([key]) => Number.isInteger(entry.scores[key]));
  const total = scoreEntries.reduce((sum, [key]) => sum + entry.scores[key], 0);
  return `${title('Luyện phỏng vấn', 'Trả lời từng câu bằng tiếng Nhật, đối chiếu mẫu rồi tự chấm.')}
    ${dayNav(id, 'interview', 6)}
    <div class="lesson-grid"><div class="stack">
      <section class="panel padded">${heading('mic', day.title, entry.stage === 0 ? 'Câu chính' : entry.stage === 1 ? 'Câu hỏi tiếp theo' : 'Đối chiếu sau khi trả lời')}
      ${entry.stage > 0 ? `<details class="detail-block" ${entry.stage === 1 ? 'open' : ''}><summary>Đối chiếu câu chính</summary>
        <p lang="ja">${day.prompt}</p>${entry.response ? `<p class="typed-answer" lang="ja">${esc(entry.response)}</p>` : ''}
        <p lang="ja" class="quote">${day.model}</p><p>Đối chiếu thuật ngữ, thứ tự giải thích và cách nối câu. Sửa một ý kỹ thuật và một cách diễn đạt trước khi sang câu tiếp theo.</p></details>` : ''}
      ${entry.stage === 2 ? `<div class="callout"><strong>Câu hỏi tiếp theo</strong><p lang="ja">${day.followup}</p>
        ${entry.followup ? `<p class="typed-answer" lang="ja">${esc(entry.followup)}</p>` : ''}<p lang="ja" class="quote">${day.followModel}</p><p>Kiểm tra câu trả lời có nêu điều kiện hoặc giải thích kết quả quan sát được. Chấm theo minh chứng vừa luyện.</p></div>
        <button type="button" class="button secondary" data-practice-again>Luyện lại từ câu chính</button>` :
      `<p class="quote" lang="ja">${entry.stage === 0 ? day.prompt : day.followup}</p>
        <form id="interview-form" class="form-stack">
          <label>Ghi lại câu trả lời tiếng Nhật<textarea lang="ja" rows="5" maxlength="3000" name="answer">${esc(entry.stage === 0 ? entry.response : entry.followup)}</textarea></label>
          <div class="inline-actions"><button type="submit" class="button primary">Xem mẫu trả lời</button><button type="button" class="button secondary" data-record>${icon('mic', 17)}Ghi âm</button></div>
          <small class="muted">Bạn có thể trả lời thành tiếng rồi mở mẫu. Bản ghi nghe và tải xuống ngay tại đây.</small><div id="recording"></div>
        </form>`}
      </section>
      <section class="panel padded">${heading('flag', 'Câu hỏi cho các tuần sau')}
        <details class="detail-block"><summary>Ngân hàng chủ đề</summary><ul lang="ja">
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
      </section></div>
    <section class="panel padded self-score">${heading('chart', 'Tự chấm theo minh chứng', 'Mỗi tiêu chí 0–20 điểm.')}
      <form id="score-form" class="form-stack">
        <label>Hình thức trả lời<select name="method">
          ${[['typed', 'Văn bản'], ['spoken', 'Tự đánh giá bài nói'], ['recorded', 'Đã nghe lại bản ghi']].map(([value, label]) => `<option value="${value}" ${entry.method === value ? 'selected' : ''}>${label}</option>`).join('')}
        </select></label>
        ${rubric.map(([key, label]) => `<label>${label}<input name="${key}" type="number" min="0" max="20" value="${entry.scores[key] ?? ''}" ${key === 'fluency' && entry.method === 'typed' ? 'disabled' : ''}></label>`).join('')}
        <p class="muted">Với câu trả lời dạng văn bản, để trống điểm trôi chảy.</p>
        <button class="button secondary" type="submit">Lưu điểm tự chấm</button>
        ${scoreEntries.length ? `<p class="result-banner" id="score-total">${total}/${scoreEntries.length * 20} điểm theo ${scoreEntries.length} tiêu chí đã chấm</p>` : ''}
      </form>
    </section></div>`;
}

function progressPage() {
  const entries = reviews();
  const due = entries.filter(item => !item.done && item.due <= today());
  const upcoming = entries.filter(item => !item.done && item.due > today());
  const done = entries.filter(item => item.done);
  const studiedMinutes = days.reduce((sum, _, id) => sum + dayState(id).minutes, 0);
  const reviewList = items => `<div class="review-list">${items.map(item => `<article class="review-row">
    <div><strong>${item.day.title}</strong><small>+${item.gap} ngày · ${displayDate(item.due)}${item.done ? ` · Đã ôn ${displayDate(item.done)}` : ''}</small></div>
    <div class="inline-actions">${action(`interview/${item.id + 1}`, 'Câu luyện nói', 'button secondary small')}
    <button type="button" class="button ${item.done ? 'secondary' : 'primary'} small" data-review="${item.key}">${item.done ? 'Bỏ đánh dấu' : 'Đã ôn'}</button></div></article>`).join('')}</div>`;
  return `${title('Tiến độ học tập', 'Theo dõi điểm danh, điểm test, minh chứng và các lượt ôn cách quãng.')}
    <section class="metrics" aria-label="Tổng kết">
      ${metric('calendar', 'Điểm danh', `${attendedCount()}<span>/6 ngày</span>`, 'Tuần 01')}
      ${metric('clock', 'Thời gian đã ghi', `${studiedMinutes}<span> phút</span>`, 'Từ nhật ký từng buổi')}
      ${metric('target', 'Hoàn thành checklist', `${days.filter((_, id) => finished(id)).length}<span>/6 bài</span>`, 'Bao gồm test cuối ngày')}
    </section>
    <div class="stack">
    <section class="panel padded">${heading('refresh', 'Lịch ôn cách quãng', 'Lịch tính từ ngày điểm danh. Nói lại từ trí nhớ trước khi mở câu mẫu.')}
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
    <section class="panel padded form-stack">
      ${heading('refresh', 'Đồng bộ tiến độ', 'Nhập mã đồng bộ riêng để lưu tiến độ hiện tại lên Supabase và tiếp tục trên thiết bị khác.')}
      <p id="sync-status" class="muted" role="status">${esc(cloud.status)}</p>
      <div id="sync-controls" class="form-stack" data-connected="${Boolean(cloud.key)}">${syncControls()}</div>
    </section>
    <section class="panel padded">${heading('download', 'Sao lưu tiến độ', 'Xuất tệp JSON để giữ một bản riêng hoặc khôi phục thủ công.')}
      <div class="inline-actions"><button class="button primary" type="button" data-export>Xuất bản sao</button>
       <label class="button secondary import-label">Nhập bản sao<input type="file" accept="application/json,.json" id="import"></label></div>
    </section></div>`;
}

let recording = null;
function stopRecording() {
  if (recording?.recorder.state === 'recording') recording.recorder.stop();
  recording?.stream.getTracks().forEach(track => track.stop());
  recording = null;
}

let recordingUrl;
function render(focus = false) {
  stopRecording();
  if (recordingUrl) {
    URL.revokeObjectURL(recordingUrl);
    recordingUrl = '';
  }
  const { view, id, quiz, resume } = route();
  if (resume) history.replaceState(null, '', `#lesson/${id + 1}`);
  const pages = { roadmap: roadmapPage, lesson: lessonPage, vocabulary: vocabularyPage, interview: interviewPage, progress: progressPage };
  renderChrome(view, id);
  document.title = `${titles[view]} · IT日本語`;
  main.innerHTML = pages[view](id, quiz);
  if (focus) {
    if (quiz && document.querySelector('#daily-test')) {
      const section = document.querySelector('#daily-test');
      section.tabIndex = -1;
      section.focus();
    } else {
      window.scrollTo(0, 0);
      main.focus({ preventScroll: true });
    }
  }
}

function setCheckStatus(id, checkbox) {
  const entry = dayState(id);
  const step = checkbox.closest('.study-step');
  const stepDone = [...step.querySelectorAll('[data-check]')].every(item => item.checked);
  const stepStatus = step.querySelector('.step-status');
  stepStatus.classList.toggle('complete', stepDone);
  stepStatus.setAttribute('aria-label', stepDone ? 'Đã xong' : 'Chưa xong');
  stepStatus.innerHTML = stepDone ? icon('check', 13) : '';
  if (stepDone && step.nextElementSibling) {
    const next = step.nextElementSibling;
    step.open = false;
    next.open = true;
    next.querySelector('summary').focus();
  }
  const total = days[id].tasks.length;
  const checked = days[id].tasks.slice(0, -1).filter((_, i) => entry.checks[i]).length;
  document.querySelector('#lesson-status').textContent = `${checked + Number(Boolean(entry.quiz.length))}/${total} mục đã xong`;
}

window.addEventListener('hashchange', () => render(true));
window.addEventListener('storage', event => {
  if (event.key !== storageKey) return;
  try { state = event.newValue ? validatedBackup(JSON.parse(event.newValue)) : blank(); }
  catch { return; }
  render();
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

document.addEventListener('change', async event => {
  const element = event.target;
  const { id } = route();
  if (element.matches('[data-check]')) {
    const entry = state.days[id] ??= dayState(id);
    entry.checks[Number(element.dataset.check)] = element.checked;
    save();
    setCheckStatus(id, element);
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
  if (element.id === 'import' && element.files[0]) {
    try {
      if (element.files[0].size > 500_000) throw new Error('Tệp sao lưu quá lớn.');
      const backup = validatedBackup(JSON.parse(await element.files[0].text()));
      if (!window.confirm('Thay tiến độ hiện tại bằng dữ liệu trong bản sao lưu?')) return;
      state = backup;
      quizRetries.clear();
      save('Đã nhập tiến độ.');
      render();
    } catch (error) {
      notify(error instanceof SyntaxError ? 'Tệp sao lưu không phải JSON hợp lệ.' : error.message);
    } finally {
      element.value = '';
    }
  }
});

document.addEventListener('submit', async event => {
  const form = event.target;
  if (form.id === 'sync-form') {
    event.preventDefault();
    try {
      await cloud.connect(String(new FormData(form).get('code')));
    } catch (error) {
      notify(error.message);
    }
    return;
  }
  if (!['quiz-form', 'log-form', 'interview-form', 'score-form'].includes(form.id)) return;
  event.preventDefault();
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
    render();
    const banner = document.querySelector('#daily-test .result-banner');
    banner.closest('.study-step').open = true;
    banner.tabIndex = -1;
    banner.focus();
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
    render();
  }
  if (form.id === 'score-form') {
    const entry = state.interviews[id] ??= interviewState(id);
    entry.method = fields.get('method');
    entry.scores = Object.fromEntries(rubric.flatMap(([key]) => {
      const value = fields.get(key);
      return value !== null && value !== '' && isNumber(Number(value), 0, 20) ? [[key, Number(value)]] : [];
    }));
    save('Đã lưu điểm tự chấm.');
    render();
  }
});

async function toggleRecording(button) {
  if (recording) {
    recording.recorder.stop();
    return;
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
    const output = document.querySelector('#recording');
    recording = { recorder, stream };
    recorder.addEventListener('dataavailable', event => { if (event.data.size) chunks.push(event.data); });
    recorder.addEventListener('stop', () => {
      stream.getTracks().forEach(track => track.stop());
      if (recording?.recorder === recorder) recording = null;
      if (!output.isConnected) return;
      button.textContent = 'Ghi âm lại';
      if (!chunks.length) return;
      if (recordingUrl) URL.revokeObjectURL(recordingUrl);
      const clip = new Blob(chunks, { type: recorder.mimeType });
      const extension = clip.type.includes('mp4') ? 'm4a' : clip.type.includes('ogg') ? 'ogg' : 'webm';
      recordingUrl = URL.createObjectURL(clip);
      output.innerHTML = `<audio controls aria-label="Bản ghi luyện nói" src="${recordingUrl}"></audio><a download="luyen-noi-${today()}.${extension}" href="${recordingUrl}">Tải bản ghi</a>`;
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
  if (button.matches('[data-sync-now]')) await cloud.run();
  if (button.matches('[data-copy-sync]')) {
    try {
      await navigator.clipboard.writeText(cloud.key);
      notify('Đã sao chép mã đồng bộ.');
    } catch {
      notify('Trình duyệt chưa cấp quyền sao chép mã.');
    }
  }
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
    render();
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
    render();
  }
  if (button.matches('[data-record]')) await toggleRecording(button);
  if (button.matches('[data-review]')) {
    const item = reviews().find(review => review.key === button.dataset.review);
    if (!item) return;
    if (item.done) delete state.reviews[item.key];
    else state.reviews[item.key] = { anchor: item.anchor, date: today() };
    save(item.done ? 'Đã bỏ đánh dấu lượt ôn.' : 'Đã ghi nhận lượt ôn.');
    render();
  }
  if (button.matches('[data-export]')) {
    const url = URL.createObjectURL(new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `it-nihongo-${today()}.json`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
});

document.querySelector('.skip').addEventListener('click', event => {
  event.preventDefault();
  main.focus();
});
render(route().quiz);
void cloud.run();
if (loadWarning) notify(loadWarning);
