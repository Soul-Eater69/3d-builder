export function emitRuntimeJS(): string {
  return `
// ─── 3D Builder Runtime ──────────────────────────────────────────────────────
(function() {
  'use strict';

  // ── Parallax Engine ────────────────────────────────────────────────────────
  function initParallax() {
    const layers = document.querySelectorAll('[data-speed]');
    if (!layers.length) return;

    function updateParallax() {
      const scrollY = window.scrollY;
      layers.forEach(function(layer) {
        const speed = parseFloat(layer.getAttribute('data-speed') || '0.5');
        layer.style.transform = 'translateY(' + scrollY * speed + 'px)';
      });
    }

    window.addEventListener('scroll', updateParallax, { passive: true });
    updateParallax();
  }

  // ── Frame Sequence Engine ──────────────────────────────────────────────────
  function initFrameSequence() {
    const containers = document.querySelectorAll('[data-section-type="frame-sequence"]');
    containers.forEach(function(container) {
      const canvas = container.querySelector('canvas');
      if (!canvas) return;

      var ctx = canvas.getContext('2d');
      if (!ctx) return;
      var frameCount = parseInt(container.querySelector('[data-frame-count]')?.getAttribute('data-frame-count') || '60');
      var frames = [];
      var loaded = 0;

      // Resize canvas
      function resize() {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
      }
      resize();
      window.addEventListener('resize', resize);

      // Load frames from data attributes or API
      const frameUrls = JSON.parse(canvas.getAttribute('data-frames') || '[]');
      if (frameUrls.length === 0) {
        // Draw placeholder gradient animation
        let progress = 0;
        function drawPlaceholder() {
          const w = canvas.width, h = canvas.height;
          const grad = ctx.createLinearGradient(0, 0, w * progress, h);
          grad.addColorStop(0, '#0B1020');
          grad.addColorStop(0.5, '#1a2040');
          grad.addColorStop(1, '#0B1020');
          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, w, h);

          // Add stars
          for (let i = 0; i < 100; i++) {
            const x = (Math.sin(i * 127.1 + progress * 2) * 0.5 + 0.5) * w;
            const y = (Math.sin(i * 311.7 + progress) * 0.5 + 0.5) * h;
            const r = Math.max(0, Math.sin(i * 91.3 + progress * 3) * 1.5);
            ctx.beginPath();
            ctx.arc(x, y, r, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(255,255,255,' + (0.3 + Math.sin(i + progress * 5) * 0.3) + ')';
            ctx.fill();
          }
        }

        const sectionTop = container.getBoundingClientRect().top + window.scrollY;
        const sectionHeight = container.offsetHeight;

        function handleScroll() {
          const scrolled = window.scrollY - sectionTop;
          progress = Math.max(0, Math.min(1, scrolled / (sectionHeight || 1)));
          drawPlaceholder();
        }

        window.addEventListener('scroll', handleScroll, { passive: true });
        drawPlaceholder();
        return;
      }

      // Preload frames
      frameUrls.forEach(function(url, i) {
        const img = new Image();
        img.onload = function() {
          frames[i] = img;
          loaded++;
        };
        img.src = url;
      });

      const sectionTop = container.getBoundingClientRect().top + window.scrollY;
      const sectionHeight = container.offsetHeight;

      window.addEventListener('scroll', function() {
        const scrolled = window.scrollY - sectionTop;
        const progress = Math.max(0, Math.min(1, scrolled / (sectionHeight || 1)));
        const frameIndex = Math.floor(progress * (frameCount - 1));
        const frame = frames[frameIndex];
        if (frame && ctx) {
          ctx.drawImage(frame, 0, 0, canvas.width, canvas.height);
        }
      }, { passive: true });
    });
  }

  // ── Scroll Animations ──────────────────────────────────────────────────────
  function initScrollAnimations() {
    const elements = document.querySelectorAll('[data-animate]');
    if (!elements.length) return;

    const observer = new IntersectionObserver(function(entries) {
      entries.forEach(function(entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('in-view');
        }
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -50px 0px' });

    elements.forEach(function(el) {
      observer.observe(el);
    });
  }

  // ── Sticky Nav ─────────────────────────────────────────────────────────────
  function initNav() {
    const nav = document.querySelector('.site-nav');
    if (!nav) return;

    window.addEventListener('scroll', function() {
      if (window.scrollY > 50) {
        nav.classList.add('scrolled');
      } else {
        nav.classList.remove('scrolled');
      }
    }, { passive: true });
  }

  // ── Smooth Scroll ──────────────────────────────────────────────────────────
  function initSmoothScroll() {
    document.querySelectorAll('a[href^="#"]').forEach(function(anchor) {
      anchor.addEventListener('click', function(e) {
        e.preventDefault();
        const target = document.querySelector(this.getAttribute('href'));
        if (target) {
          target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      });
    });
  }

  // ── Initialize ─────────────────────────────────────────────────────────────
  document.addEventListener('DOMContentLoaded', function() {
    initParallax();
    initFrameSequence();
    initScrollAnimations();
    initNav();
    initSmoothScroll();

    // Add animate class to sections
    document.querySelectorAll('.section > .container > *').forEach(function(el) {
      el.setAttribute('data-animate', '');
    });
  });
})();
`.trim()
}
