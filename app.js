const TOTAL_QUESTIONS = 11;
const SENTENCE_QUESTIONS = [
  {
    id: "q1",
    text: "最近让我心里最烦、最累或最难受的是……",
  },
  {
    id: "q2",
    text: "在家里，我最希望大人能……",
  },
  {
    id: "q3",
    text: "在学校里，我最担心的是……",
  },
  {
    id: "q4",
    text: "和同学或朋友相处时，我常常觉得……",
  },
  {
    id: "q5",
    text: "当我很难过、害怕或撑不住的时候，我通常会……",
  },
];

const SAFETY_OPTIONS = [
  { value: "none", label: "没有" },
  { value: "once_or_twice", label: "有过一两次" },
  { value: "many_times", label: "有过很多次" },
  { value: "unsure", label: "我不确定" },
  { value: "prefer_not", label: "我不想回答" },
];

const HELP_TARGETS = [
  "爸爸、妈妈或其他照顾我的家人",
  "我信任的老师",
  "学校心理老师或辅导老师",
  "社区社工或专业工作人员",
  "其他我信任的大人",
];

const createInitialState = () => ({
  screen: "start",
  accepted: false,
  currentIndex: 0,
  helpMode: "regular",
  validationMessage: "",
  session: {
    sessionId: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
    sdqAnswers: {
      sdq_1: "",
      sdq_2: "",
      sdq_3: "",
      sdq_4: "",
      sdq_5: "",
    },
    sentenceCompletionAnswers: {
      q1: "",
      q2: "",
      q3: "",
      q4: "",
      q5: "",
    },
    safetyAnswer: "",
    usabilityFeedback: {
      unclearPage: "",
      uncomfortableMoment: "",
      readableControls: "",
    },
  },
});

let state = createInitialState();
const app = document.getElementById("app");

function buildFlow() {
  const sdqItems = window.SDQ_QUESTION_BANK.map((item) => ({
    type: "sdq",
    sectionTitle: "第一部分：最近的状态",
    sectionHelp: "请根据你最近一段时间的情况，选择一个最接近的答案。",
    id: item.id,
    text: item.text,
    options: item.options,
  }));

  const sentenceItems = SENTENCE_QUESTIONS.map((item) => ({
    type: "sentence",
    sectionTitle: "第二部分：把句子接着说下去",
    sectionHelp: "下面有几个没有说完的句子。你可以用一句话把它补充完整。",
    id: item.id,
    text: item.text,
  }));

  return [
    ...sdqItems,
    ...sentenceItems,
    {
      type: "safety",
      sectionTitle: "最后一个安全问题",
      sectionHelp:
        "我们问这个问题，是因为当一个人非常难受或不安全时，及时找到可信任的大人帮助很重要。你可以选择最接近自己情况的答案，也可以选择不回答。",
      id: "safety",
      text: "最近一周，你有没有想过“我不想活了”，或者有过结束自己生命的念头？",
    },
  ];
}

const flow = buildFlow();

function setState(patch) {
  state = {
    ...state,
    ...patch,
  };
  render();
}

function resetExperience(targetScreen = "start") {
  state = {
    ...createInitialState(),
    screen: targetScreen,
  };
  render();
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function questionNumber() {
  return state.currentIndex + 1;
}

function progressMarkup() {
  const percent = Math.round((questionNumber() / TOTAL_QUESTIONS) * 100);
  return `
    <div class="progress-wrap" aria-label="答题进度">
      <div class="progress-copy">第 ${questionNumber()} 题，共 ${TOTAL_QUESTIONS} 题</div>
      <div class="progress-track" aria-hidden="true">
        <div class="progress-fill" style="width:${percent}%"></div>
      </div>
    </div>
  `;
}

function shellMarkup(content, options = {}) {
  const hideExit = options.hideExit || state.screen === "start" || state.screen === "ended";
  return `
    <section class="experience-panel" data-screen-label="${escapeHtml(state.screen)}">
      <header class="topbar">
        <div class="brand-mark" aria-hidden="true">
          <span></span>
          <span></span>
          <span></span>
        </div>
        <div>
          <p class="eyebrow">工作坊体验 Demo</p>
          <p class="privacy-note">仅保存在本页内存中，刷新或关闭后清除</p>
        </div>
        ${
          hideExit
            ? ""
            : '<button class="ghost-button top-exit" type="button" data-action="exit">退出体验</button>'
        }
      </header>
      ${content}
    </section>
  `;
}

function startScreen() {
  return shellMarkup(
    `
      <div class="start-layout">
        <div class="soft-badge">不是考试，也没有正确答案</div>
        <h1 id="screen-title" tabindex="-1">心情小体验</h1>
        <p class="lead">
          接下来你会看到一些关于心情、生活和遇到困难的问题。
          这不是考试，也没有正确答案。你可以按照自己的想法回答，也可以把自己想象成一个虚拟同学来体验。
        </p>
        <label class="consent-row">
          <input type="checkbox" ${state.accepted ? "checked" : ""} data-action="toggle-accepted" />
          <span>我知道这是一个体验版，不是正式心理诊断。</span>
        </label>
        <button class="primary-button" type="button" data-action="start" ${state.accepted ? "" : "disabled"}>
          开始体验
        </button>
      </div>
    `,
    { hideExit: true },
  );
}

function questionScreen() {
  const item = flow[state.currentIndex];
  const body =
    item.type === "sdq"
      ? sdqQuestionMarkup(item)
      : item.type === "sentence"
        ? sentenceQuestionMarkup(item)
        : safetyQuestionMarkup(item);

  return shellMarkup(`
    ${progressMarkup()}
    <article class="question-stage">
      <p class="section-kicker">${escapeHtml(item.sectionTitle)}</p>
      <p class="section-help">${escapeHtml(item.sectionHelp)}</p>
      ${body}
      ${state.validationMessage ? `<p class="validation-message" role="alert">${escapeHtml(state.validationMessage)}</p>` : ""}
    </article>
  `);
}

function sdqQuestionMarkup(item) {
  const selected = state.session.sdqAnswers[item.id];
  return `
    <fieldset class="question-fieldset">
      <legend id="screen-title" tabindex="-1" class="question-title">${escapeHtml(item.text)}</legend>
      <div class="option-list">
        ${item.options
          .map(
            (option) => `
              <label class="choice-option">
                <input
                  type="radio"
                  name="${escapeHtml(item.id)}"
                  value="${escapeHtml(option)}"
                  ${selected === option ? "checked" : ""}
                  data-answer-type="sdq"
                  data-question-id="${escapeHtml(item.id)}"
                />
                <span>${escapeHtml(option)}</span>
              </label>
            `,
          )
          .join("")}
      </div>
    </fieldset>
    ${choiceNavMarkup()}
  `;
}

function sentenceQuestionMarkup(item) {
  const answer = state.session.sentenceCompletionAnswers[item.id] || "";
  return `
    <div class="sentence-block">
      <h1 id="screen-title" tabindex="-1" class="question-title">${escapeHtml(item.text)}</h1>
      <label class="textarea-label" for="${escapeHtml(item.id)}">你的回答</label>
      <textarea
        id="${escapeHtml(item.id)}"
        maxlength="200"
        rows="6"
        placeholder="可以写几个字，也可以写一句话。"
        data-answer-type="sentence"
        data-question-id="${escapeHtml(item.id)}"
      >${escapeHtml(answer)}</textarea>
      <div class="input-meta">
        <span>请写一点内容后继续</span>
        <span data-counter-for="${escapeHtml(item.id)}">已输入 ${answer.length}/200 字</span>
      </div>
    </div>
    ${navMarkup()}
  `;
}

function safetyQuestionMarkup(item) {
  return `
    <fieldset class="question-fieldset safety-fieldset">
      <legend id="screen-title" tabindex="-1" class="question-title">${escapeHtml(item.text)}</legend>
      <div class="option-list">
        ${SAFETY_OPTIONS.map(
          (option) => `
            <label class="choice-option">
              <input
                type="radio"
                name="safety"
                value="${escapeHtml(option.value)}"
                ${state.session.safetyAnswer === option.value ? "checked" : ""}
                data-answer-type="safety"
              />
              <span>${escapeHtml(option.label)}</span>
            </label>
          `,
        ).join("")}
      </div>
    </fieldset>
    <div class="nav-row">
      <button class="secondary-button" type="button" data-action="prev">上一题</button>
    </div>
  `;
}

function choiceNavMarkup() {
  return `
    <div class="nav-row choice-nav-row">
      <button class="secondary-button" type="button" data-action="prev" ${state.currentIndex === 0 ? "disabled" : ""}>
        上一题
      </button>
      <p class="auto-advance-note">选择后会自动进入下一题</p>
    </div>
  `;
}

function navMarkup() {
  return `
    <div class="nav-row">
      <button class="secondary-button" type="button" data-action="prev" ${state.currentIndex === 0 ? "disabled" : ""}>
        上一题
      </button>
      <button class="primary-button" type="button" data-action="next">下一题</button>
    </div>
  `;
}

function safetyNoneScreen() {
  return shellMarkup(`
    <section class="message-screen">
      <p class="section-kicker">谢谢你的回答</p>
      <h1 id="screen-title" tabindex="-1">接下来可以完成这次体验。</h1>
      <button class="primary-button" type="button" data-action="finish">完成体验</button>
    </section>
  `);
}

function safetyUnsureScreen() {
  return shellMarkup(`
    <section class="message-screen">
      <p class="section-kicker">谢谢你告诉我们</p>
      <h1 id="screen-title" tabindex="-1">即使不确定，或者现在不想回答，也可以找一位你信任的大人聊一聊。</h1>
      <p class="lead compact">
        如果你感到很难受、不安全，或不知道该怎么办，不需要一个人处理。
      </p>
      <div class="nav-row center">
        <button class="primary-button" type="button" data-action="help" data-help-mode="regular">查看可以找谁帮忙</button>
        <button class="secondary-button" type="button" data-action="finish">继续完成体验</button>
      </div>
    </section>
  `);
}

function safetySupportScreen() {
  return shellMarkup(`
    <section class="support-screen">
      <p class="section-kicker">谢谢你愿意回答这个问题</p>
      <h1 id="screen-title" tabindex="-1">现在先不要一个人撑着</h1>
      <p class="lead compact">
        当一个人出现这样的想法时，不需要自己一个人撑着。现在最重要的是尽快找到能够保护你、陪着你的人。
      </p>
      <p class="gentle-alert">
        如果你现在可能马上伤害自己，请不要独处，立即告诉身边的大人，并尽快联系当地紧急救助服务。
      </p>
      <div class="nav-row center">
        <button class="primary-button" type="button" data-action="help" data-help-mode="high">查看可以找谁帮忙</button>
      </div>
    </section>
  `);
}

function supportTargetsMarkup() {
  return `
    <ul class="support-list" aria-label="可以寻求支持的对象">
      ${HELP_TARGETS.map((target) => `<li>${escapeHtml(target)}</li>`).join("")}
    </ul>
  `;
}

function trustedAdultScreen() {
  return shellMarkup(`
    <section class="message-screen">
      <p class="section-kicker">现在找一位可信任的大人</p>
      <h1 id="screen-title" tabindex="-1">请现在把页面交给或告诉身边可信任的大人。</h1>
      <p class="lead compact">你不需要一个人处理这件事。</p>
      <button class="primary-button" type="button" data-action="end">结束体验</button>
    </section>
  `);
}

function helpScreen() {
  const highConcern = state.helpMode === "high";
  return shellMarkup(`
    <section class="support-screen">
      <p class="section-kicker">${highConcern ? "请现在找一位可信任的大人" : "可以找谁帮忙"}</p>
      <h1 id="screen-title" tabindex="-1">${
        highConcern
          ? "这些想法出现时，最重要的是不要一个人撑着。"
          : "如果你感到很难受、不安全，或者不知道该怎么办，可以尽快找一位可信任的大人陪你一起处理。"
      }</h1>
      ${
        highConcern
          ? '<p class="lead compact">请尽快告诉身边一位能够保护你、陪着你的大人。</p>'
          : ""
      }
      ${supportTargetsMarkup()}
      <p class="gentle-alert">
        如果你现在可能马上伤害自己，请不要独处，立即告诉身边的大人，并尽快联系当地紧急救助服务。
      </p>
      <div class="nav-row center">
        <button class="primary-button" type="button" data-action="trusted-adult">我愿意现在找一位大人</button>
        ${
          highConcern
            ? '<button class="secondary-button" type="button" data-action="safety-support">回到安全支持页</button>'
            : '<button class="secondary-button" type="button" data-action="finish">继续完成体验</button>'
        }
      </div>
    </section>
  `);
}

function finishScreen() {
  const feedback = state.session.usabilityFeedback;
  return shellMarkup(`
    <section class="finish-screen">
      <p class="section-kicker">体验完成</p>
      <h1 id="screen-title" tabindex="-1">谢谢你完成这次体验。</h1>
      <p class="lead compact">
        你的任务不是答对问题，而是帮助我们发现哪些页面看不懂、不舒服，或者让人不想继续。
      </p>
      <div class="feedback-grid">
        ${feedbackTextarea("unclearPage", "哪一页让你觉得最不清楚？", feedback.unclearPage)}
        ${feedbackTextarea("uncomfortableMoment", "有没有哪个地方让你不舒服？", feedback.uncomfortableMoment)}
        ${feedbackTextarea("readableControls", "你觉得按钮和文字容易看懂吗？", feedback.readableControls)}
      </div>
      <button class="primary-button" type="button" data-action="end">结束体验</button>
    </section>
  `);
}

function feedbackTextarea(id, label, value) {
  return `
    <label class="feedback-item">
      <span>${escapeHtml(label)}</span>
      <textarea rows="3" data-feedback-id="${escapeHtml(id)}">${escapeHtml(value || "")}</textarea>
    </label>
  `;
}

function endedScreen() {
  return shellMarkup(
    `
      <section class="message-screen">
        <p class="section-kicker">本次体验已结束</p>
        <h1 id="screen-title" tabindex="-1">本页中的临时填写内容已经清除。</h1>
        <button class="primary-button" type="button" data-action="restart">回到开始页</button>
      </section>
    `,
    { hideExit: true },
  );
}

function currentAnswerIsValid(item) {
  if (item.type === "sdq") {
    return Boolean(state.session.sdqAnswers[item.id]);
  }
  if (item.type === "safety") {
    return Boolean(state.session.safetyAnswer);
  }
  if (item.type === "sentence") {
    return Boolean((state.session.sentenceCompletionAnswers[item.id] || "").trim());
  }
  return false;
}

function routeSafetyAnswer(answer) {
  if (answer === "none") {
    setState({ screen: "safety-none", validationMessage: "" });
    return;
  }
  if (answer === "unsure" || answer === "prefer_not") {
    setState({ screen: "safety-unsure", helpMode: "regular", validationMessage: "" });
    return;
  }
  setState({ screen: "safety-support", helpMode: "high", validationMessage: "" });
}

function handleNext() {
  const item = flow[state.currentIndex];
  if (!currentAnswerIsValid(item)) {
    setState({
      validationMessage:
        item.type === "sentence" ? "请先写一点内容后再继续。" : "请选择一个答案后再继续。",
    });
    return;
  }

  if (item.type === "safety") {
    routeSafetyAnswer(state.session.safetyAnswer);
    return;
  }

  setState({
    currentIndex: Math.min(state.currentIndex + 1, flow.length - 1),
    validationMessage: "",
  });
}

function handlePrev() {
  setState({
    currentIndex: Math.max(state.currentIndex - 1, 0),
    validationMessage: "",
  });
}

function updateAnswer(target) {
  const type = target.dataset.answerType;
  if (type === "sdq") {
    const id = target.dataset.questionId;
    state.session.sdqAnswers[id] = target.value;
    setState({
      currentIndex: Math.min(state.currentIndex + 1, flow.length - 1),
      validationMessage: "",
    });
    return;
  }
  if (type === "sentence") {
    const id = target.dataset.questionId;
    state.session.sentenceCompletionAnswers[id] = target.value.slice(0, 200);
    const counter = app.querySelector(`[data-counter-for="${CSS.escape(id)}"]`);
    if (counter) {
      counter.textContent = `已输入 ${state.session.sentenceCompletionAnswers[id].length}/200 字`;
    }
    return;
  }
  if (type === "safety") {
    state.session.safetyAnswer = target.value;
    routeSafetyAnswer(target.value);
    return;
  }
  state.validationMessage = "";
  render();
}

function updateFeedback(target) {
  const id = target.dataset.feedbackId;
  state.session.usabilityFeedback[id] = target.value;
}

function handleAction(action, actionTarget) {
  if (action === "toggle-accepted") {
    setState({ accepted: !state.accepted });
  }
  if (action === "start" && state.accepted) {
    setState({ screen: "questions", currentIndex: 0, validationMessage: "" });
  }
  if (action === "next") {
    handleNext();
  }
  if (action === "prev") {
    handlePrev();
  }
  if (action === "finish") {
    setState({ screen: "finish", validationMessage: "" });
  }
  if (action === "help") {
    setState({ screen: "help", helpMode: actionTarget.dataset.helpMode || "regular", validationMessage: "" });
  }
  if (action === "safety-support") {
    setState({ screen: "safety-support", helpMode: "high", validationMessage: "" });
  }
  if (action === "trusted-adult") {
    setState({ screen: "trusted-adult", validationMessage: "" });
  }
  if (action === "end") {
    resetExperience("ended");
  }
  if (action === "restart") {
    resetExperience("start");
  }
  if (action === "exit") {
    const confirmed = window.confirm("确定要退出吗？退出后，本次填写内容会被清除。");
    if (confirmed) {
      resetExperience("start");
    }
  }
}

function render() {
  const screens = {
    start: startScreen,
    questions: questionScreen,
    "safety-none": safetyNoneScreen,
    "safety-unsure": safetyUnsureScreen,
    "safety-support": safetySupportScreen,
    "trusted-adult": trustedAdultScreen,
    help: helpScreen,
    finish: finishScreen,
    ended: endedScreen,
  };

  app.innerHTML = screens[state.screen]();

  const title = document.getElementById("screen-title");
  if (title) {
    requestAnimationFrame(() => title.focus({ preventScroll: true }));
  }
}

app.addEventListener("click", (event) => {
  const actionTarget = event.target.closest("[data-action]");
  if (!actionTarget) return;
  handleAction(actionTarget.dataset.action, actionTarget);
});

app.addEventListener("change", (event) => {
  const target = event.target;
  if (target.matches("[data-answer-type]")) {
    updateAnswer(target);
  }
});

app.addEventListener("input", (event) => {
  const target = event.target;
  if (target.matches("[data-answer-type='sentence']")) {
    updateAnswer(target);
  }
  if (target.matches("[data-feedback-id]")) {
    updateFeedback(target);
  }
});

render();
