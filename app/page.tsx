"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger, useGSAP);
}

const FRAME_COUNT = 240;

function drawFrame(canvas: HTMLCanvasElement, img: HTMLImageElement) {
  const dpr = window.devicePixelRatio || 1;
  const displayW = canvas.clientWidth;
  const displayH = canvas.clientHeight;

  const bufW = Math.round(displayW * dpr);
  const bufH = Math.round(displayH * dpr);
  if (canvas.width !== bufW || canvas.height !== bufH) {
    canvas.width = bufW;
    canvas.height = bufH;
  }

  const ctx = canvas.getContext("2d", { alpha: false });
  if (!ctx) return;

  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, bufW, bufH);

  // ── Right zone: image lives in the right 58% ──
  const rightRatio = 0.58;
  const rightZoneW = bufW * rightRatio;
  const rightZoneX = bufW - rightZoneW;

  // Minimal padding
  const padRight = rightZoneW * 0.03;
  const padTop = bufH * 0.04;
  const padBot = bufH * 0.01;

  const availW = rightZoneW - padRight;
  const availH = bufH - padTop - padBot;

  // Contain-fit at full scale
  const scale = Math.min(availW / img.width, availH / img.height) * 1.0;
  const drawW = img.width * scale;
  const drawH = img.height * scale;

  // Horizontally: nudge slightly right of center within zone
  const x = rightZoneX + (rightZoneW - drawW) * 0.50;
  // Vertically: center with a slight upward bias
  const y = padTop + (availH - drawH) * 0.46;

  ctx.drawImage(img, x, y, drawW, drawH);
}

export default function LandingPage() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const navRef = useRef<HTMLElement | null>(null);
  const currentFrame = useRef(0);

  const [images, setImages] = useState<HTMLImageElement[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let mounted = true;
    let loadCount = 0;
    const loadedImages = new Array<HTMLImageElement>(FRAME_COUNT);

    for (let i = 1; i <= FRAME_COUNT; i++) {
      const img = new window.Image();
      const index = i - 1;
      const frameNo = i.toString().padStart(3, "0");

      img.decoding = "async";
      loadedImages[index] = img;

      const done = () => {
        loadCount++;
        if (!mounted) return;
        setProgress(Math.round((loadCount / FRAME_COUNT) * 100));
        if (loadCount === FRAME_COUNT) {
          setImages(loadedImages);
          setLoaded(true);
        }
      };

      img.onload = done;
      img.onerror = done;
      img.src = `/mic/ezgif-frame-${frameNo}.jpg`;
    }

    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    let lastY = window.scrollY;
    let ticking = false;

    const update = () => {
      const nav = navRef.current;
      if (!nav) { ticking = false; return; }
      const y = window.scrollY;
      nav.style.transform =
        y > lastY && y > 90 ? "translateY(-100%)" : "translateY(0)";
      lastY = y;
      ticking = false;
    };

    const onScroll = () => {
      if (!ticking) { ticking = true; requestAnimationFrame(update); }
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const redraw = useCallback(
    (frameIndex?: number) => {
      if (!canvasRef.current || images.length === 0) return;
      const idx = frameIndex ?? currentFrame.current;
      const img = images[Math.max(0, Math.min(FRAME_COUNT - 1, idx))];
      if (img) drawFrame(canvasRef.current, img);
    },
    [images]
  );

  useEffect(() => {
    if (loaded) redraw(0);
  }, [loaded, redraw]);

  useEffect(() => {
    if (!loaded) return;
    const onResize = () => redraw();
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [loaded, redraw]);

  useGSAP(
    () => {
      if (!loaded || images.length === 0) return;
      const container = containerRef.current;
      if (!container) return;

      const frameObj = { frame: 0 };

      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          trigger: container,
          start: "top top",
          end: "+=380%",
          scrub: 1,
          pin: true,
          anticipatePin: 1,
          invalidateOnRefresh: true,
        },
      });

      tl.addLabel("start", 0);
      tl.addLabel("swap", 0.52);
      tl.addLabel("end", 1);

      tl.to(
        frameObj,
        {
          frame: FRAME_COUNT - 1,
          onUpdate: () => {
            const idx = Math.round(frameObj.frame);
            currentFrame.current = idx;
            redraw(idx);
          },
        },
        "start"
      );

      tl.to(
        ".headline-1",
        { autoAlpha: 0, y: -36, duration: 0.18, ease: "power2.inOut" },
        "swap-=0.08"
      );

      tl.fromTo(
        ".headline-2",
        { autoAlpha: 0, y: 34 },
        { autoAlpha: 1, y: 0, duration: 0.22, ease: "power2.out" },
        "swap"
      );

      return () => {
        tl.scrollTrigger?.kill();
        tl.kill();
      };
    },
    { dependencies: [loaded, images, redraw], scope: containerRef }
  );

  return (
    <main className="bg-black text-white overflow-x-hidden">
      {/* ── Navbar ── */}
      <nav
        ref={navRef}
        className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-6 md:px-10 py-4 md:py-5 backdrop-blur-xl bg-black/55 border-b border-white/10 transition-transform duration-300 ease-in-out"
        aria-label="Main navigation"
      >
        <a href="#" className="flex items-center gap-3 group">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/25 bg-white/5">
            <span className="h-2.5 w-2.5 rounded-full bg-white" />
          </span>
          <span className="text-lg md:text-xl font-semibold tracking-tight text-white/95 group-hover:text-white">
            GM7 Pro
          </span>
        </a>

        <div className="hidden md:flex items-center gap-9 text-base font-medium text-white/85">
          <a href="#features" className="hover:text-white transition-colors">Features</a>
          <a href="#specs" className="hover:text-white transition-colors">Specs</a>
          <a href="#reviews" className="hover:text-white transition-colors">Reviews</a>
        </div>

        <button className="bg-white text-black px-5 md:px-6 py-2.5 rounded-full text-sm md:text-[15px] font-bold shadow-[0_0_20px_rgba(255,255,255,0.15)] hover:shadow-[0_0_30px_rgba(255,255,255,0.35)] hover:scale-105 active:scale-95 transition-all duration-300">
          Buy Now
        </button>
      </nav>

      {/* ── Pinned Scene ── */}
      <div ref={containerRef} className="relative h-screen w-full bg-black">
        {!loaded && (
          <div className="absolute inset-0 z-40 flex items-center justify-center bg-black">
            <div className="flex flex-col items-center">
              <div className="h-12 w-12 animate-spin rounded-full border-4 border-white/10 border-t-white" />
              <p className="mt-6 text-xs font-semibold uppercase tracking-[0.2em] text-white/80">
                Loading Experience {progress}%
              </p>
            </div>
          </div>
        )}

        <canvas
          ref={canvasRef}
          className="absolute inset-0 z-10 h-full w-full block"
        />

        {/* ── Text Overlays ── */}
        <div className="pointer-events-none absolute inset-0 z-20">
          {/* Headline 1 */}
          <section className="headline-1 absolute top-0 left-6 md:left-14 lg:left-20 flex h-full w-[90%] md:w-[44%] lg:w-[42%] flex-col justify-center">
            <h1 className="bg-gradient-to-b from-white to-white/70 bg-clip-text text-5xl font-black leading-[1.03] tracking-tighter text-transparent md:text-7xl lg:text-8xl drop-shadow-[0_4px_24px_rgba(0,0,0,0.9)]">
              Sound,
              <br />
              Perfected.
            </h1>

            <p className="mt-5 max-w-md text-base font-normal leading-relaxed text-white/75 md:text-lg drop-shadow-[0_2px_10px_rgba(0,0,0,0.95)]">
              Broadcast-grade clarity with ultra-low self-noise and rich vocal
              depth—built for creators who need every word to land.
            </p>

            <div className="mt-5 flex flex-wrap gap-2 text-xs text-white/85 md:text-sm">
              <span className="rounded-full border border-white/15 bg-black/60 backdrop-blur-sm px-3 py-1.5">
                4.9/5 from 2,300+ creators
              </span>
              <span className="rounded-full border border-white/15 bg-black/60 backdrop-blur-sm px-3 py-1.5">
                Self-noise: 7 dBA
              </span>
              <span className="rounded-full border border-white/15 bg-black/60 backdrop-blur-sm px-3 py-1.5">
                From 299 USD
              </span>
            </div>

            <div className="pointer-events-auto mt-7 flex items-center gap-3">
              <button className="rounded-full bg-white px-7 py-3 text-sm font-bold text-black transition hover:scale-[1.03] active:scale-95 md:text-[15px]">
                Buy GM7 Pro
              </button>
              <button className="rounded-full border border-white/25 bg-white/10 backdrop-blur-sm px-6 py-3 text-sm font-semibold text-white transition hover:bg-white hover:text-black md:text-[15px]">
                Watch Demo
              </button>
            </div>
          </section>

          {/* Headline 2 */}
          <section className="headline-2 absolute top-0 left-6 md:left-14 lg:left-20 flex h-full w-[90%] md:w-[44%] lg:w-[42%] flex-col justify-center opacity-0">
            <h2 className="mb-5 text-4xl font-extrabold leading-[1.08] tracking-tight text-white md:text-5xl lg:text-6xl drop-shadow-[0_4px_24px_rgba(0,0,0,0.9)]">
              The Anatomy of
              <br />
              Pure Audio.
            </h2>

            <p className="mb-8 max-w-md text-base font-normal leading-relaxed text-white/75 md:text-lg drop-shadow-[0_2px_10px_rgba(0,0,0,0.95)]">
              Premium capsule, tuned internal suspension, and precision magnetic
              architecture—engineered for detail, warmth, and consistent
              studio-quality capture.
            </p>

            <button className="pointer-events-auto w-fit rounded-full border border-white/25 bg-white/10 px-8 py-3.5 text-[15px] font-semibold tracking-wide text-white backdrop-blur-md transition-all duration-300 hover:bg-white hover:text-black">
              Explore the Tech
            </button>
          </section>
        </div>
      </div>
    </main>
  );
}