(function () {
  "use strict";

  var header = document.querySelector(".site-header");
  var nav = document.getElementById("primary-nav");
  var toggle = document.querySelector(".nav-toggle");

  function closeNav() {
    if (!nav || !toggle) return;
    nav.classList.remove("is-open");
    toggle.setAttribute("aria-expanded", "false");
  }

  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      var open = nav.classList.toggle("is-open");
      toggle.setAttribute("aria-expanded", String(open));
    });

    nav.addEventListener("click", function (event) {
      if (event.target.closest("a")) closeNav();
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") closeNav();
    });

    window.addEventListener("resize", function () {
      if (window.innerWidth > 940) closeNav();
    });
  }

  var progressBar = document.querySelector(".scroll-progress");

  function paintProgress() {
    if (!progressBar) return;
    var max = document.documentElement.scrollHeight - window.innerHeight;
    var ratio = max > 0 ? Math.min(Math.max(window.scrollY / max, 0), 1) : 0;
    progressBar.style.transform = "scaleX(" + ratio + ")";
  }

  function onScroll() {
    if (header) header.classList.toggle("is-scrolled", window.scrollY > 8);
    paintProgress();
  }
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", paintProgress);

  var year = document.getElementById("year");
  if (year) year.textContent = String(new Date().getFullYear());

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var revealItems = Array.prototype.slice.call(document.querySelectorAll(".reveal"));

  if (reduceMotion || !("IntersectionObserver" in window)) {
    revealItems.forEach(function (item) { item.classList.add("is-visible"); });
  } else {
    var revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var siblings = Array.prototype.slice.call(entry.target.parentElement.children);
        var index = siblings.indexOf(entry.target);
        entry.target.style.transitionDelay = Math.min(index, 4) * 70 + "ms";
        entry.target.classList.add("is-visible");
        revealObserver.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });

    revealItems.forEach(function (item) { revealObserver.observe(item); });
  }

  var counters = Array.prototype.slice.call(document.querySelectorAll("[data-count-to]"));

  if (counters.length) {
    var paintCounter = function (el, value) {
      el.textContent = el.dataset.countTemplate.replace("{n}", String(value));
    };

    var runCounter = function (el) {
      var from = Number(el.dataset.countFrom || 0);
      var to = Number(el.dataset.countTo || 0);
      var startedAt = Date.now();

      var timer = window.setInterval(function () {
        var progress = Math.min((Date.now() - startedAt) / 1100, 1);
        var eased = 1 - Math.pow(1 - progress, 3);
        paintCounter(el, Math.round(from + (to - from) * eased));
        if (progress === 1) window.clearInterval(timer);
      }, 16);
    };

    if (!reduceMotion && "IntersectionObserver" in window) {
      var counterObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          counterObserver.unobserve(entry.target);
          runCounter(entry.target);
        });
      }, { threshold: 0.6 });

      counters.forEach(function (el) { counterObserver.observe(el); });
    }
  }

  var sectionLinks = Array.prototype.slice.call(
    document.querySelectorAll('.site-nav a[href^="#"]')
  );

  if (sectionLinks.length && "IntersectionObserver" in window) {
    var linkById = {};
    sectionLinks.forEach(function (link) {
      linkById[link.getAttribute("href").slice(1)] = link;
    });

    var sectionObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        sectionLinks.forEach(function (link) { link.classList.remove("is-active"); });
        var active = linkById[entry.target.id];
        if (active) active.classList.add("is-active");
      });
    }, { rootMargin: "-45% 0px -50% 0px", threshold: 0 });

    Object.keys(linkById).forEach(function (id) {
      var section = document.getElementById(id);
      if (section) sectionObserver.observe(section);
    });
  }

  /* ---------------------------------------------------------
     Hero topology canvas — a small, living cluster diagram
     --------------------------------------------------------- */
  (function initTopology() {
    var canvas = document.querySelector(".topology");
    if (!canvas) return;

    var hero = canvas.closest(".hero");
    var ctx = canvas.getContext("2d");
    if (!hero || !ctx) return;

    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var width = 0;
    var height = 0;
    var nodes = [];
    var pulses = [];
    var pointer = { x: -9999, y: -9999, active: false };
    var linkDist = 132;
    var lastTime = 0;
    var lastPulse = 0;
    var frame = null;
    var visible = true;
    var resizeTimer = null;

    function seed() {
      var count = Math.round(Math.min(58, Math.max(24, (width * height) / 24000)));
      nodes = [];
      for (var i = 0; i < count; i++) {
        nodes.push({
          x: Math.random() * width,
          y: Math.random() * height,
          vx: (Math.random() - 0.5) * 0.22,
          vy: (Math.random() - 0.5) * 0.22,
          r: Math.random() * 1.6 + 0.8
        });
      }
      pulses = [];
    }

    function resize() {
      var rect = hero.getBoundingClientRect();
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = width + "px";
      canvas.style.height = height + "px";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      seed();
      if (reduceMotion) draw();
    }

    function pickPulse() {
      if (nodes.length < 2) return;
      var a = Math.floor(Math.random() * nodes.length);
      var b = Math.floor(Math.random() * nodes.length);
      if (a === b) b = (b + 1) % nodes.length;
      var dx = nodes[a].x - nodes[b].x;
      var dy = nodes[a].y - nodes[b].y;
      if (Math.sqrt(dx * dx + dy * dy) > linkDist) return;
      pulses.push({ a: a, b: b, t: 0, speed: 0.007 + Math.random() * 0.006 });
    }

    function step(dt) {
      for (var i = 0; i < nodes.length; i++) {
        var n = nodes[i];
        n.x += n.vx * dt;
        n.y += n.vy * dt;

        if (n.x < 0 || n.x > width) n.vx *= -1;
        if (n.y < 0 || n.y > height) n.vy *= -1;
        n.x = Math.max(0, Math.min(width, n.x));
        n.y = Math.max(0, Math.min(height, n.y));

        if (pointer.active) {
          var dx = n.x - pointer.x;
          var dy = n.y - pointer.y;
          var d2 = dx * dx + dy * dy;
          if (d2 < 16000 && d2 > 0.01) {
            var d = Math.sqrt(d2);
            var push = (1 - d / 126) * 0.55;
            n.x += (dx / d) * push;
            n.y += (dy / d) * push;
          }
        }
      }

      for (var j = pulses.length - 1; j >= 0; j--) {
        pulses[j].t += pulses[j].speed * dt;
        if (pulses[j].t >= 1) pulses.splice(j, 1);
      }
    }

    function draw() {
      ctx.clearRect(0, 0, width, height);

      for (var i = 0; i < nodes.length; i++) {
        var a = nodes[i];
        for (var j = i + 1; j < nodes.length; j++) {
          var b = nodes[j];
          var dx = a.x - b.x;
          var dy = a.y - b.y;
          var dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < linkDist) {
            var alpha = 0.12 * (1 - dist / linkDist);
            ctx.strokeStyle = "rgba(125, 211, 252, " + alpha.toFixed(3) + ")";
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
      }

      for (var k = 0; k < pulses.length; k++) {
        var p = pulses[k];
        var from = nodes[p.a];
        var to = nodes[p.b];
        if (!from || !to) continue;
        var x = from.x + (to.x - from.x) * p.t;
        var y = from.y + (to.y - from.y) * p.t;
        var glow = ctx.createRadialGradient(x, y, 0, x, y, 9);
        glow.addColorStop(0, "rgba(255, 167, 120, 0.9)");
        glow.addColorStop(1, "rgba(255, 167, 120, 0)");
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(x, y, 9, 0, Math.PI * 2);
        ctx.fill();
      }

      for (var m = 0; m < nodes.length; m++) {
        var node = nodes[m];
        ctx.fillStyle = "rgba(186, 230, 253, 0.52)";
        ctx.beginPath();
        ctx.arc(node.x, node.y, node.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    function loop(now) {
      if (!visible || document.hidden) {
        frame = null;
        lastTime = 0;
        return;
      }
      if (!lastTime) lastTime = now;
      var dt = Math.min((now - lastTime) / 16.67, 2.4);
      lastTime = now;
      step(dt);
      if (now - lastPulse > 1100) {
        pickPulse();
        lastPulse = now;
      }
      draw();
      frame = window.requestAnimationFrame(loop);
    }

    function start() {
      if (reduceMotion) return;
      if (frame) return;
      lastTime = 0;
      frame = window.requestAnimationFrame(loop);
    }

    function stop() {
      if (frame) {
        window.cancelAnimationFrame(frame);
        frame = null;
      }
    }

    resize();

    if (window.ResizeObserver) {
      new ResizeObserver(function () {
        window.clearTimeout(resizeTimer);
        resizeTimer = window.setTimeout(resize, 150);
      }).observe(hero);
    } else {
      window.addEventListener("resize", resize);
    }

    if (reduceMotion) {
      draw();
      return;
    }

    hero.addEventListener("pointermove", function (event) {
      var rect = hero.getBoundingClientRect();
      pointer.x = event.clientX - rect.left;
      pointer.y = event.clientY - rect.top;
      pointer.active = true;
    });

    hero.addEventListener("pointerleave", function () {
      pointer.active = false;
      pointer.x = -9999;
      pointer.y = -9999;
    });

    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) {
        visible = entries[0].isIntersecting;
        if (visible) start();
        else stop();
      }, { threshold: 0 }).observe(hero);
    }

    document.addEventListener("visibilitychange", function () {
      if (!document.hidden) start();
    });

    start();
  })();

  /* ---------------------------------------------------------
     Interactive shell
     --------------------------------------------------------- */
  (function initShell() {
    var output = document.getElementById("shell-output");
    var form = document.getElementById("shell-form");
    var input = document.getElementById("shell-command");
    if (!output || !form || !input) return;

    var history = [];
    var historyIndex = -1;
    var suggestionIndex = -1;
    var printToken = 0;
    var welcome = "Read-only shell. Type help, or press Tab to complete.";

    var commandNames = [
      "help", "about", "whoami", "stack", "skills", "impact", "automation",
      "experience", "projects", "contact", "ls", "pwd", "uptime",
      "kubectl get pods", "terraform plan", "clear"
    ];

    var responses = {
      help: [
        "available commands:",
        "  help          this list",
        "  about         who I am and how I work",
        "  stack         tools I use, grouped by job",
        "  experience    where I have worked",
        "  projects      what I have built",
        "  impact        a few things I have improved",
        "  automation    work I have automated",
        "  contact       how to reach me",
        "  clear         clear the screen",
        "also try: kubectl get pods · terraform plan · uptime"
      ],
      about: [
        "Anupam Uppuluri — SRE / DevOps engineer in Bangalore.",
        "I work with Azure, AKS, Terraform and Datadog, and write Python",
        "tools for infrastructure tasks.",
        "Type stack, experience or projects to go further."
      ],
      whoami: [
        "Anupam Uppuluri — Site Reliability Engineer / DevOps Engineer",
        "Bangalore, India · 3 years on Azure · B.Tech ECE, IIIT Naya Raipur"
      ],
      stack: [
        "cloud      Azure, Kubernetes (AKS), Docker",
        "iac        Terraform, Azure Data Landing Zones",
        "observe    Datadog, Prometheus, alerting, dashboards",
        "code       Python, Bash, FastAPI, REST APIs",
        "delivery   Git, Azure DevOps, CI/CD pipelines",
        "systems    Linux, RBAC automation, incident response"
      ],
      impact: [
        "Azure Data Landing Zone: provisioning reduced from 2 hours to 40 minutes with Terraform",
        "Datadog monitoring and alerting: approximately 30% improvement in troubleshooting time",
        "Cortex XDR deployed on AKS"
      ],
      automation: [
        "Python infrastructure automation",
        "RBAC migration automation",
        "BlackDuck reporting automation"
      ],
      experience: [
        "DevOps Engineer (SRE) · Carl Zeiss India · Jul 2023 – Present",
        "  Cortex XDR on AKS, Terraform landing zones, Datadog, RBAC automation",
        "Software Engineering Intern · Carl Zeiss India · Jan 2023 – Jun 2023",
        "  Python data pipelines, PostgreSQL, analytics workflows"
      ],
      projects: [
        "Cloud Native Monitoring Application",
        "  Python app · Docker · AWS EC2 · Terraform · Jenkins · Boto3 · Minikube",
        "Expand the project in the Projects section for the build notes."
      ],
      contact: [
        "email     ianupam1509@gmail.com",
        "linkedin  linkedin.com/in/anupam-usp",
        "github    github.com/Anupam-USP",
        "resume    assets/Anupam_Uppuluri_Resume.pdf"
      ],
      ls: ["about.md   experience/   skills.txt   projects/   resume.pdf"],
      pwd: ["/home/anupam/portfolio"],
      uptime: ["up 3 years · load average: terraform, datadog, python"],
      hire: ["Sure, let's talk: ianupam1509@gmail.com · linkedin.com/in/anupam-usp"]
    };
    responses.skills = responses.stack;

    var podLines = [
      "NAME                       READY   STATUS    AGE",
      "cortex-xdr-agent-6f8c4     1/1     Running   12d",
      "cortex-xdr-collector-7b9d  1/1     Running   12d",
      "cortex-xdr-proxy-5d7f2     1/1     Running   12d"
    ];

    function trimOutput() {
      while (output.children.length > 160) {
        output.removeChild(output.firstChild);
      }
    }

    function printLine(text, className) {
      var line = document.createElement("div");
      line.className = "shell-line" + (className ? " " + className : "");
      line.textContent = text || "\u00a0";
      output.appendChild(line);
      trimOutput();
      output.scrollTop = output.scrollHeight;
      return line;
    }

    function printLines(lines, className) {
      if (reduceMotion) {
        lines.forEach(function (text) { printLine(text, className); });
        return;
      }

      output.setAttribute("aria-live", "off");
      var token = printToken;
      var index = 0;

      function nextLine() {
        if (token !== printToken) return;
        if (index >= lines.length) {
          output.setAttribute("aria-live", "polite");
          var live = document.getElementById("shell-live");
          if (live) live.textContent = lines.join(". ");
          return;
        }
        var text = lines[index++];
        var line = printLine("", className);
        var position = 0;
        var timer = window.setInterval(function () {
          if (token !== printToken) {
            window.clearInterval(timer);
            return;
          }
          position = Math.min(text.length, position + 4);
          line.textContent = text.slice(0, position) || "\u00a0";
          output.scrollTop = output.scrollHeight;
          if (position >= text.length) {
            window.clearInterval(timer);
            window.setTimeout(nextLine, 24);
          }
        }, 12);
      }

      nextLine();
    }

    function echo(command) {
      var line = document.createElement("div");
      line.className = "shell-line shell-cmd";
      var prompt = document.createElement("span");
      prompt.className = "shell-prompt";
      prompt.textContent = "$";
      line.appendChild(prompt);
      line.appendChild(document.createTextNode(" " + command));
      output.appendChild(line);
      output.scrollTop = output.scrollHeight;
    }

    function run(raw) {
      var command = raw.trim().replace(/\s+/g, " ");
      if (!command) return;

      history.push(command);
      historyIndex = history.length;
      suggestionIndex = -1;
      echo(command);

      var key = command.toLowerCase();

      if (key === "clear") {
        printToken += 1;
        output.innerHTML = "";
        output.setAttribute("aria-live", "polite");
        var live = document.getElementById("shell-live");
        if (live) live.textContent = "Console cleared. " + welcome;
        printLine(welcome, "shell-muted");
        return;
      }

      if (/^sudo\s+(hire-?me|hire)$/.test(key)) {
        printLines(responses.hire, "shell-ok");
        return;
      }

      if (key === "rm -rf /" || key === "rm -rf /*") {
        printLines(["nice try. This shell is read-only, and the site still needs its files."], "shell-err");
        return;
      }

      if (key.indexOf("sudo ") === 0) {
        printLines(["sudo: this shell is read-only.", "Production access stays tightly controlled."], "shell-err");
        return;
      }

      if (key === "cat resume.pdf") {
        printLines(["nice try. Use the download button — it is a real PDF."], "shell-out");
        return;
      }

      if (key === "vim" || key === "vi") {
        printLines(["vim: to leave, type :q — then remember this shell is read-only."], "shell-out");
        return;
      }

      if (key === "coffee" || key === "make coffee") {
        printLines(["coffee: starting... done. No dependency required."], "shell-ok");
        return;
      }

      if (key === "42") {
        printLines(["The answer. Now back to the infrastructure."], "shell-ok");
        return;
      }

      if (key === "exit" || key === "logout") {
        printLines(["You can scroll up instead — the console will be here."], "shell-out");
        return;
      }

      if (key === "kubectl get pods" || key === "kubectl get pods -n cortex-xdr") {
        printLines(podLines, "shell-out");
        return;
      }

      if (key.indexOf("kubectl") === 0) {
        printLines(["kubectl: try \"kubectl get pods\"."], "shell-out");
        return;
      }

      if (key === "terraform plan") {
        printLines([
          "Refreshing Terraform state in-memory prior to plan...",
          "No changes. Your infrastructure matches the configuration."
        ], "shell-out");
        return;
      }

      if (key.indexOf("terraform") === 0) {
        printLines(["terraform: try \"terraform plan\"."], "shell-out");
        return;
      }

      if (responses[key]) {
        printLines(responses[key], "shell-out");
        return;
      }

      var first = key.split(" ")[0];
      var suggestion = commandNames.filter(function (name) {
        return name.indexOf(first) === 0 && name !== key;
      })[0];

      printLines([
        "command not found: " + command,
        suggestion
          ? "did you mean \"" + suggestion + "\"? Type help for the full list."
          : "Type help for the list of commands."
      ], "shell-err");
    }

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      run(input.value);
      input.value = "";
    });

    input.addEventListener("keydown", function (event) {
      if (event.key === "ArrowUp") {
        if (!history.length) return;
        event.preventDefault();
        historyIndex = Math.max(0, historyIndex - 1);
        input.value = history[historyIndex] || "";
      } else if (event.key === "ArrowDown") {
        if (!history.length) return;
        event.preventDefault();
        historyIndex = Math.min(history.length, historyIndex + 1);
        input.value = history[historyIndex] || "";
      } else if (event.key === "Tab") {
        var value = input.value.trim().toLowerCase();
        var options = value
          ? commandNames.filter(function (name) { return name.indexOf(value) === 0; })
          : commandNames;
        if (!options.length) return;
        event.preventDefault();
        suggestionIndex = (suggestionIndex + 1) % options.length;
        input.value = options[suggestionIndex];
      } else {
        suggestionIndex = -1;
      }
    });

    Array.prototype.forEach.call(document.querySelectorAll(".shell-chips button"), function (button) {
      button.addEventListener("click", function () {
        input.value = button.getAttribute("data-cmd") || "";
        run(input.value);
        input.value = "";
        input.focus();
      });
    });

    output.addEventListener("click", function () {
      if (!window.getSelection().toString()) input.focus();
    });

    document.addEventListener("keydown", function (event) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        var shell = input.closest(".shell");
        if (shell) shell.scrollIntoView({ block: "center", behavior: reduceMotion ? "auto" : "smooth" });
        input.focus();
      }
    });
  })();

  /* ---------------------------------------------------------
     Skills explorer — trace a tool through the work
     --------------------------------------------------------- */
  (function initTechExplorer() {
    var result = document.getElementById("tech-result");
    var title = document.getElementById("tech-result-title");
    var body = document.getElementById("tech-result-body");
    var buttons = Array.prototype.slice.call(document.querySelectorAll(".tech[data-tech]"));
    if (!result || !title || !body || !buttons.length) return;

    var workList = document.getElementById("work-list");
    var project = document.getElementById("project-monitoring");
    var prompt = "Select a technology above to trace it through the experience and project sections.";

    var index = {
      azure: { label: "Azure", matches: [
        { id: "work-landing-zones", label: "Azure Data Landing Zones" },
        { id: "work-cortex-xdr", label: "Cortex XDR on AKS" }
      ] },
      kubernetes: { label: "Kubernetes (AKS)", matches: [
        { id: "work-cortex-xdr", label: "Cortex XDR on AKS" },
        { id: "project-monitoring", label: "Cloud Native Monitoring Application (Minikube)" }
      ] },
      docker: { label: "Docker", matches: [
        { id: "project-monitoring", label: "Cloud Native Monitoring Application" }
      ] },
      terraform: { label: "Terraform", matches: [
        { id: "work-landing-zones", label: "Azure Data Landing Zones" },
        { id: "project-monitoring", label: "Cloud Native Monitoring Application" }
      ] },
      "landing-zone": { label: "Azure Data Landing Zones", matches: [
        { id: "work-landing-zones", label: "Landing zone provisioning in 40 minutes" }
      ] },
      networking: { label: "Networking & VNet peering", matches: [
        { href: "Anupam-about.html#experience", label: "VNet peering across environments (full role)" }
      ] },
      datadog: { label: "Datadog", matches: [
        { id: "work-datadog", label: "Datadog dashboards and alerts" }
      ] },
      alerting: { label: "Alerting & dashboards", matches: [
        { id: "work-datadog", label: "Datadog dashboards and alerts" }
      ] },
      prometheus: { label: "Prometheus", matches: [] },
      python: { label: "Python", matches: [
        { id: "work-automation", label: "RBAC migration and BlackDuck reports" },
        { id: "project-monitoring", label: "Cloud Native Monitoring Application" }
      ] },
      bash: { label: "Bash", matches: [] },
      fastapi: { label: "FastAPI", matches: [] },
      rest: { label: "REST APIs", matches: [] },
      git: { label: "Git", matches: [] },
      "azure-devops": { label: "Azure DevOps", matches: [] },
      cicd: { label: "CI/CD pipelines", matches: [
        { id: "project-monitoring", label: "Jenkins deployment pipeline" }
      ] },
      linux: { label: "Linux", matches: [] },
      rbac: { label: "RBAC", matches: [
        { id: "work-automation", label: "RBAC migration automation" }
      ] },
      incident: { label: "Incident response", matches: [] }
    };

    function reset() {
      buttons.forEach(function (button) {
        button.classList.remove("is-active");
        button.setAttribute("aria-pressed", "false");
      });
      Array.prototype.forEach.call(document.querySelectorAll(".is-match"), function (el) {
        el.classList.remove("is-match");
      });
      if (workList) workList.classList.remove("is-exploring");
    }

    function render(entry) {
      body.innerHTML = "";
      title.textContent = entry.label;

      if (!entry.matches.length) {
        var empty = document.createElement("p");
        empty.className = "tech-result-empty";
        empty.textContent = "Part of my toolkit. There isn't a dedicated note about it on this page yet.";
        body.appendChild(empty);
        return;
      }

      var list = document.createElement("ul");
      list.className = "tech-result-list";

      entry.matches.forEach(function (match) {
        var item = document.createElement("li");
        if (match.id) {
          var el = document.getElementById(match.id);
          if (el) {
            el.classList.add("is-match");
            var details = el.querySelector("details");
            if (details) details.open = true;
          }
        }
        var link = document.createElement("a");
        link.href = match.href || "#" + match.id;
        link.textContent = match.label;
        link.addEventListener("click", function () {
          if (match.id !== "project-monitoring") return;
          var panel = document.getElementById("project-details-monitoring");
          var toggle = document.querySelector(".project-toggle");
          if (panel) panel.hidden = false;
          if (toggle) toggle.setAttribute("aria-expanded", "true");
        });
        item.appendChild(link);
        list.appendChild(item);
      });

      body.appendChild(list);
      if (workList) workList.classList.add("is-exploring");
    }

    buttons.forEach(function (button) {
      button.addEventListener("click", function () {
        var entry = index[button.getAttribute("data-tech")];
        if (!entry) return;

        var wasActive = button.classList.contains("is-active");
        reset();

        if (wasActive) {
          title.textContent = "Where this shows up";
          body.innerHTML = '<p class="tech-result-empty">' + prompt + "</p>";
          return;
        }

        button.classList.add("is-active");
        button.setAttribute("aria-pressed", "true");
        render(entry);
      });
    });
  })();

  /* ---------------------------------------------------------
     Project build notes
     --------------------------------------------------------- */
  (function initProjectCards() {
    Array.prototype.forEach.call(document.querySelectorAll(".project-card"), function (card) {
      var toggle = card.querySelector(".project-toggle");
      var details = card.querySelector(".project-details");
      if (!toggle || !details) return;

      function setOpen(open) {
        details.hidden = !open;
        toggle.setAttribute("aria-expanded", String(open));
        card.classList.toggle("is-open", open);
      }

      toggle.addEventListener("click", function (event) {
        event.stopPropagation();
        setOpen(details.hidden);
      });

      card.addEventListener("click", function (event) {
        if (event.target.closest("a, button, .project-details")) return;
        if (window.getSelection().toString()) return;
        setOpen(details.hidden);
      });
    });
  })();

  /* ---------------------------------------------------------
     Clickable architecture diagrams
     --------------------------------------------------------- */
  (function initDiagrams() {
    Array.prototype.forEach.call(document.querySelectorAll("[data-diagram]"), function (diagram) {
      var note = diagram.querySelector("[data-node-info]") ||
        (diagram.parentElement && diagram.parentElement.querySelector("[data-node-info]"));
      var nodes = Array.prototype.slice.call(diagram.querySelectorAll("[data-node]"));
      if (!note || !nodes.length) return;

      var defaultText = note.textContent;

      nodes.forEach(function (node) {
        node.addEventListener("click", function () {
          var wasActive = node.getAttribute("aria-pressed") === "true";
          nodes.forEach(function (other) {
            other.setAttribute("aria-pressed", "false");
            other.classList.remove("is-active");
          });
          if (wasActive) {
            note.textContent = defaultText;
            return;
          }
          node.setAttribute("aria-pressed", "true");
          node.classList.add("is-active");
          note.textContent = node.getAttribute("data-info") || defaultText;
        });
      });
    });
  })();

  /* ---------------------------------------------------------
     Contact — copy email + console shortcut
     --------------------------------------------------------- */
  (function initContact() {
    var buttons = Array.prototype.slice.call(document.querySelectorAll(".copy-button[data-copy]"));
    var status = document.getElementById("copy-status");

    function legacyCopy(text) {
      var field = document.createElement("textarea");
      field.value = text;
      field.setAttribute("readonly", "");
      field.style.position = "fixed";
      field.style.top = "-1000px";
      field.style.opacity = "0";
      document.body.appendChild(field);
      field.select();
      var copied = false;
      try {
        copied = document.execCommand("copy");
      } catch (error) {
        copied = false;
      }
      document.body.removeChild(field);
      return copied;
    }

    function copy(text) {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        return navigator.clipboard.writeText(text).then(function () {
          return true;
        }).catch(function () {
          return legacyCopy(text);
        });
      }
      return Promise.resolve(legacyCopy(text));
    }

    buttons.forEach(function (button) {
      var timer = null;

      button.addEventListener("click", function () {
        copy(button.getAttribute("data-copy") || "").then(function (copied) {
          if (!copied) {
            if (status) {
              status.textContent = "Copy failed — the email link still works.";
              status.classList.add("is-error");
            }
            return;
          }

          var label = button.querySelector("[data-copy-label]");
          button.classList.add("is-copied");
          if (label) label.textContent = "Copied";
          button.setAttribute("aria-label", "Email address copied to clipboard");

          if (status) {
            status.classList.remove("is-error");
            status.textContent = "Email address copied to clipboard.";
          }

          window.clearTimeout(timer);
          timer = window.setTimeout(function () {
            var resetLabel = button.querySelector("[data-copy-label]");
            button.classList.remove("is-copied");
            if (resetLabel) resetLabel.textContent = "Copy";
            button.setAttribute("aria-label", "Copy email address to clipboard");
            if (status) status.textContent = "";
          }, 2400);
        });
      });
    });

    Array.prototype.forEach.call(document.querySelectorAll(".contact-console-link"), function (link) {
      link.addEventListener("click", function () {
        var field = document.getElementById("shell-command");
        if (!field) return;
        window.setTimeout(function () {
          field.focus({ preventScroll: true });
        }, 520);
      });
    });
  })();

})();
