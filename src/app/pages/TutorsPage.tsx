import { useLanguage } from '../i18n/LanguageProvider';
import { useEffect } from 'react';
import { Link, useParams, useSearchParams } from 'react-router';
import Nav from '../components/Nav';
import Footer from '../components/Footer';
import { tutors } from '../data/tutor-data';
import { kidsTutors } from '../data/kids-tutor-data';
import type { Tutor } from '../data/tutor';
import TrialBooking from '../design/TrialBooking';

const isKids = (person: Tutor) => kidsTutors.some(item => item.id === person.id);
function Avatar({ person, size }: { person: Tutor; size: number }) {
  return isKids(person) ? <span className="tutor-avatar" aria-hidden="true" style={{ '--avatar-size': `${size}px` } as React.CSSProperties}>{person.name.split(' ').map(part => part[0]).join('')}</span> :
    <img src={`/media/tutors/${person.id}.webp`} alt="" width={size} height={size} />;
}
function Tags({ items }: { items: string[] }) {
  const { t } = useLanguage(); return <ul className="tags">{items.map(item => <li key={item}>{t(item)}</li>)}</ul>; }

export default function TutorsPage({ kids = false }: { kids?: boolean }) {
  const { t } = useLanguage();
  const { tutorId } = useParams();
  const [params, setParams] = useSearchParams();
  const people = kids ? kidsTutors : [...tutors, ...kidsTutors];
  const person = people.find(item => item.id === tutorId);
  const path = kids ? '/kids/tutors' : '/tutors';
  const audience = params.get('audience') || '';
  const focusKey = kids ? 'specialty' : 'industry';
  const subject = params.get(focusKey) || '';
  const interest = params.get('interest') || '';
  const matches = people.filter(item => (!audience || (isKids(item) ? 'Kids' : 'Adults & business') === audience) &&
    (!subject || (kids ? item.specialties : item.industries)?.includes(subject)) && (!interest || item.interests.includes(interest)));
  function update(key: string, value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value); else next.delete(key);
    if (key === 'audience' && value === 'Kids') next.delete('industry');
    setParams(next, { replace: true });
  }
  useEffect(() => { document.title = `${t(person ? `Meet ${person.name}` : kids ? 'Kids Tutors' : 'Our Tutors')} | Tall Bridge Education`; }, [person, kids, t]);
  const profilePath = (id: string) => `${path}/${id}${params.size ? '?' + params : ''}`;
  return <div className="tb-design"><div className={`tutors-page ${kids ? 'kids-tutors-page' : ''} ${person ? 'tutor-profile-page' : ''}`}>
    <Nav /><main className="tutor-main" id="main-content">
      {tutorId && !person ? <section className="directory-intro"><h1>{t("Tutor not found")}</h1><Link to={path}>{t("Browse tutors")}</Link></section> : person ? <>
        <Link className="back-link" to={`${path}${params.size ? '?' + params : ''}`}>{t("Back to ")}{t(kids ? 'Kids tutors' : 'tutors')}</Link>
        <div className="profile-grid"><article className="profile-info">
          <div className="profile-heading"><Avatar person={person} size={86} /><div><p className="muted">{t("Sample tutor · ")}{t(person.location)}</p><h1>{t(person.name)}</h1><p className="profile-role">{t(person.role)}</p></div></div>
          <section><h2>{t("About me")}</h2><p>{t(person.bio)}</p></section>
          <section><h2>{t("What we can practise")}</h2><ul className="lesson-list">{person.lessons.map(lesson => <li key={lesson}>{t(lesson)}</li>)}</ul></section>
          {person.experience && <section><h2>{t("Teaching experience")}</h2><p>{t(person.experience)}</p></section>}
          <section><h2>{t(isKids(person) ? 'Learning focus' : 'Industries')}</h2><Tags items={person.specialties || person.industries || []} /></section>
          <section><h2>{t("Interests")}</h2><Tags items={person.interests} /></section>
        </article><aside className="profile-side"><section className="panel intro-video"><h2>{t("Introduction video")}</h2>
          <video key={person.id} controls playsInline preload="none" poster={`/media/${isKids(person) ? 'kids-intros' : 'tutors'}/${person.id}.webp`} aria-label={t(`Sample introduction for ${person.name}`)}>
            <source src={`/media/${isKids(person) ? 'kids-intros' : 'tutors'}/${person.id}.mp4`} type="video/mp4" /></video><p className="muted">{t(isKids(person) ? 'Illustrated sample introduction.' : 'Illustrative footage.')}</p>
        </section><TrialBooking key={person.id} tutor={person} /></aside></div>
      </> : <>
        <section className="directory-intro"><h1>{t(kids ? 'Meet the Kids tutors' : 'Find your English tutor')}</h1><p>{t(kids ? 'Find a tutor who can turn your child’s interests into English practice.' : 'Find English tutors for children, everyday conversation and the workplace.')}</p></section>
        <form className="filters" aria-label={t("Filter tutors")} onSubmit={event => event.preventDefault()}>
          {!kids && <label>{t("Learning for")}<select value={audience} onChange={event => update('audience', event.target.value)}><option value="">{t("All learners")}</option><option value={"Adults & business"}>{t("Adults & business")}</option><option value={"Kids"}>{t("Kids")}</option></select></label>}
          <label>{t(kids ? 'Learning focus' : 'Industry')}<select value={subject} disabled={!kids && audience === 'Kids'} onChange={event => update(focusKey, event.target.value)}><option value="">{t(kids ? 'All learning focuses' : 'All industries')}</option>{[...new Set(people.flatMap(item => (kids ? item.specialties : item.industries) || []))].sort().map(item => <option key={item} value={item}>{t(item)}</option>)}</select></label>
          <label>{t("Interests")}<select value={interest} onChange={event => update('interest', event.target.value)}><option value="">{t("All interests")}</option>{[...new Set(people.flatMap(item => item.interests))].sort().map(item => <option key={item} value={item}>{t(item)}</option>)}</select></label>
          <button type="button" className="text-button" onClick={() => setParams({}, { replace: true })}>{t("Clear filters")}</button>
        </form><p className="results-count" role="status">{t(matches.length)}{t(" sample ")}{t(matches.length === 1 ? 'tutor' : 'tutors')}</p>
        <section className="tutor-grid" aria-label={t("Tutor results")}>{matches.map(item => <article className="tutor-card" key={item.id}>
          <div className="card-heading"><Avatar person={item} size={60} /><div><h2>{t(item.name)}</h2><p>{t(item.location)}</p></div></div>
          <p className="card-role">{t(!kids && `${isKids(item) ? 'Kids' : 'Adults & business'} · `)}{t(item.role)}</p><p className="card-summary">{t(item.summary)}</p><Tags items={item.interests} />
          <Link className="tutor-button secondary" to={profilePath(item.id)} aria-label={t(`Meet ${item.name}`)}>{t("Meet tutor")}</Link>
        </article>)}{!matches.length && <p className="empty">{t("No tutors match these filters. Try changing one of your selections.")}</p>}</section>
      </>}
    </main><Footer />
  </div></div>;
}
