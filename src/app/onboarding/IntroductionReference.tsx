import { useState } from 'react';
import { PlayCircle } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageProvider';

const referenceUrl = 'https://youtu.be/mo4vSeuSFwk';

export default function IntroductionReference() {
  const { t } = useLanguage();
  const [playing, setPlaying] = useState(false);
  return <section className="onboarding-video-guide">
    <h2>{t('Your introduction video')}</h2>
    <p>{t('Introduce yourself, share who you teach, and demonstrate a short, friendly teaching moment. Aim for one to two minutes. Do not show identity documents or personal contact details in the video.')}</p>
    {playing ? <iframe className="onboarding-reference-player"
      src="https://www.youtube-nocookie.com/embed/mo4vSeuSFwk?playsinline=1&rel=0&autoplay=1"
      title={t('Introduction video reference')}
      referrerPolicy="strict-origin-when-cross-origin"
      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
      allowFullScreen /> : <button className="onboarding-reference-play" type="button" onClick={() => setPlaying(true)}>
        <PlayCircle size={48} aria-hidden="true" /><span>{t('Watch the sample introduction video')}</span>
      </button>}
    <p className="onboarding-help">{t('Use this example to plan your own introduction video.')} <a href={referenceUrl} target="_blank" rel="noopener noreferrer">{t('Watch on YouTube')}</a></p>
  </section>;
}
