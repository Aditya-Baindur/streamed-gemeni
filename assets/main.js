const STORAGE_KEY = "chat_like_v1";

const messagesEl = document.getElementById("messages");
const chatScrollEl = document.getElementById("chatScroll");
const bottomEl = document.getElementById("bottom");

const form = document.getElementById("form");
const promptEl = document.getElementById("prompt"); // keep
const sendBtn = document.getElementById("send");
const stopBtn = document.getElementById("stopBtn");
const clearBtn = document.getElementById("clearBtn");

let isStreaming = false;
let currentEventSource = null;
let messages = [];

marked.setOptions({ breaks: true, gfm: true });

function uid() {
  return Math.random().toString(16).slice(2) + Date.now().toString(16);
}

function persist() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(messages)); } catch {}
}

function loadPersisted() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) messages = parsed;
  } catch {}
}

function mdSafe(md) {
  return DOMPurify.sanitize(marked.parse(md || ""));
}

// Always pinned
function scrollToBottom() {
  bottomEl?.scrollIntoView({ block: "end" });
}

function setLoading(loading) {
  isStreaming = loading;
  sendBtn.disabled = loading;
  // IMPORTANT: do NOT disable promptEl
  if (loading) {
    sendBtn.classList.add("opacity-70", "cursor-not-allowed");
    stopBtn.classList.remove("hidden");
  } else {
    sendBtn.classList.remove("opacity-70", "cursor-not-allowed");
    stopBtn.classList.add("hidden");
  }
}

function closeStream() {
  if (currentEventSource) {
    currentEventSource.close();
    currentEventSource = null;
  }
}

// Autosize textarea (ChatGPT-ish)
function autosize() {
  promptEl.style.height = "auto";
  promptEl.style.height = Math.min(promptEl.scrollHeight, 160) + "px";
}
promptEl.addEventListener("input", autosize);

// Render rows (no bubbles, full-width stripes)
function renderRow(m, index) {
  const row = document.createElement("div");
  row.dataset.id = m.id;

  // alternating stripe background like chat rows
  const stripe = index % 2 === 0 ? "bg-transparent" : "bg-white/[0.03]";
  row.className = `${stripe} border-b border-white/5`;

  const inner = document.createElement("div");
  inner.className = "mx-auto flex max-w-3xl gap-4 px-4 py-6";

  // avatar gutter
  const avatar = document.createElement("div");
  avatar.className =
    "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ring-1 ring-white/10";

  // simple “U” / “A” avatar, neutral like ChatGPT vibe
  if (m.role === "user") {
    avatar.classList.add("bg-white/[0.06]");
    avatar.textContent = "U";
  } else {
    avatar.classList.add("bg-white/[0.08]");
    avatar.textContent = "A";
  }

  // content
  const content = document.createElement("div");
  content.className = "min-w-0 flex-1";

  if (m.role === "user") {
    // user text is plain, not markdown (ChatGPT-like)
    const p = document.createElement("div");
    p.className = "whitespace-pre-wrap text-sm text-neutral-100";
    p.textContent = m.content;
    content.appendChild(p);
  } else {
    const div = document.createElement("div");
    div.className = "markdown text-sm text-neutral-100";
    div.innerHTML = mdSafe(m.content || "");
    content.appendChild(div);
  }

  inner.appendChild(avatar);
  inner.appendChild(content);
  row.appendChild(inner);
  messagesEl.appendChild(row);
}

function renderAll() {
  messagesEl.innerHTML = "";
  messages.forEach((m, i) => renderRow(m, i));
  scrollToBottom();
}

function getAssistantDiv(id) {
  const row = messagesEl.querySelector(`[data-id="${id}"]`);
  if (!row) return null;
  return row.querySelector(".markdown");
}

function updateAssistant(id, newMd) {
  const idx = messages.findIndex((m) => m.id === id);
  if (idx !== -1) {
    messages[idx].content = newMd;
    persist();
  }

  const div = getAssistantDiv(id);
  if (!div) return;
  div.innerHTML = mdSafe(newMd);
  scrollToBottom();
}

async function sendPrompt(prompt) {
  if (!prompt) return;
  if (isStreaming) return;

  const userMsg = { id: uid(), role: "user", content: prompt, createdAt: Date.now() };
  messages.push(userMsg);
  persist();
  renderRow(userMsg, messages.length - 1);

  const assistantMsg = { id: uid(), role: "assistant", content: "", createdAt: Date.now() };
  messages.push(assistantMsg);
  persist();
  renderRow(assistantMsg, messages.length - 1);

  promptEl.value = "";
  autosize();
  scrollToBottom();

  setLoading(true);
  closeStream();

  let assistantRaw = "";

  const url = `/sse?prompt=${encodeURIComponent(prompt)}`;
  const ev = new EventSource(url);
  currentEventSource = ev;

  // Throttle markdown rendering
  let rafPending = false;
  function scheduleRender() {
    if (rafPending) return;
    rafPending = true;
    requestAnimationFrame(() => {
      rafPending = false;
      updateAssistant(assistantMsg.id, assistantRaw);
    });
  }

  ev.onmessage = (event) => {
    try {
      const data = JSON.parse(event.data);
      assistantRaw += data.text || "";
    } catch {
      assistantRaw += event.data || "";
    }
    scheduleRender();
  };

  ev.addEventListener("done", () => {
    closeStream();
    setLoading(false);
    updateAssistant(assistantMsg.id, assistantRaw);
    scrollToBottom();
  });

  ev.onerror = () => {
    assistantRaw += "\n\n> --- Stream error. --- Check your API key";
    updateAssistant(assistantMsg.id, assistantRaw);
    closeStream();
    setLoading(false);
    scrollToBottom();
  };
}

form.addEventListener("submit", (e) => {
  e.preventDefault();
  sendPrompt(promptEl.value.trim());
});

promptEl.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !e.shiftKey) {
    e.preventDefault();
    sendPrompt(promptEl.value.trim());
  }
});

stopBtn.addEventListener("click", () => {
  if (!isStreaming) return;
  closeStream();
  setLoading(false);
  scrollToBottom();
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && isStreaming) {
    closeStream();
    setLoading(false);
    scrollToBottom();
  }
});

clearBtn.addEventListener("click", () => {
  closeStream();
  setLoading(false);
  messages = [];
  persist();
  renderAll();
});

// Boot
loadPersisted();
if (messages.length === 0) {
  messages = [
    { id: uid(), role: "assistant", content: "Hello there!!!\n\nAsk me anything.", createdAt: Date.now() },
  ];
  persist();
}

renderAll();
autosize();
setLoading(false);
scrollToBottom();
