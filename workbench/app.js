const tools = {
  daily: {
    hash: "#daily",
    tabId: "tab-daily",
    src: "tools/daily-report.html",
    title: "日报处理",
    frameTitle: "日报处理",
    heightMode: "auto",
    minHeight: 780,
    fallbackHeight: 980
  },
  copy: {
    hash: "#copy",
    tabId: "tab-copy",
    src: "tools/copy-generator.html",
    title: "文案生成",
    frameTitle: "文案生成",
    heightMode: "fixed",
    minHeight: 650,
    maxHeight: 860,
    viewportOffset: 210,
    fallbackHeight: 720
  }
};

const frame = document.getElementById("toolFrame");
const frameShell = document.getElementById("frameShell");
const toolPanel = document.getElementById("toolPanel");
const loader = document.getElementById("frameLoading");
const title = document.getElementById("toolTitle");
const openToolLink = document.getElementById("openToolLink");

let activeTool = "daily";
let resizeTimer = null;
let frameObserver = null;
let frameLoadId = 0;

function toolFromHash() {
  const hash = window.location.hash.toLowerCase();
  return Object.keys(tools).find((key) => tools[key].hash === hash) || "daily";
}

function hasKnownHash() {
  const hash = window.location.hash.toLowerCase();
  return Object.values(tools).some((tool) => tool.hash === hash);
}

function setActiveTab(key) {
  Object.entries(tools).forEach(([toolKey, tool]) => {
    const tab = document.getElementById(tool.tabId);
    const active = toolKey === key;
    tab.classList.toggle("is-active", active);
    tab.setAttribute("aria-selected", String(active));
  });
}

function compactHeight(tool) {
  const min = tool.minHeight || 760;
  const max = tool.maxHeight || min;
  const viewportHeight = window.innerHeight || min + (tool.viewportOffset || 0);
  const target = viewportHeight - (tool.viewportOffset || 0);

  return Math.round(Math.min(Math.max(target, min), max));
}

function setFrameHeight(height) {
  const px = `${Math.round(height)}px`;
  frame.style.height = px;
  frameShell.style.minHeight = px;
}

function resetFrameHeight() {
  const tool = tools[activeTool];

  if (tool.heightMode === "fixed") {
    setFrameHeight(compactHeight(tool));
    return;
  }

  setFrameHeight(tool.fallbackHeight || tool.minHeight || 780);
}

function resizeFrame() {
  const tool = tools[activeTool];

  if (tool.heightMode === "fixed") {
    setFrameHeight(compactHeight(tool));
    return;
  }

  try {
    const doc = frame.contentDocument || frame.contentWindow.document;
    const body = doc.body;
    const html = doc.documentElement;
    const height = Math.max(
      body.scrollHeight,
      body.offsetHeight,
      html.clientHeight,
      html.scrollHeight,
      html.offsetHeight
    );

    setFrameHeight(Math.max(height + 4, tool.minHeight || 760));
    return;
  } catch (error) {
    resetFrameHeight();
  }
}

function scheduleResize() {
  window.clearTimeout(resizeTimer);
  resizeTimer = window.setTimeout(resizeFrame, 120);
}

function watchFrameSize() {
  if (frameObserver) {
    frameObserver.disconnect();
    frameObserver = null;
  }

  if (tools[activeTool].heightMode !== "auto") return;

  try {
    const doc = frame.contentDocument || frame.contentWindow.document;
    frameObserver = new MutationObserver(scheduleResize);
    frameObserver.observe(doc.documentElement, {
      childList: true,
      subtree: true,
      attributes: true
    });
  } catch (error) {
    // Fallback height is already set in resizeFrame.
  }
}

function activateTool(key, options = {}) {
  const tool = tools[key] || tools.daily;
  activeTool = key in tools ? key : "daily";
  frameLoadId += 1;

  setActiveTab(activeTool);
  toolPanel.dataset.tool = activeTool;
  frameShell.dataset.tool = activeTool;
  frame.dataset.tool = activeTool;
  title.textContent = tool.title;
  openToolLink.href = tool.src;
  frame.title = tool.frameTitle;

  if ((!options.fromHash || !hasKnownHash()) && window.location.hash !== tool.hash) {
    history.replaceState(null, "", tool.hash);
  }

  if (frame.getAttribute("src") !== tool.src) {
    if (frameObserver) {
      frameObserver.disconnect();
      frameObserver = null;
    }
    loader.classList.remove("is-hidden");
    resetFrameHeight();
    frame.src = tool.src;
  } else {
    resizeFrame();
  }
}

document.querySelectorAll("[data-tool]").forEach((tab) => {
  tab.addEventListener("click", () => activateTool(tab.dataset.tool));
});

frame.addEventListener("load", () => {
  const loadedId = frameLoadId;
  loader.classList.add("is-hidden");
  resizeFrame();
  watchFrameSize();
  window.setTimeout(() => {
    if (loadedId === frameLoadId) resizeFrame();
  }, 300);
  window.setTimeout(() => {
    if (loadedId === frameLoadId) resizeFrame();
  }, 900);
});

window.addEventListener("hashchange", () => {
  activateTool(toolFromHash(), { fromHash: true });
});

window.addEventListener("resize", scheduleResize);

window.addEventListener("message", (event) => {
  const data = event.data;

  if (!data || data.type !== "hypic-tool-height") return;
  if (event.source !== frame.contentWindow) return;
  if (data.tool && data.tool !== activeTool) return;
  if (tools[activeTool].heightMode !== "auto") return;

  const height = Number(data.height);
  if (!Number.isFinite(height) || height <= 0) return;

  setFrameHeight(Math.max(height + 4, tools[activeTool].minHeight || 760));
});

activateTool(toolFromHash(), { fromHash: true });
