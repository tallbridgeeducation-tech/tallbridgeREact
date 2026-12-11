import { useEffect, useRef, useState } from 'react';

export default function HeroMedia() {
  const video = useRef<HTMLVideoElement>(null);
  const [mobile, setMobile] = useState(() => window.matchMedia('(max-width: 640px)').matches);
  useEffect(() => {
    const screen = window.matchMedia('(max-width: 640px)');
    const update = () => setMobile(screen.matches);
    screen.addEventListener('change', update);
    return () => screen.removeEventListener('change', update);
  }, []);
  useEffect(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => {
      if (motion.matches) video.current?.pause();
      else video.current?.play().catch(() => {});
    };
    motion.addEventListener('change', update);
    update();
    return () => motion.removeEventListener('change', update);
  }, [mobile]);
  const poster = `/media/hero-poster${mobile ? '-mobile' : ''}.webp`;
  return <div className="media" aria-hidden="true" style={{ backgroundImage: `url(${poster})` }}>
    <video key={String(mobile)} ref={video} muted loop playsInline preload="metadata" poster={poster}>
      <source src={`/media/conversation-${mobile ? 'mobile' : 'loop'}.mp4`} type="video/mp4" />
    </video>
  </div>;
}
