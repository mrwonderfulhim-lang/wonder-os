/**
 * Wondrissa — embeddable companion widget (Dec 29, 2026).
 *
 * Puts a floating Wondrissa chat bubble on any website — the Square
 * store, a landing page, anywhere that allows a script tag.
 *
 * Usage:
 *   <script src="https://wonder-os.vercel.app/wondrissa-embed.js"></script>
 *   <script>
 *     Wondrissa.init({ position: 'bottom-right' }); // or 'bottom-left'
 *   </script>
 *
 * Or embed the chat directly:
 *   <iframe src="https://wonder-os.vercel.app/embed/wondrissa"
 *     width="400" height="600" style="border:none; border-radius:16px;"
 *     title="Talk to Wondrissa"></iframe>
 *
 * Visitors get the conversation plus the door into Wonder OS (the
 * free signup). No member data is exposed through the widget — the
 * embed talks only to the public guest endpoint.
 */
(function () {
  var Wondrissa = {
    init: function (options) {
      options = options || {};
      var position = options.position || "bottom-right";
      var appUrl =
        options.url || "https://wonder-os.vercel.app/embed/wondrissa";
      var side = position === "bottom-left" ? "left:24px;" : "right:24px;";

      // Floating button
      var btn = document.createElement("div");
      btn.id = "wondrissa-btn";
      btn.setAttribute("role", "button");
      btn.setAttribute("aria-label", "Talk to Wondrissa");
      btn.innerHTML = "✦";
      btn.style.cssText =
        "position:fixed;" +
        side +
        "bottom:24px;width:60px;height:60px;border-radius:50%;" +
        "background:#B08B5B;color:#FDFAF6;font-size:24px;" +
        "display:flex;align-items:center;justify-content:center;" +
        "cursor:pointer;box-shadow:0 4px 20px rgba(176,139,91,0.35);" +
        "z-index:99999;transition:transform 0.3s,box-shadow 0.3s;";
      btn.onmouseenter = function () {
        btn.style.transform = "scale(1.1)";
      };
      btn.onmouseleave = function () {
        btn.style.transform = "scale(1)";
      };

      // Chat container
      var container = document.createElement("div");
      container.id = "wondrissa-container";
      container.style.cssText =
        "position:fixed;" +
        side +
        "bottom:96px;width:400px;height:600px;max-height:80vh;max-width:calc(100vw - 48px);" +
        "border-radius:20px;overflow:hidden;display:none;" +
        "box-shadow:0 12px 48px rgba(0,0,0,0.15);z-index:99999;";

      var iframe = document.createElement("iframe");
      iframe.src = appUrl;
      iframe.title = "Talk to Wondrissa";
      iframe.style.cssText = "width:100%;height:100%;border:none;";
      container.appendChild(iframe);

      // Close button
      var closeBtn = document.createElement("div");
      closeBtn.innerHTML = "✕";
      closeBtn.setAttribute("role", "button");
      closeBtn.setAttribute("aria-label", "Close Wondrissa chat");
      closeBtn.style.cssText =
        "position:absolute;top:12px;right:12px;width:28px;height:28px;" +
        "border-radius:50%;background:rgba(0,0,0,0.1);color:#3D342A;" +
        "display:flex;align-items:center;justify-content:center;" +
        "cursor:pointer;font-size:14px;z-index:1;";
      container.appendChild(closeBtn);

      document.body.appendChild(btn);
      document.body.appendChild(container);

      var isOpen = false;
      function toggle() {
        isOpen = !isOpen;
        container.style.display = isOpen ? "block" : "none";
        btn.innerHTML = isOpen ? "✕" : "✦";
      }

      btn.addEventListener("click", toggle);
      closeBtn.addEventListener("click", toggle);
    },
  };

  window.Wondrissa = Wondrissa;
})();
