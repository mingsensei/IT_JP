import { phases, roadmap } from './roadmap.js';
import { days, mastery, resources, rubric, verifiedOn, vocabulary } from './week1.js';

const icons = {
  home: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  map: '<path d="m3 7 6-4 6 4 6-4v14l-6 4-6-4-6 4V7Zm6-4v14m6-10v14"/>',
  book: '<path d="M12 6a5 5 0 0 0-4-2H3v15h5a5 5 0 0 1 4 2 5 5 0 0 1 4-2h5V4h-5a5 5 0 0 0-4 2Zm0 0v15"/>',
  cards: '<rect x="5" y="6" width="15" height="14" rx="2"/><path d="M16 3H5a3 3 0 0 0-3 3v10m7-5h7m-7 4h5"/>',
  mic: '<rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2m-7 9v3m-3 0h6"/>',
  chart: '<path d="M4 4v16h16M9 15v-4m5 4V7m5 8v-6"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18m-13 5h2m4 0h2"/>',
  check: '<path d="m5 12 4 4 10-10"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  code: '<path d="m8 7-5 5 5 5m8-10 5 5-5 5m-2-14-4 18"/>',
  refresh: '<path d="M20 11a8 8 0 1 0-2 6m2-11v5h-5"/>',
  play: '<path d="m9 5 11 7-11 7V5Z"/>',
  mug: '<path d="M4 8h13v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5V8Zm13 1h2a2 2 0 0 1 0 4h-2M3 21h16M8 5V3m5 2V3"/>',
  download: '<path d="M12 3v13m-5-5 5 5 5-5M4 16v5h16v-5"/>',
  flag: '<path d="M5 22V4c4-4 9 4 15 0v11c-6 4-11-4-15 0"/>',
};
const icon = (name, size = 20) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]}</svg>`;
const esc = (value = '') => String(value).replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[char]);
const weekdays = ['Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy', 'Chủ nhật'];
const navigation = [
  ['overview', 'home', 'Tổng quan'], ['roadmap', 'map', 'Lộ trình 24 tuần'],
  ['lesson/1', 'book', 'Bài học'], ['vocabulary', 'cards', 'Từ vựng'],
  ['interview/1', 'mic', 'Phỏng vấn'], ['progress', 'chart', 'Tiến độ'],
];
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
        checks: day.tasks.slice(0, -1).map((_, i) => entry.checks?.[i] === true),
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
const sidebar = document.querySelector('#sidebar');
const topbar = document.querySelector('#topbar');
const noticeArea = document.querySelector('#notice');

let noticeTimer;
function notify(message) {
  window.clearTimeout(noticeTimer);
  noticeArea.textContent = message;
  noticeArea.classList.add('visible');
  noticeTimer = window.setTimeout(() => noticeArea.classList.remove('visible'), 4500);
}

function save(message) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(state));
    if (message) notify(message);
  } catch {
    notify('Trình duyệt không lưu được tiến độ. Hãy xuất bản sao trong mục Tiến độ.');
  }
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
  return { view: ['roadmap', 'vocabulary', 'progress'].includes(view) ? view : 'overview', id: 0 };
}

const titles = Object.fromEntries(navigation.map(([url, , label]) => [url.split('/')[0], label]));
const title = (text, subtitle, tag = '') => `<div class="page-title">${tag ? `<div class="eyebrow">${tag}</div>` : ''}
  <h1>${text}</h1><p>${subtitle}</p></div>`;
const action = (url, text, className = 'button primary', glyph = '') => `<a class="${className}" href="#${url}">${glyph ? icon(glyph, 17) : ''}${text}</a>`;
const heading = (glyph, text, subtitle = '') => `<div class="section-title"><div class="section-symbol">${icon(glyph, 19)}</div><div><h2>${text}</h2>${subtitle ? `<p>${subtitle}</p>` : ''}</div></div>`;
const metric = (glyph, color, label, value, detail) => `<article class="metric"><div class="metric-icon ${color}">${icon(glyph, 20)}</div><div><p>${label}</p><strong>${value}</strong><small>${detail}</small></div></article>`;

function renderChrome(view) {
  const count = attendedCount();
  sidebar.innerHTML = `<a class="brand" href="#overview"><span class="brand-icon">${icon('code', 22)}</span><span><strong>IT<span lang="ja">日本語</span></strong><small>Technical Japanese</small></span></a>
    <nav aria-label="Điều hướng chính">
      <div class="nav-group">KHÔNG GIAN HỌC TẬP</div>
      ${navigation.map(([url, glyph, label]) => {
        const active = url.split('/')[0] === view;
        const link = view !== 'lesson' && url === 'lesson/1' ? `lesson/${nextDay()}` : url;
        return `<a href="#${link}" class="nav-item${active ? ' active' : ''}" ${active ? 'aria-current="page"' : ''}>${icon(glyph, 19)}<span>${label}</span></a>`;
      }).join('')}
    </nav>
    <div class="side-bottom">
      <div class="side-progress"><div><strong>Tiến độ tuần 01</strong><span>${Math.round(count / 6 * 100)}%</span></div><progress value="${count}" max="6" aria-label="Điểm danh tuần 1"></progress><small>${count}/6 ngày đã điểm danh</small></div>
      <div class="side-footer"><span class="side-avatar" lang="ja">学</span><div><strong>Workspace cá nhân</strong><small>Java Backend · Fullstack</small></div></div>
    </div>`;
  topbar.innerHTML = `<div class="breadcrumb"><span>Workspace</span><span class="slash">/</span><strong>${titles[view]}</strong></div>
    <span class="date-today">${icon('calendar', 17)}${displayDate(today())}</span>`;
}

function overview() {
  const count = attendedCount();
  const tested = days.filter((_, id) => dayState(id).quiz.length).length;
  const due = reviews().filter(review => !review.done && review.due <= today()).length;
  const next = nextDay();
  return `${title('Tổng quan học tập', 'Tiếng Nhật kỹ thuật cho lộ trình Java Backend và Fullstack.')}
    <section class="hero" aria-labelledby="week-title">
      <div class="hero-art" aria-hidden="true"><div class="sun"></div><div class="hero-kanji" lang="ja">実行</div><div class="terminal"><div class="terminal-bar"><i></i><i></i><i></i><span>Hello.java</span></div><div class="terminal-text"><span>01</span> <b>javac</b> Hello.java<br><span>02</span> <b>java</b> Hello<br><span>03</span> <em lang="ja">こんにちは、Java！</em></div></div></div>
      <div class="hero-copy"><div class="hero-tag"><i></i> TUẦN 01 <span> / 24</span></div>
      <p lang="ja" class="hero-jp">Javaの実行の仕組み</p><h2 id="week-title">Java nền tảng</h2>
      <p class="hero-detail">Hiểu cách Java thực thi, phân biệt kiểu dữ liệu, stack và heap, rồi giải thích bằng tiếng Nhật.</p>
      <div class="hero-actions">${action(`lesson/${next}`, count === 0 && tested === 0 ? 'Bắt đầu học' : next === 7 ? 'Xem ngày nghỉ' : 'Tiếp tục học', 'button light', 'play')}
      ${action('roadmap', 'Xem lộ trình', 'button hero-link')}</div></div>
    </section>
    <section class="metrics" aria-label="Thống kê tuần 1">
      ${metric('calendar', 'rose', 'Điểm danh', `${count}<span>/6 ngày</span>`, 'Tuần học đầu tiên')}
      ${metric('check', 'mint', 'Test đã nộp', `${tested}<span>/6 bài</span>`, 'Có điểm và giải thích')}
      ${metric('refresh', 'lavender', 'Đến hạn ôn', `${due}<span> lượt</span>`, 'Mốc +1, +3, +7, +14, +30 ngày')}
    </section>
    <div class="dashboard-grid">
      <section class="panel schedule" aria-labelledby="schedule-heading">
        <div class="panel-header"><div><h2 id="schedule-heading">Kế hoạch tuần 1</h2><p>6 buổi học và 1 ngày nghỉ</p></div>${icon('calendar', 21)}</div>
        ${weekdays.map((label, id) => {
          const day = days[id];
          const date = dayState(id).attended;
          return `<a class="schedule-row${next === id + 1 ? ' current' : ''}" href="#lesson/${id + 1}">
            <span class="schedule-day">${icon(date ? 'check' : day ? 'book' : 'mug', 18)}</span>
            <span class="schedule-text"><small>${label} · ${day?.mode ?? 'Nghỉ'}</small><strong>${day?.title ?? 'Nghỉ ngơi'}</strong></span>
            <span class="pill ${date ? 'done' : next === id + 1 && day ? 'red' : ''}">${date ? 'Đã điểm danh' : day ? 'Mở bài' : 'Ngày nghỉ'}</span></a>`;
        }).join('')}
      </section>
      <div class="stack">
        <section class="panel padded objective">
          ${heading('target', 'Mục tiêu tuần', 'Đầu ra sau 6 buổi')}
          <p>Giải thích luồng chạy Java trong 60–90 giây bằng tiếng Nhật và dùng code để minh họa.</p>
          <ul class="flow" aria-label="Luồng thực thi Java"><li><code>.java</code></li><li><code>javac</code></li><li><code>.class</code></li><li><code>JVM</code></li></ul>
          <p lang="ja" class="quote">Javaの実行の仕組みを説明できます。</p>
        </section>
        <section class="panel padded">
          ${heading('clock', 'Nhịp học hằng ngày')}
          <ul class="time-list"><li><span>N2 · Từ vựng, ngữ pháp, kanji</span><strong>90 phút</strong></li><li><span>N2 · Đọc và nghe</span><strong>60 phút</strong></li><li><span>Đọc/nghe kỹ thuật</span><strong>45 phút</strong></li><li><span>Nói và thực hành kỹ thuật</span><strong>45 phút</strong></li></ul>
          <p class="muted">Nói từ trí nhớ 5–10 phút mỗi buổi. Khi mệt, giảm khối lượng và giữ ngày nghỉ.</p>
        </section>
      </div>
    </div>`;
}

function roadmapPage() {
  return `${title('Lộ trình 24 tuần', 'Tháng 12/2026 – tháng 05/2027 · 216 giờ tiếng Nhật kỹ thuật · Hướng tới N2 tháng 07/2027.')}
    <div class="roadmap-grid">${phases.map((phase, p) => `<section class="panel phase"><div class="panel-header"><div><h2>${phase}</h2><p>Tuần ${p * 4 + 1}–${p * 4 + 4}</p></div>${icon('map', 21)}</div>
      ${roadmap.slice(p * 4, p * 4 + 4).map(([name, terms, output, search], i) => {
        const number = p * 4 + i + 1;
        return `<details class="roadmap-week" ${number === 1 ? 'open' : ''}><summary><span>Tuần ${String(number).padStart(2, '0')}</span><strong>${name}</strong></summary><div class="roadmap-detail">
          <p>${terms}</p><p><strong>Đầu ra</strong> · ${output}</p>
          ${number === 1 ? action('lesson/1', 'Mở bài học', 'button primary') : `<p class="muted">Bài học chi tiết sẽ được soạn theo tiến độ.</p><a target="_blank" rel="noopener noreferrer" href="https://www.youtube.com/results?search_query=${encodeURIComponent(search)}">Tìm trên YouTube · chưa kiểm chứng video</a>`}
        </div></details>`;
      }).join('')}</section>`).join('')}</div>
    <section class="panel padded learning-rules">${heading('flag', 'Mục tiêu dài hạn')}
      <p><strong>Từ vựng</strong> · 300–500 thuật ngữ chủ động cùng mẫu câu N3. Tập định nghĩa, giải thích cơ chế, nêu mục đích, ví dụ và đánh đổi.</p>
      <p><strong>Kỹ năng nói theo tháng</strong> · 1 phút, 2–3 phút, trả lời tự phát, thảo luận 10–15 phút, trình bày kiến trúc, phỏng vấn 30–45 phút.</p>
      <p><strong>Minh chứng</strong> · Mục tiêu mức 3 cho kiến thức lõi, mức 4 cho nội dung về dự án của mình. Đối chiếu hành vi triển khai và tình trạng chứng chỉ trước khi trình bày trong phỏng vấn.</p>
    </section>`;
}

const dayNav = (id, section, count) => `<nav class="day-tabs" aria-label="Chọn ngày">${weekdays.slice(0, count).map((label, i) => `<a href="#${section}/${i + 1}" ${i === id ? 'aria-current="page"' : ''}>${label}${section === 'lesson' && dayState(i).attended ? icon('check', 14) : ''}</a>`).join('')}</nav>`;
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
  return `<section class="panel padded quiz" id="daily-test">${heading('check', 'Test cuối ngày', 'Trả lời theo trí nhớ. Sau khi nộp, xem lời giải và ghi lại điểm cần ôn.')}
    ${graded ? `<p class="result-banner"><strong>${scoreOf(id, entry.quiz)}/${days[id].quiz.length} câu đúng</strong> · Nộp ngày ${displayDate(entry.quizDate)}</p>` : ''}
    <form id="quiz-form">
    ${days[id].quiz.map(([question, options, correct, feedback], i) => `<fieldset><legend lang="ja">${i + 1}. ${esc(question)}</legend>
      ${options.map((option, o) => {
        const style = graded && o === correct ? ' right' : graded && o === entry.quiz[i] ? ' wrong' : '';
        return `<label class="quiz-option${style}"><input type="radio" name="quiz-${i}" value="${o}" required ${graded && entry.quiz[i] === o ? 'checked' : ''} ${graded ? 'disabled' : ''}> <span>${esc(option)}${style ? ` <small>${style === ' right' ? '(Đáp án đúng)' : '(Đã chọn)'}</small>` : ''}</span></label>`;
      }).join('')}${graded ? `<p class="quiz-feedback">${feedback}</p>` : ''}</fieldset>`).join('')}
      ${graded ? '<button class="button secondary" data-retry type="button">Làm lại test</button>' : '<button class="button primary" type="submit">Nộp test</button>'}
    </form></section>`;
}

function lessonPage(id, test) {
  const day = days[id];
  if (!day) return `${title('Ngày nghỉ', 'Nghỉ để duy trì nhịp học trong 24 tuần.', 'TUẦN 01 · CHỦ NHẬT')}
    ${dayNav(id, 'lesson', 7)}<section class="panel padded">${heading('mug', 'Chủ nhật nghỉ')}
    <p>Hôm nay không có bài mới, điểm danh hay test. Bạn có thể để các lượt ôn tới buổi học tiếp theo.</p>${action('progress', 'Xem tiến độ', 'button secondary')}</section>`;
  const entry = dayState(id);
  return `${title(day.title, day.goal, `TUẦN 01 · ${weekdays[id].toUpperCase()} · ${day.mode.toUpperCase()}`)}
    ${dayNav(id, 'lesson', 7)}
    <div class="lesson-grid"><div class="stack">
      ${test ? quizPage(id) : ''}
      <section class="panel padded">
        ${heading('book', 'Bài giảng', 'Đọc các ý chính rồi giải thích lại bằng lời của bạn.')}
        <p class="quote" lang="ja">${day.jp}</p>
        ${day.baseline ? `<div class="callout"><strong>Đánh giá đầu vào</strong><p>${day.baseline}</p></div>` : ''}
        <ol class="concepts">${day.points.map(point => `<li>${point}</li>`).join('')}</ol>
        <details class="detail-block"><summary>Phân bổ 90 phút kỹ thuật</summary><ul>${day.rhythm.map(step => `<li>${step}</li>`).join('')}</ul></details>
      </section>
      <section class="panel padded">${heading('play', 'Tài nguyên học', `Đã xác minh truy cập công khai ngày ${verifiedOn}.`)}
        <div class="resource-list">${day.resources.map(resourceCard).join('')}</div></section>
      <section class="panel padded">${heading('cards', 'Từ vựng trong bài')}
        <div class="word-grid compact">${day.words.map(word => wordCard(word)).join('')}</div></section>
      <section class="panel padded">${heading('code', 'Bài tập kỹ thuật', 'Dự đoán đầu ra trước khi chạy, sau đó ghi lại kết quả.')}
        <p>Khuyến nghị JDK 21. Lưu đoạn mã trong thư mục bài tập riêng.</p>
        <div class="code-card"><div><strong>${day.file}</strong><button type="button" data-copy="code">Sao chép</button></div><pre><code>${esc(day.code)}</code></pre></div>
        <div class="code-card shell-code"><div><strong>Terminal</strong><button type="button" data-copy="command">Sao chép</button></div><pre><code>${esc(day.command)}</code></pre></div>
        <p>${day.exercise}</p><details class="detail-block"><summary>Xem kết quả tham chiếu</summary><p>${day.expected}</p></details>
      </section>
      <section class="panel padded">${heading('mic', 'Luyện nói và phỏng vấn')}
        <p lang="ja" class="quote">${day.prompt}</p><p>Nói 5–10 phút từ trí nhớ. Thử mẫu <span lang="ja">～とは、～という仕組みです</span> và <span lang="ja">～によって</span>.</p>
        ${action(`interview/${id + 1}`, 'Mở câu hỏi phỏng vấn', 'button secondary', 'mic')}
      </section>
      ${test ? '' : quizPage(id)}
    </div>
    <div class="stack">
      <section class="panel padded attendance">${heading('calendar', 'Điểm danh và checklist')}
        <button class="button ${entry.attended ? 'secondary' : 'primary'} attendance-button" type="button" data-attend aria-pressed="${Boolean(entry.attended)}">${icon('check', 18)}${entry.attended ? 'Bỏ điểm danh' : 'Điểm danh hôm nay'}</button>
        <p class="muted">${entry.attended ? `Đã điểm danh ngày ${displayDate(entry.attended)}.` : 'Điểm danh để tạo lịch ôn của bài học.'}</p>
        <div class="checks">${day.tasks.map((task, i) => i === day.tasks.length - 1 ?
          `<a class="check-test" href="#lesson/${id + 1}/test"><span class="fake-check ${entry.quiz.length ? 'checked' : ''}">${entry.quiz.length ? icon('check', 13) : ''}</span>${task}</a>` :
          `<label><input type="checkbox" data-check="${i}" ${entry.checks[i] ? 'checked' : ''}><span>${task}</span></label>`).join('')}</div>
        <p class="muted" id="lesson-status">${finished(id) ? 'Đã hoàn thành checklist và nộp test.' : 'Checklist và kết quả test được lưu riêng với điểm danh.'}</p>
      </section>
      <section class="panel padded">${heading('chart', 'Nhật ký buổi học')}
        <form id="log-form" class="form-stack">
          <label>Tổng số phút học<input type="number" min="0" max="1440" name="minutes" value="${entry.minutes}"></label>
          <label>Mức làm chủ (tự đánh giá)<select name="level">${mastery.map((label, i) => `<option value="${i}" ${i === entry.level ? 'selected' : ''}>${i} · ${label}</option>`).join('')}</select></label>
          <label>Minh chứng và lỗi cần ôn<textarea name="notes" maxlength="1500" rows="4" placeholder="Ví dụ: tự vẽ luồng chạy, còn nhầm JDK và JVM.">${esc(entry.notes)}</textarea></label>
          <button class="button secondary" type="submit">Lưu nhật ký</button>
        </form>
      </section>
    </div></div>`;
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
      ${metric('calendar', 'rose', 'Điểm danh', `${attendedCount()}<span>/6 ngày</span>`, 'Tuần 01')}
      ${metric('clock', 'lavender', 'Thời gian đã ghi', `${studiedMinutes}<span> phút</span>`, 'Từ nhật ký từng buổi')}
      ${metric('target', 'mint', 'Hoàn thành checklist', `${days.filter((_, id) => finished(id)).length}<span>/6 bài</span>`, 'Bao gồm test cuối ngày')}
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
    <section class="panel padded">${heading('download', 'Sao lưu tiến độ', 'Dữ liệu được lưu trên trình duyệt hiện tại. Xuất tệp JSON để khôi phục hoặc chuyển sang trình duyệt khác.')}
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
  const { view, id, quiz } = route();
  const pages = { overview, roadmap: roadmapPage, lesson: lessonPage, vocabulary: vocabularyPage, interview: interviewPage, progress: progressPage };
  renderChrome(view);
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

function setCheckStatus(id) {
  const status = document.querySelector('#lesson-status');
  status.textContent = finished(id) ? 'Đã hoàn thành checklist và nộp test.' : 'Checklist và kết quả test được lưu riêng với điểm danh.';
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
    setCheckStatus(id);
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

document.addEventListener('submit', event => {
  const form = event.target;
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
  if (button.matches('[data-attend]')) {
    const entry = state.days[id] ??= dayState(id);
    entry.attended = entry.attended ? '' : today();
    save(entry.attended ? 'Đã điểm danh và tạo lịch ôn.' : 'Đã bỏ điểm danh.');
    render();
    document.querySelector('[data-attend]').focus({ preventScroll: true });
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
if (loadWarning) notify(loadWarning);
