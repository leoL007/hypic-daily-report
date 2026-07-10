(function () {
  if (window.parent === window) return;

  function detectTool() {
    var path = window.location.pathname || "";

    if (path.indexOf("copy-generator") !== -1) return "copy";
    if (path.indexOf("daily-report") !== -1) return "daily";
    return "unknown";
  }

  var tool = detectTool();

  if (document.documentElement) {
    document.documentElement.setAttribute("data-hypic-tool", tool);
  }

  if (document.body) {
    document.body.setAttribute("data-hypic-tool", tool);
  }

  function pageHeight() {
    var body = document.body;
    var html = document.documentElement;
    return Math.max(
      body ? body.scrollHeight : 0,
      body ? body.offsetHeight : 0,
      html ? html.clientHeight : 0,
      html ? html.scrollHeight : 0,
      html ? html.offsetHeight : 0
    );
  }

  function sendHeight() {
    window.parent.postMessage({
      type: "hypic-tool-height",
      tool: tool,
      path: window.location.pathname,
      height: pageHeight()
    }, "*");
  }

  window.addEventListener("load", sendHeight);
  window.addEventListener("resize", sendHeight);

  if ("ResizeObserver" in window) {
    new ResizeObserver(sendHeight).observe(document.documentElement);
  }

  if ("MutationObserver" in window) {
    new MutationObserver(sendHeight).observe(document.documentElement, {
      attributes: true,
      childList: true,
      subtree: true
    });
  }

  window.setTimeout(sendHeight, 100);
  window.setTimeout(sendHeight, 500);
  window.setTimeout(sendHeight, 1200);
})();
