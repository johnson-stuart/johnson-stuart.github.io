// Animates the Business Intelligence card on hover: hexagons ripple and shimmer, points drift, and light
// travels along the lines to the centre. It is drawn over the still image, which stays in place
// for visitors who prefer reduced motion or have JavaScript turned off.
(() => {
    const image = document.querySelector("[data-network-card]");
    if (!image || matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    // The scene is laid out on the same 1200 x 750 grid as the still image.
    const W = 1200, H = 750, CX = 880, CY = 350, HEX = 44, TAU = Math.PI * 2;
    const clamp = (v, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));

    // Fixed "random" numbers, in the order the still image used them, so the two line up.
    let seed = 11;
    const random = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;

    const hexes = [];
    for (let row = -1; row < 13; row++) {
        for (let col = -1; col < 18; col++) {
            const w = HEX * Math.sqrt(3);
            const x = CX + (col - 11) * w + (row & 1 ? w / 2 : 0);
            const y = CY + (row - 5) * HEX * 1.5;
            const visible = clamp((x - 430) / 260);
            const fill = random();
            const inner = random() > 0.72 && visible > 0.4;
            if (visible) hexes.push({ x, y, visible, fill, inner, dist: Math.hypot(x - CX, y - CY), along: (x - CX) * 0.8 + (y - CY) * 0.6 });
        }
    }

    const dashes = [];
    for (let i = 0; i < 70; i++) dashes.push({ x: 560 + random() * 620, y: random() * H, w: 6 + random() * 34, a: 0.05 + random() * 0.16 });

    const nodes = [{ x: CX, y: CY, size: 1.7 }];
    for (let tries = 0; nodes.length < 46 && tries < 5000; tries++) {
        const p = { x: 520 + random() * 700, y: -10 + random() * 770, size: 0.35 + random() * 0.75 };
        if (nodes.every((q, i) => Math.hypot(q.x - p.x, q.y - p.y) > (i ? 64 : 96))) nodes.push(p);
    }
    nodes.forEach((n, i) => { n.visible = clamp((n.x - 500) / 170); n.phase = i * 2.4; n.px = n.x; n.py = n.y; });

    const links = [];
    nodes.forEach((a, i) => {
        nodes.map((b, j) => ({ b, j, d: Math.hypot(a.x - b.x, a.y - b.y) }))
            .filter((l) => l.j !== i)
            .sort((l, m) => l.d - m.d)
            .slice(0, i ? 3 : 8)
            .filter((l) => l.d <= 230)
            .forEach((l) => links.push({ a, b: l.b, main: !i || !l.j, alpha: Math.min(a.visible, l.b.visible) * (i && l.j ? 0.34 : 0.8) * clamp(1.2 - l.d / 260, 0.2) }));
    });
    const pulses = links.filter((l) => l.a === nodes[0]);

    // Shapes that never change are drawn once and reused in every frame.
    const sprite = (w, h, draw) => {
        const c = document.createElement("canvas");
        c.width = w; c.height = h;
        draw(c.getContext("2d"));
        return c;
    };
    const glowAt = (g, x, y, r, rgb, a) => {
        const f = g.createRadialGradient(x, y, 0, x, y, r);
        f.addColorStop(0, `rgba(${rgb},${a})`);
        f.addColorStop(0.35, `rgba(${rgb},${a * 0.38})`);
        f.addColorStop(1, `rgba(${rgb},0)`);
        g.fillStyle = f;
        g.fillRect(x - r, y - r, r * 2, r * 2);
    };
    const hexPath = (g, x, y, r) => {
        g.beginPath();
        for (let i = 0; i < 6; i++) g.lineTo(x + r * Math.cos(TAU / 6 * i - TAU / 4), y + r * Math.sin(TAU / 6 * i - TAU / 4));
        g.closePath();
    };
    const background = sprite(W, H, (g) => {
        const f = g.createLinearGradient(0, 0, W, H);
        f.addColorStop(0, "#0b1730"); f.addColorStop(0.5, "#12264a"); f.addColorStop(1, "#0a1530");
        g.fillStyle = f;
        g.fillRect(0, 0, W, H);
        g.globalCompositeOperation = "lighter";
        glowAt(g, CX, CY, 520, "38,110,220", 0.5);
        glowAt(g, 1130, 90, 360, "70,90,230", 0.28);
        glowAt(g, 700, 720, 340, "20,140,210", 0.22);
    });
    const hexFill = sprite(HEX * 2, HEX * 2, (g) => {
        const f = g.createLinearGradient(0, 0, HEX * 2, HEX * 2);
        f.addColorStop(0, "rgba(170,215,255,1)"); f.addColorStop(0.5, "rgba(50,120,235,.45)"); f.addColorStop(1, "rgba(110,110,255,.12)");
        g.fillStyle = f;
        hexPath(g, HEX, HEX, HEX - 3);
        g.fill();
    });
    const nodeGlow = sprite(64, 64, (g) => glowAt(g, 32, 32, 32, "70,160,255", 1));
    const whiteGlow = sprite(128, 128, (g) => glowAt(g, 64, 64, 64, "255,255,255", 1));
    const core = sprite(400, 400, (g) => {
        g.globalCompositeOperation = "lighter";
        glowAt(g, 200, 200, 190, "90,170,255", 0.75);
        g.shadowColor = "#5fb0ff"; g.shadowBlur = 22;
        [[74, 1.2, 0.55], [58, 2.4, 0.95]].forEach(([r, w, a]) => { g.strokeStyle = `rgba(205,232,255,${a})`; g.lineWidth = w; hexPath(g, 200, 200, r); g.stroke(); });
        g.shadowBlur = 0;
        const f = g.createLinearGradient(160, 150, 240, 250);
        f.addColorStop(0, "rgba(235,247,255,.85)"); f.addColorStop(0.5, "rgba(90,165,255,.45)"); f.addColorStop(1, "rgba(120,120,255,.25)");
        g.fillStyle = f;
        hexPath(g, 200, 200, 42);
        g.fill();
        glowAt(g, 200, 200, 60, "255,255,255", 0.9);
    });

    const canvas = document.createElement("canvas");
    canvas.setAttribute("aria-hidden", "true");
    const g = canvas.getContext("2d");
    const titleShade = g.createLinearGradient(0, 0, 640, 0);
    titleShade.addColorStop(0, "rgba(11,23,48,.75)");
    titleShade.addColorStop(1, "rgba(11,23,48,0)");

    function draw(t) {
        const scale = canvas.width / W;
        g.setTransform(scale, 0, 0, scale, 0, 0);
        g.globalCompositeOperation = "source-over";
        g.globalAlpha = 1;
        g.drawImage(background, 0, 0);
        g.globalCompositeOperation = "lighter";

        // Three bands of light sweep diagonally across the hexagons, over and over.
        const band = (h, start, speed, width) => {
            const centre = ((start + t * speed + 520) % 1240) - 520;
            return Math.exp(-((h.along - centre) ** 2) / (2 * width ** 2));
        };
        for (const h of hexes) {
            const shine = band(h, 0, 260, 95) + band(h, 720, 260, 80), glint = band(h, 330, 260, 45);
            const ease = Math.min(t / 2, 1);                       // start from the still image
            const wave = Math.sin(h.dist / 62 - t * 1.7) * ease;   // ripples out from the centre
            const twinkle = 1 + 0.45 * Math.sin(t * 1.9 + h.fill * 40) * ease;
            const size = 1 - 0.1 * ease + 0.1 * wave;
            const push = h.dist ? wave * 7 / h.dist : 0;
            const x = h.x + (h.x - CX) * push, y = h.y + (h.y - CY) * push;
            const edge = h.visible * (0.17 + 0.55 * shine + 0.5 * glint) * clamp(1.25 - h.dist / 620, 0.3) * (1 + 0.5 * wave);

            if (h.fill > 0.45) {
                g.globalAlpha = clamp(h.visible * (h.fill - 0.4) * (0.16 + 0.95 * shine + 0.8 * glint) * clamp(1.2 - h.dist / 560, 0.22) * twinkle);
                g.drawImage(hexFill, x - HEX * size, y - HEX * size, HEX * 2 * size, HEX * 2 * size);
            }
            g.globalAlpha = clamp(edge);
            g.strokeStyle = "rgb(125,185,255)";
            g.lineWidth = 1.3;
            hexPath(g, x, y, (HEX - 3) * size);
            g.stroke();
            if (h.inner) {
                hexPath(g, x, y, (HEX - 12) * size);
                g.stroke();
            }
        }

        g.fillStyle = "rgb(110,180,255)";
        for (const d of dashes) {
            g.globalAlpha = d.a * clamp((d.x - 520) / 120);
            g.fillRect(560 + (d.x - 560 + t * d.w * 0.5) % 640, d.y, d.w, 2);
        }

        nodes.forEach((n, i) => {
            if (!i) return;
            n.px = n.x + 11 * (Math.sin(t * 0.55 + n.phase) - Math.sin(n.phase));
            n.py = n.y + 11 * (Math.cos(t * 0.45 + n.phase) - Math.cos(n.phase));
        });
        g.strokeStyle = "rgb(110,175,255)";
        for (const l of links) {
            g.globalAlpha = l.alpha;
            g.lineWidth = l.main ? 1.8 : 1.2;
            g.beginPath();
            g.moveTo(l.a.px, l.a.py);
            g.lineTo(l.b.px, l.b.py);
            g.stroke();
        }
        g.fillStyle = "rgb(225,242,255)";
        nodes.forEach((n, i) => {
            if (!i) return;
            const r = 24 * n.size * (1.15 + 0.35 * Math.sin(t * 1.6 + n.phase));
            g.globalAlpha = 0.75 * n.visible;
            g.drawImage(nodeGlow, n.px - r, n.py - r, r * 2, r * 2);
            g.globalAlpha = n.visible;
            g.beginPath();
            g.arc(n.px, n.py, 1.3 + 2.4 * n.size, 0, TAU);
            g.fill();
        });

        // Sparks run along the lines into the centre.
        pulses.forEach((l, i) => {
            const p = (t * 0.38 + i * 0.37) % 1;
            const x = l.b.px + (CX - l.b.px) * p, y = l.b.py + (CY - l.b.py) * p;
            g.globalAlpha = Math.sin(p * Math.PI) * l.b.visible;
            g.drawImage(whiteGlow, x - 13, y - 13, 26, 26);
        });

        const breathe = 1 + 0.07 * Math.sin(t * 1.4);
        g.globalAlpha = 1;
        g.drawImage(core, CX - 200 * breathe, CY - 200 * breathe, 400 * breathe, 400 * breathe);
        g.globalAlpha = 0.6;
        g.drawImage(whiteGlow, CX - 330, CY - 2, 660, 4);

        // Same shading behind the title as the still image, so there is no visible join.
        g.globalCompositeOperation = "source-over";
        g.globalAlpha = 1;
        g.fillStyle = titleShade;
        g.fillRect(0, 0, 640, H);

        // Leave the title area clear, so the still image shows through and the text stays sharp.
        g.clearRect(0, 0, 490, H);
    }

    // It plays while the card is hovered or focused, at about 30 frames a second,
    // then fades back to the still image and rewinds.
    const card = image.closest(".card");
    let playing = false, looping = false, elapsed = 0, last = 0, leftAt = 0;

    function frame(now) {
        if (!playing && now - leftAt > 400) {
            looping = false;
            elapsed = 0;
            return;
        }
        requestAnimationFrame(frame);
        if (now - last < 30) return;
        elapsed += Math.min(now - last, 100) / 1000;
        last = now;
        draw(elapsed);
    }

    function play() {
        if (playing || !image.complete || !image.naturalWidth) return;
        playing = true;
        const width = Math.round(image.clientWidth * Math.min(devicePixelRatio || 1, 2));
        if (width !== canvas.width) {
            canvas.width = width;
            canvas.height = Math.round(width * H / W);
        }
        draw(elapsed);
        canvas.classList.add("is-playing");
        if (!looping) {
            looping = true;
            last = performance.now();
            requestAnimationFrame(frame);
        }
    }

    function stop() {
        if (!playing || card.matches(":hover, :focus-visible")) return;
        playing = false;
        leftAt = performance.now();
        canvas.classList.remove("is-playing");
    }

    image.after(canvas);
    card.addEventListener("pointerenter", play);
    card.addEventListener("pointerleave", stop);
    card.addEventListener("focus", () => { if (card.matches(":focus-visible")) play(); });
    card.addEventListener("blur", stop);
})();
