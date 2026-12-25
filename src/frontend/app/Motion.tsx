'use client';
import { useEffect } from 'react';

const clamp = (n: number) => Math.max(0, Math.min(1, n));

export function Motion() {
  useEffect(() => {
    const root = document.querySelector('main')!;
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const gallery = document.querySelector<HTMLElement>('.gallery')!;
    const tracks = gallery.querySelectorAll<HTMLElement>('.track');
    const story = document.querySelector<HTMLElement>('.story')!;
    const chars = story.querySelectorAll('span');
    const stack = document.querySelector<HTMLElement>('.stack')!;
    const cards = Array.from(document.querySelectorAll<HTMLElement>('.card'));
    const reveal = new IntersectionObserver(
      (entries) => {
        for (const entry of entries)
          if (entry.isIntersecting) {
            entry.target.classList.add('shown');
            reveal.unobserve(entry.target);
          }
      },
      { rootMargin: '0px 0px -40px' },
    );
    document
      .querySelectorAll('.reveal,.decor')
      .forEach((n) => reveal.observe(n));
    root.classList.add('enhanced');

    const previews = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        const img = entry.target as HTMLImageElement;
        if (entry.isIntersecting && !motion.matches) {
          img.src = img.dataset.motion!;
        } else {
          img.src = img.dataset.still!;
        }
      }
    });
    const syncPreviews = () => {
      gallery
        .querySelectorAll<HTMLImageElement>('img[data-motion]')
        .forEach((img) => {
          img.dataset.still ??= img.getAttribute('src')!;
          if (motion.matches) img.src = img.dataset.still;
          else previews.observe(img);
        });
    };
    syncPreviews();
    let frame = 0;
    function update() {
      frame = 0;
      const h = innerHeight;
      const bounds = gallery.getBoundingClientRect();
      const reading = story.getBoundingClientRect();
      const step = tracks[0].children[0].clientWidth + 12;
      const progress = clamp(
        (0.8 * h - reading.top) / (0.36 * h + reading.height * 0.5),
      );
      const distance = motion.matches
        ? 0
        : Math.min(step * 1.7, Math.max(0, h - bounds.top) * 0.3);
      tracks.forEach((track, i) => {
        const start = i ? 1.55 : 2.3;
        track.style.transform = `translate3d(${-start * step + (i ? -1 : 1) * distance}px,0,0)`;
      });
      chars.forEach((char, i) => {
        char.style.opacity = motion.matches
          ? '1'
          : String(0.2 + 0.8 * clamp((progress * chars.length - i + 4) / 5));
      });
      let naturalTop = stack.getBoundingClientRect().top;
      cards.forEach((card, i) => {
        const offset = parseFloat(getComputedStyle(card).top);
        const amount = Number.isFinite(offset)
          ? clamp((offset - naturalTop) / card.offsetHeight)
          : 0;
        naturalTop +=
          card.offsetHeight + parseFloat(getComputedStyle(card).marginBottom);
        card.style.scale = String(
          motion.matches ? 1 : 1 - (cards.length - 1 - i) * 0.03 * amount,
        );
      });
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(update);
    }
    const observer = new ResizeObserver(schedule);
    observer.observe(root);
    update();
    addEventListener('scroll', schedule, { passive: true });
    addEventListener('resize', schedule);
    motion.addEventListener('change', schedule);
    motion.addEventListener('change', syncPreviews);
    return () => {
      root.classList.remove('enhanced');
      removeEventListener('scroll', schedule);
      removeEventListener('resize', schedule);
      motion.removeEventListener('change', schedule);
      motion.removeEventListener('change', syncPreviews);
      cancelAnimationFrame(frame);
      observer.disconnect();
      reveal.disconnect();
      previews.disconnect();
    };
  }, []);
  return null;
}
