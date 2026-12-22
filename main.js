    /* ========================================================================
       1. WEB AUDIO API SYNTHESIZER (MUTED BY DEFAULT)
       ======================================================================== */
    let audioEnabled = false;
    let audioCtx = null;

    function ensureAudioCtx() {
      if (!audioCtx) {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        if (Ctx) audioCtx = new Ctx();
      }
      if (audioCtx && audioCtx.state === 'suspended') {
        audioCtx.resume();
      }
    }

    function playClick() {
      if (!audioEnabled) return;
      try {
        ensureAudioCtx();
        if (!audioCtx) return;
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(920, audioCtx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(220, audioCtx.currentTime + 0.025);
        gain.gain.setValueAtTime(0.06, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.03);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.032);
      } catch (e) {}
    }

    function playBeep(freq = 640, dur = 0.06) {
      if (!audioEnabled) return;
      try {
        ensureAudioCtx();
        if (!audioCtx) return;
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
        gain.gain.setValueAtTime(0.045, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start();
        osc.stop(audioCtx.currentTime + dur + 0.01);
      } catch (e) {}
    }

    /* ========================================================================
       2. TOAST & CLIPBOARD HELPERS
       ======================================================================== */
    let toastTimer = null;
    function showToast(msg) {
      const el = document.getElementById('toast');
      el.textContent = msg;
      el.classList.add('show');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
    }

    function copyText(text, msg) {
      playClick();
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'absolute';
        ta.style.left = '-9999px';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        showToast(msg);
        serialLog(`[CLIPBOARD] Copied -> ${text}`, 'sys');
      } catch (e) {
        showToast('Copy unavailable in this browser.');
      }
    }

    /* ========================================================================
       3. SERIAL MONITOR (9600 BAUD) & PIN 13 BLINK
       ======================================================================== */
    const serialDrawer = document.getElementById('serialDrawer');
    const serialLogEl = document.getElementById('serialLog');
    const serialCaret = document.getElementById('serialCaret');
    const rxLed = document.getElementById('rxLed');
    const txLed = document.getElementById('txLed');
    const pin13Led = document.getElementById('pin13Led');

    function flashLed(el, cls) {
      el.classList.add(cls);
      setTimeout(() => el.classList.remove(cls), 140);
    }

    function serialLog(text, type = 'normal') {
      const now = new Date();
      const ts = now.toTimeString().slice(0, 8);
      const div = document.createElement('div');
      div.className = 'log-entry';
      const cls = type === 'sys' ? 'log-sys' : type === 'warn' ? 'log-warn' : '';
      div.innerHTML = `<span class="log-ts">[${ts}]</span> <span class="${cls}">${text}</span>`;
      serialLogEl.appendChild(div);
      if (serialLogEl.children.length > 80) {
        serialLogEl.removeChild(serialLogEl.firstChild);
      }
      serialLogEl.scrollTop = serialLogEl.scrollHeight;
      flashLed(rxLed, 'rx-on');
    }

    document.getElementById('serialToggleBtn').addEventListener('click', () => {
      playClick();
      const open = serialDrawer.classList.toggle('open');
      serialCaret.textContent = open ? '▼ CLOSE' : '▲ OPEN';
    });

    function runSerialCmd(raw) {
      const cmd = raw.trim().toLowerCase();
      if (!cmd) return;
      playClick();
      flashLed(txLed, 'tx-on');
      serialLog(`> ${cmd}`, 'warn');

      switch (cmd) {
        case 'help':
          serialLog('Commands: help, skills, robot, sih, edu, contact, blink, ping, clear', 'sys');
          break;
        case 'skills':
          serialLog('SKILLS: Arduino | C Programming | Basic Electrical Eng | Basic Electronics | Basic Circuit Building | Embedded Fundamentals', 'sys');
          break;
        case 'robot':
          serialLog('PROJECT: Obstacle Avoiding Robot (Arduino + Ultrasonic Sensor + Motor Driver). Navigating to #robot...', 'sys');
          document.getElementById('robot').scrollIntoView({ behavior: 'smooth' });
          break;
        case 'sih':
          serialLog('ACHIEVEMENT: Smart India Hackathon (SIH) — College-level selection; technical solution development.', 'sys');
          break;
        case 'edu':
          serialLog('EDU: B.E. EEE (KPRIET, Yr 1) | 12th: 85.83% (Holy Cross, Salem) | 10th: 83.4%', 'sys');
          break;
        case 'contact':
          serialLog('CONTACT: j.jayanth2008@gmail.com | +91 9363990200 | Salem, Tamil Nadu', 'sys');
          break;
        case 'ping':
          serialLog('[D9_PING] Ultrasonic echo received: PONG (12ms)', 'sys');
          playBeep(880, 0.05);
          break;
        case 'blink': {
          serialLog('[PIN_13] Flashing onboard LED [L] x6...', 'sys');
          let count = 0;
          const iv = setInterval(() => {
            const on = count % 2 === 0;
            pin13Led.classList.toggle('lit', on);
            serialLog(`[PIN_13] digitalWrite(13, ${on ? 'HIGH' : 'LOW'})`, on ? 'warn' : 'normal');
            if (on) playBeep(740, 0.04);
            count++;
            if (count >= 12) {
              clearInterval(iv);
              pin13Led.classList.remove('lit');
            }
          }, 220);
          break;
        }
        case 'clear':
          serialLogEl.innerHTML = '';
          serialLog('[SYS] Serial buffer cleared.', 'sys');
          break;
        default:
          serialLog(`Unknown command "${cmd}". Type "help" for available commands.`, 'warn');
      }
    }

    document.getElementById('serialForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const inp = document.getElementById('serialInput');
      runSerialCmd(inp.value);
      inp.value = '';
    });

    /* ========================================================================
       4. THEME SWITCH, AUDIO TOGGLE, MOBILE DRAWER & LIVE VOLTAGE JITTER
       ======================================================================== */
    const themeToggle = document.getElementById('themeToggle');
    const themeLabel = document.getElementById('themeLabel');
    themeToggle.addEventListener('click', () => {
      playClick();
      const root = document.documentElement;
      const isDark = root.getAttribute('data-theme') === 'dark';
      const next = isDark ? 'schematic' : 'dark';
      root.setAttribute('data-theme', next);
      themeLabel.textContent = next === 'dark' ? 'LAB DARK' : 'SCHEMATIC';
      themeToggle.classList.toggle('on', next === 'schematic');
      serialLog(`[SYS] Mode switched -> ${next.toUpperCase()}`, 'sys');
    });

    const audioToggle = document.getElementById('audioToggle');
    const audioLabel = document.getElementById('audioLabel');
    audioToggle.addEventListener('click', () => {
      audioEnabled = !audioEnabled;
      audioLabel.textContent = audioEnabled ? 'AUDIO: ON' : 'AUDIO: OFF';
      audioToggle.classList.toggle('on', audioEnabled);
      if (audioEnabled) {
        playBeep(660, 0.06);
        serialLog('[AUDIO] Web Audio synthesizer ENABLED', 'sys');
      } else {
        serialLog('[AUDIO] Web Audio synthesizer MUTED', 'sys');
      }
    });

    const mobileMenuBtn = document.getElementById('mobileMenuBtn');
    const mobileDrawer = document.getElementById('mobileDrawer');
    mobileMenuBtn.addEventListener('click', () => {
      playClick();
      mobileDrawer.classList.toggle('open');
    });
    document.querySelectorAll('.mobile-nav-link').forEach((a) => {
      a.addEventListener('click', () => mobileDrawer.classList.remove('open'));
    });

    // Subtle 5.00V live rail jitter
    setInterval(() => {
      const v = (4.98 + Math.random() * 0.04).toFixed(2);
      document.getElementById('voltageRail').textContent = `${v}V REGULATED`;
    }, 1400);

    /* ========================================================================
       5. MULTIMETER SKILL INSPECTOR
       ======================================================================== */
    const skillData = {
      arduino: {
        name: 'Arduino',
        rail: 'RAIL: 5.0V LOGIC · MICROCONTROLLER',
        note: 'Hands-on experience programming Arduino boards to read ultrasonic sensors, drive DC motors through motor-driver circuitry, and execute autonomous control loops.'
      },
      cprog: {
        name: 'C Programming',
        rail: 'RAIL: 3.3V / 5V · FIRMWARE LOGIC',
        note: 'Foundational C programming skills for structured control flow, sensor polling, conditional branching, and microcontroller firmware development.'
      },
      electrical: {
        name: 'Basic Electrical Engineering',
        rail: 'RAIL: AC / DC · CORE EEE',
        note: 'Core understanding of electrical laws, voltage/current relationships, power fundamentals, and basic electrical system analysis.'
      },
      electronics: {
        name: 'Basic Electronics',
        rail: 'RAIL: 3.3V / 5V · COMPONENTS',
        note: 'Working knowledge of passive and active electronic components including resistors, diodes, transistors, and sensor modules.'
      },
      circuits: {
        name: 'Basic Circuit Building',
        rail: 'RAIL: 5.0V DC · PROTOTYPING',
        note: 'Practical breadboard assembly, power-rail wiring, motor-driver integration, and methodical continuity troubleshooting.'
      },
      embedded: {
        name: 'Embedded System Fundamentals',
        rail: 'RAIL: 5.0V LOGIC · HARDWARE-SOFTWARE',
        note: 'Connecting digital I/O, ultrasonic distance sensing, and motor actuation into cohesive real-time embedded prototypes.'
      }
    };

    document.querySelectorAll('.dip-card').forEach((card) => {
      const activate = () => {
        document.querySelectorAll('.dip-card').forEach((c) => c.classList.remove('selected'));
        card.classList.add('selected');
        const info = skillData[card.dataset.skill];
        if (info) {
          document.getElementById('dmmName').textContent = info.name;
          document.getElementById('dmmRail').textContent = info.rail;
          document.getElementById('dmmNote').textContent = info.note;
        }
      };
      card.addEventListener('mouseenter', activate);
      card.addEventListener('click', () => {
        playClick();
        activate();
        serialLog(`[DMM] Probed component -> ${card.dataset.skill.toUpperCase()}`, 'sys');
      });
    });

    /* ========================================================================
       6. SMART INDIA HACKATHON (SIH) 3-TAB SYSTEM TEARDOWN
       ======================================================================== */
    const sihStages = [
      {
        title: '01 // Problem Framing',
        body: 'Analyzed the assigned Smart India Hackathon problem statement, identified core real-world constraints, and defined measurable technical inputs required for a practical engineering prototype.'
      },
      {
        title: '02 // Solution Architecture',
        body: 'Collaborated on designing a structured technical solution—mapping how sensing/input data flows through processing logic to deliver a reliable, actionable output.'
      },
      {
        title: '03 // Key Takeaways',
        body: 'Selected at the college-level SIH selection; strengthened rapid engineering teamwork, structured problem-solving, and presenting hardware/technical concepts clearly.'
      }
    ];

    function selectSihStage(idx) {
      playClick();
      document.querySelectorAll('.sih-tab').forEach((t, i) => t.classList.toggle('active', i === idx));
      const box = document.getElementById('sihTabContent');
      box.innerHTML = `<h4>${sihStages[idx].title}</h4><p>${sihStages[idx].body}</p>`;

      for (let i = 0; i < 3; i++) {
        const g = document.getElementById(`svgStage${i}`);
        const rect = g.querySelector('rect');
        const label = g.querySelector('text');
        if (i === idx) {
          rect.setAttribute('stroke', i === 2 ? 'var(--accent-emerald)' : 'var(--accent-copper)');
          rect.setAttribute('stroke-width', '2.4');
          label.setAttribute('fill', i === 2 ? 'var(--accent-emerald)' : 'var(--accent-copper)');
        } else {
          rect.setAttribute('stroke', 'var(--border-subtle)');
          rect.setAttribute('stroke-width', '1.6');
          label.setAttribute('fill', 'var(--text-muted)');
        }
      }
    }

    document.querySelectorAll('.sih-tab').forEach((btn) => {
      btn.addEventListener('click', () => selectSihStage(Number(btn.dataset.stage)));
    });

    /* ========================================================================
       7. CONTACT FORM
       ======================================================================== */
    document.getElementById('contactForm').addEventListener('submit', (e) => {
      e.preventDefault();
      playClick();
      const name = document.getElementById('fName').value.trim();
      const email = document.getElementById('fEmail').value.trim();
      const msg = document.getElementById('fMsg').value.trim();

      if (!name || !email || !msg) {
        showToast('Please complete all fields before transmitting.');
        return;
      }

      const subject = encodeURIComponent(`Portfolio Signal from ${name}`);
      const body = encodeURIComponent(`From: ${name} (${email})\n\n${msg}`);
      const mailHref = `mailto:j.jayanth2008@gmail.com?subject=${subject}&body=${body}`;
      document.getElementById('mailtoDirect').href = mailHref;

      serialLog(`[TX_MSG] Signal queued from ${name} <${email}>`, 'sys');
      showToast('Signal logged! Click "Open Mail Client" or launching now...');
      window.location.href = mailHref;
      e.target.reset();
    });

    /* ========================================================================
       8. SCROLL SPY (ACTIVE PIN LED, OSCILLOSCOPE MODE, PCB TIMELINE)
       ======================================================================== */
    let activeSection = 'home';
    const sectionIds = ['home', 'robot', 'workbench', 'sih', 'timeline', 'contact'];
    const scopeModeLabel = document.getElementById('scopeModeLabel');
    const scopeFreqLabel = document.getElementById('scopeFreqLabel');

    const scopeModes = {
      home: { label: 'DC REGULATED 5.0V', freq: '0.0 Hz' },
      robot: { label: 'PWM + ULTRASONIC BURST', freq: '40.0 kHz' },
      workbench: { label: 'AC SINE WAVE (EEE)', freq: '50.0 Hz' },
      sih: { label: 'DIGITAL LOGIC PULSE', freq: '1.0 kHz' },
      timeline: { label: 'DIGITAL CLOCK TRAIN', freq: '2.4 kHz' },
      contact: { label: 'UART SERIAL TX/RX', freq: '9600 baud' }
    };

    const sectionObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const id = entry.target.id;
            if (activeSection !== id) {
              activeSection = id;
              document.querySelectorAll('.pin-link').forEach((link) => {
                link.classList.toggle('active', link.dataset.section === id);
              });
              const m = scopeModes[id] || scopeModes.home;
              scopeModeLabel.textContent = m.label;
              scopeFreqLabel.textContent = m.freq;
            }
          }
        });
      },
      { rootMargin: '-35% 0px -50% 0px' }
    );

    sectionIds.forEach((id) => {
      const el = document.getElementById(id);
      if (el) sectionObserver.observe(el);
    });

    // Energize PCB Timeline when scrolled into view
    const timelineEl = document.getElementById('pcbTimeline');
    const timelineObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            timelineEl.classList.add('energized');
            timelineObserver.unobserve(timelineEl);
          }
        });
      },
      { threshold: 0.2 }
    );
    timelineObserver.observe(timelineEl);

    /* ========================================================================
       9. HERO CIRCUIT-NODE CANVAS
       ======================================================================== */
    function initHeroCanvas() {
      const canvas = document.getElementById('heroCanvas');
      const ctx = canvas.getContext('2d');
      let w = 0, h = 0, nodes = [];
      const mouse = { x: -999, y: -999 };

      function resize() {
        w = canvas.width = canvas.parentElement.clientWidth;
        h = canvas.height = canvas.parentElement.clientHeight;
        const count = Math.min(44, Math.max(18, Math.floor((w * h) / 24000)));
        nodes = Array.from({ length: count }, () => ({
          x: Math.random() * w,
          y: Math.random() * h,
          vx: (Math.random() - 0.5) * 0.32,
          vy: (Math.random() - 0.5) * 0.32,
          copper: Math.random() > 0.5
        }));
      }

      window.addEventListener('resize', resize);
      window.addEventListener('mousemove', (e) => {
        const rect = canvas.getBoundingClientRect();
        mouse.x = e.clientX - rect.left;
        mouse.y = e.clientY - rect.top;
      });
      resize();

      function draw() {
        ctx.clearRect(0, 0, w, h);
        const isLight = document.documentElement.getAttribute('data-theme') === 'schematic';
        const cCopper = isLight ? '184, 90, 20' : '229, 154, 71';
        const cEmerald = isLight ? '18, 120, 80' : '45, 212, 140';

        for (let i = 0; i < nodes.length; i++) {
          const n = nodes[i];
          n.x += n.vx;
          n.y += n.vy;
          if (n.x < 0 || n.x > w) n.vx *= -1;
          if (n.y < 0 || n.y > h) n.vy *= -1;

          const dm = Math.hypot(mouse.x - n.x, mouse.y - n.y);
          if (dm < 140 && dm > 1) {
            n.x += ((mouse.x - n.x) / dm) * 0.25;
            n.y += ((mouse.y - n.y) / dm) * 0.25;
          }

          for (let j = i + 1; j < nodes.length; j++) {
            const m = nodes[j];
            const d = Math.hypot(n.x - m.x, n.y - m.y);
            if (d < 130) {
              const alpha = (1 - d / 130) * (isLight ? 0.16 : 0.2);
              ctx.strokeStyle = `rgba(${n.copper ? cCopper : cEmerald}, ${alpha})`;
              ctx.lineWidth = 1;
              ctx.beginPath();
              ctx.moveTo(n.x, n.y);
              ctx.lineTo(m.x, m.y);
              ctx.stroke();
            }
          }

          ctx.fillStyle = `rgba(${n.copper ? cCopper : cEmerald}, ${isLight ? 0.45 : 0.6})`;
          ctx.beginPath();
          ctx.arc(n.x, n.y, 2, 0, Math.PI * 2);
          ctx.fill();
        }
        requestAnimationFrame(draw);
      }
      draw();
    }

    /* ========================================================================
       10. SCROLL-REACTIVE OSCILLOSCOPE CANVAS
       ======================================================================== */
    function initScopeCanvas() {
      const canvas = document.getElementById('scopeCanvas');
      const ctx = canvas.getContext('2d');
      let w = 0, h = 0, phase = 0;

      function resize() {
        w = canvas.width = canvas.parentElement.clientWidth;
        h = canvas.height = canvas.parentElement.clientHeight;
      }
      window.addEventListener('resize', resize);
      resize();

      function draw() {
        ctx.clearRect(0, 0, w, h);
        const isLight = document.documentElement.getAttribute('data-theme') === 'schematic';
        const strokeColor = isLight ? '#127850' : '#2DD48C';
        const mid = h / 2;

        // Center graticule
        ctx.strokeStyle = isLight ? 'rgba(24,32,28,0.1)' : 'rgba(139,163,151,0.12)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, mid);
        ctx.lineTo(w, mid);
        ctx.stroke();

        // Waveform
        ctx.strokeStyle = strokeColor;
        ctx.lineWidth = 1.8;
        ctx.beginPath();

        for (let x = 0; x < w; x += 2) {
          let y = mid;
          const t = (x * 0.045) + phase;

          if (activeSection === 'home') {
            // DC Regulated 5.0V with tiny thermal ripple
            y = mid - 7 + Math.sin(t * 2.5) * 1.1;
          } else if (activeSection === 'robot') {
            // PWM Square Wave + Ultrasonic Burst
            const pwm = Math.sin(t * 1.4) > 0.15 ? -10 : 10;
            y = mid + pwm;
          } else if (activeSection === 'workbench') {
            // Smooth AC Sine Wave
            y = mid + Math.sin(t) * 11;
          } else {
            // Digital Clock / Logic Pulse Train
            y = mid + (Math.sin(t * 2.2) >= 0 ? -9 : 9);
          }

          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();

        phase += 0.06;
        requestAnimationFrame(draw);
      }
      draw();
    }

    /* ========================================================================
       11. OBSTACLE AVOIDING ROBOT SIMULATOR + LIVE C CODE SYNC
       ======================================================================== */
    function initRobotSimulator() {
      const wrap = document.getElementById('simArenaWrap');
      const canvas = document.getElementById('robotCanvas');
      const ctx = canvas.getContext('2d');

      const telDist = document.getElementById('telDist');
      const telLeft = document.getElementById('telLeftMotor');
      const telRight = document.getElementById('telRightMotor');
      const telState = document.getElementById('telState');
      const codeExec = document.getElementById('codeExecStatus');
      const codeThresh = document.getElementById('codeThresh');
      const slider = document.getElementById('thresholdSlider');
      const threshVal = document.getElementById('thresholdVal');
      const btnPlayPause = document.getElementById('btnPlayPause');
      const codeLines = document.querySelectorAll('.code-line');

      let w = 0, h = 0;
      let paused = false;
      let thresholdCm = 24;
      let obstacles = [];
      let lastLoggedState = '';

      const bot = {
        x: 110,
        y: 165,
        angle: -0.2,
        speed: 1.7,
        radius: 16,
        sensorMaxPx: 120,
        distPx: 120,
        state: 'FORWARD', // FORWARD, REVERSING, TURNING
        stateTimer: 0,
        turnDir: 1
      };

      function seedObstacles() {
        obstacles = [
          { x: w * 0.36, y: h * 0.34, r: 22 },
          { x: w * 0.68, y: h * 0.62, r: 24 },
          { x: w * 0.54, y: h * 0.22, r: 18 },
          { x: w * 0.26, y: h * 0.74, r: 20 }
        ];
      }

      function resize() {
        w = canvas.width = wrap.clientWidth;
        h = canvas.height = wrap.clientHeight;
        if (obstacles.length === 0) seedObstacles();
        bot.x = Math.min(Math.max(bot.x, 26), w - 26);
        bot.y = Math.min(Math.max(bot.y, 26), h - 26);
      }

      window.addEventListener('resize', resize);
      resize();

      slider.addEventListener('input', () => {
        thresholdCm = Number(slider.value);
        threshVal.textContent = `${thresholdCm} cm`;
        codeThresh.textContent = thresholdCm;
      });

      btnPlayPause.addEventListener('click', () => {
        playClick();
        paused = !paused;
        btnPlayPause.textContent = paused ? 'Play' : 'Pause';
        serialLog(`[BOT] Simulator ${paused ? 'PAUSED' : 'RESUMED'}`, 'sys');
      });

      document.getElementById('btnResetArena').addEventListener('click', () => {
        playClick();
        seedObstacles();
        serialLog('[BOT] Arena obstacles reset to default layout.', 'sys');
      });

      document.getElementById('btnAddRandom').addEventListener('click', () => {
        playClick();
        for (let i = 0; i < 2; i++) {
          const ox = 40 + Math.random() * (w - 80);
          const oy = 40 + Math.random() * (h - 80);
          if (Math.hypot(ox - bot.x, oy - bot.y) > 55) {
            obstacles.push({ x: ox, y: oy, r: 16 + Math.random() * 10 });
          }
        }
        serialLog('[BOT] Added random obstacle blocks.', 'sys');
      });

      canvas.addEventListener('click', (e) => {
        playClick();
        const rect = canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        const idx = obstacles.findIndex((o) => Math.hypot(o.x - x, o.y - y) <= o.r + 8);
        if (idx !== -1) {
          obstacles.splice(idx, 1);
          serialLog(`[ARENA] Removed obstacle at (${Math.round(x)}, ${Math.round(y)})`, 'sys');
          return;
        }
        if (Math.hypot(bot.x - x, bot.y - y) < bot.radius + 26) return;
        obstacles.push({ x, y, r: 20 });
        serialLog(`[D9_PING] Obstacle placed at (${Math.round(x)}, ${Math.round(y)})`, 'sys');
      });

      function castRay(offset) {
        const ang = bot.angle + offset;
        for (let d = bot.radius; d <= bot.sensorMaxPx; d += 3) {
          const rx = bot.x + Math.cos(ang) * d;
          const ry = bot.y + Math.sin(ang) * d;
          if (rx <= 8 || rx >= w - 8 || ry <= 8 || ry >= h - 8) return d;
          for (let i = 0; i < obstacles.length; i++) {
            if (Math.hypot(rx - obstacles[i].x, ry - obstacles[i].y) <= obstacles[i].r) return d;
          }
        }
        return bot.sensorMaxPx;
      }

      function highlightCode(lines, warn = false) {
        codeLines.forEach((el) => {
          el.classList.remove('active-normal', 'active-warn');
          const ln = Number(el.dataset.line);
          if (lines.includes(ln)) {
            el.classList.add(warn ? 'active-warn' : 'active-normal');
          }
        });
      }

      let frame = 0;
      function update() {
        if (paused) return;

        const dC = castRay(0);
        const dL = castRay(-0.28);
        const dR = castRay(0.28);
        bot.distPx = Math.min(dC, dL, dR);

        // Map pixel distance (16..120) to cm (5..80)
        const distCm = Math.max(5, Math.round((bot.distPx / bot.sensorMaxPx) * 80));

        if (bot.state === 'FORWARD') {
          if (distCm < thresholdCm) {
            bot.state = 'REVERSING';
            bot.stateTimer = 14;
            bot.turnDir = dL > dR ? -1 : 1;
            playBeep(520, 0.045);
            if (lastLoggedState !== 'AVOID') {
              serialLog(`[BOT] Distance ${distCm}cm < ${thresholdCm}cm -> avoidObstacle()`, 'warn');
              lastLoggedState = 'AVOID';
            }
          } else {
            bot.x += Math.cos(bot.angle) * bot.speed;
            bot.y += Math.sin(bot.angle) * bot.speed;
            lastLoggedState = 'FORWARD';
          }
        } else if (bot.state === 'REVERSING') {
          bot.x -= Math.cos(bot.angle) * (bot.speed * 0.65);
          bot.y -= Math.sin(bot.angle) * (bot.speed * 0.65);
          bot.stateTimer--;
          if (bot.stateTimer <= 0) {
            bot.state = 'TURNING';
            bot.stateTimer = 20 + Math.floor(Math.random() * 14);
          }
        } else if (bot.state === 'TURNING') {
          bot.angle += 0.072 * bot.turnDir;
          bot.stateTimer--;
          if (bot.stateTimer <= 0) {
            bot.state = 'FORWARD';
          }
        }

        bot.x = Math.min(Math.max(bot.x, 22), w - 22);
        bot.y = Math.min(Math.max(bot.y, 22), h - 22);

        frame++;
        if (frame % 5 === 0) {
          const isWarn = bot.state !== 'FORWARD';
          telDist.textContent = `${distCm} cm`;
          telDist.className = isWarn ? 'tel-value warn' : 'tel-value';
          telState.textContent = bot.state;
          telState.className = isWarn ? 'tel-value warn' : 'tel-value';

          if (bot.state === 'FORWARD') {
            telLeft.textContent = 'FWD 100%';
            telRight.textContent = 'FWD 100%';
            telLeft.className = telRight.className = 'tel-value';
            codeExec.textContent = 'driveForward()';
            codeExec.style.color = 'var(--accent-emerald)';
            highlightCode([12, 16], false);
          } else if (bot.state === 'REVERSING') {
            telLeft.textContent = 'REV 65%';
            telRight.textContent = 'REV 65%';
            telLeft.className = telRight.className = 'tel-value warn';
            codeExec.textContent = 'avoidObstacle() // REV';
            codeExec.style.color = 'var(--accent-copper)';
            highlightCode([13, 14], true);
          } else {
            telLeft.textContent = bot.turnDir > 0 ? 'FWD 80%' : 'REV 80%';
            telRight.textContent = bot.turnDir > 0 ? 'REV 80%' : 'FWD 80%';
            telLeft.className = telRight.className = 'tel-value warn';
            codeExec.textContent = 'avoidObstacle() // TURN';
            codeExec.style.color = 'var(--accent-copper)';
            highlightCode([13, 14], true);
          }
        }
      }

      function render() {
        ctx.clearRect(0, 0, w, h);
        const isLight = document.documentElement.getAttribute('data-theme') === 'schematic';
        const cEmerald = isLight ? '#127850' : '#2DD48C';
        const cCopper = isLight ? '#B85A14' : '#E59A47';

        // Workbench Grid
        ctx.strokeStyle = isLight ? 'rgba(24,32,28,0.06)' : 'rgba(45,212,140,0.06)';
        ctx.lineWidth = 1;
        for (let x = 0; x < w; x += 28) {
          ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
        }
        for (let y = 0; y < h; y += 28) {
          ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
        }

        // Obstacles
        obstacles.forEach((o) => {
          ctx.beginPath();
          ctx.arc(o.x, o.y, o.r, 0, Math.PI * 2);
          ctx.fillStyle = isLight ? 'rgba(184,90,20,0.14)' : 'rgba(229,154,71,0.16)';
          ctx.fill();
          ctx.strokeStyle = cCopper;
          ctx.lineWidth = 1.6;
          ctx.stroke();
        });

        // Rover + Ultrasonic Cone
        ctx.save();
        ctx.translate(bot.x, bot.y);
        ctx.rotate(bot.angle);

        const isWarn = bot.state !== 'FORWARD';
        const coneLen = Math.min(bot.distPx, bot.sensorMaxPx);
        const grad = ctx.createRadialGradient(12, 0, 4, 12, 0, coneLen);
        grad.addColorStop(0, isWarn ? 'rgba(229,154,71,0.4)' : 'rgba(45,212,140,0.35)');
        grad.addColorStop(1, 'rgba(45,212,140,0.02)');

        ctx.beginPath();
        ctx.moveTo(12, 0);
        ctx.arc(12, 0, coneLen, -0.34, 0.34);
        ctx.closePath();
        ctx.fillStyle = grad;
        ctx.fill();

        // Animated ping wave arc
        const p = (Date.now() % 850) / 850;
        ctx.beginPath();
        ctx.arc(12, 0, 14 + p * Math.max(10, coneLen - 14), -0.3, 0.3);
        ctx.strokeStyle = isWarn ? cCopper : cEmerald;
        ctx.globalAlpha = 1 - p;
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.globalAlpha = 1;

        // Wheels
        ctx.fillStyle = isLight ? '#52635A' : '#8BA397';
        ctx.fillRect(-10, -15, 13, 4);
        ctx.fillRect(-10, 11, 13, 4);

        // Chassis
        ctx.fillStyle = isLight ? '#FCFBF7' : '#16221D';
        ctx.strokeStyle = isWarn ? cCopper : cEmerald;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(-14, -11, 28, 22, 5);
        ctx.fill();
        ctx.stroke();

        // Ultrasonic eyes
        ctx.fillStyle = isLight ? '#18201C' : '#EFF5F1';
        ctx.fillRect(11, -7, 4, 5);
        ctx.fillRect(11, 2, 4, 5);

        // Status LED
        ctx.beginPath();
        ctx.arc(-2, 0, 3, 0, Math.PI * 2);
        ctx.fillStyle = isWarn ? cCopper : cEmerald;
        ctx.fill();

        ctx.restore();
      }

      function loop() {
        update();
        render();
        requestAnimationFrame(loop);
      }
      loop();
    }

    /* ========================================================================
       BOOT SEQUENCE ON WINDOW LOAD
       ======================================================================== */
    window.onload = function () {
      initHeroCanvas();
      initScopeCanvas();
      initRobotSimulator();
      serialLog('[BOOT] JAYANTH_J EEE Workbench initialized @ 9600 baud.', 'sys');
      serialLog('[TIP] Type "blink" to flash PIN 13 [L], or "help" for commands.', 'normal');
    };
