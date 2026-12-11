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
function Tags({ items }: { items: string[] }) { return <ul className="tags">{items.map(item => <li key={item}>{item}</li>)}</ul>; }

export default function TutorsPage({ kids = false }: { kids?: boolean }) {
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
  useEffect(() => { document.title = `${person ? `Meet ${person.name}` : kids ? 'Kids Tutors' : 'Our Tutors'} | Tall Bridge Education`; }, [person, kids]);
  const profilePath = (id: string) => `${path}/${id}${params.size ? '?' + params : ''}`;
  return <div className="tb-design"><div className={`tutors-page ${kids ? 'kids-tutors-page' : ''} ${person ? 'tutor-profile-page' : ''}`}>
    <Nav /><main className="tutor-main" id="main-content">
      {tutorId && !person ? <section className="directory-intro"><h1>Tutor not found</h1><Link to={path}>Browse tutors</Link></section> : person ? <>
        <Link className="back-link" to={`${path}${params.size ? '?' + params : ''}`}>Back to {kids ? 'Kids tutors' : 'tutors'}</Link>
        <div className="profile-grid"><article className="profile-info">
          <div className="profile-heading"><Avatar person={person} size={86} /><div><p className="muted">Sample tutor · {person.location}</p><h1>{person.name}</h1><p className="profile-role">{person.role}</p></div></div>
          <section><h2>About me</h2><p>{person.bio}</p></section>
          <section><h2>What we can practise</h2><ul className="lesson-list">{person.lessons.map(lesson => <li key={lesson}>{lesson}</li>)}</ul></section>
          {person.experience && <section><h2>Teaching experience</h2><p>{person.experience}</p></section>}
          <section><h2>{isKids(person) ? 'Learning focus' : 'Industries'}</h2><Tags items={person.specialties || person.industries || []} /></section>
          <section><h2>Interests</h2><Tags items={person.interests} /></section>
        </article><aside className="profile-side"><section className="panel intro-video"><h2>Introduction video</h2>
          <video key={person.id} controls playsInline preload="none" poster={`/media/${isKids(person) ? 'kids-intros' : 'tutors'}/${person.id}.webp`} aria-label={`Sample introduction for ${person.name}`}>
            <source src={`/media/${isKids(person) ? 'kids-intros' : 'tutors'}/${person.id}.mp4`} type="video/mp4" /></video><p className="muted">{isKids(person) ? 'Illustrated sample introduction.' : 'Illustrative footage.'}</p>
        </section><TrialBooking key={person.id} tutor={person} /></aside></div>
      </> : <>
        <section className="directory-intro"><h1>{kids ? 'Meet the Kids tutors' : 'Find your English tutor'}</h1><p>{kids ? 'Find a tutor who can turn your child’s interests into English practice.' : 'Find English tutors for children, everyday conversation and the workplace.'}</p></section>
        <form className="filters" aria-label="Filter tutors" onSubmit={event => event.preventDefault()}>
          {!kids && <label>Learning for<select value={audience} onChange={event => update('audience', event.target.value)}><option value="">All learners</option><option>Adults & business</option><option>Kids</option></select></label>}
          <label>{kids ? 'Learning focus' : 'Industry'}<select value={subject} disabled={!kids && audience === 'Kids'} onChange={event => update(focusKey, event.target.value)}><option value="">{kids ? 'All learning focuses' : 'All industries'}</option>{[...new Set(people.flatMap(item => (kids ? item.specialties : item.industries) || []))].sort().map(item => <option key={item}>{item}</option>)}</select></label>
          <label>Interests<select value={interest} onChange={event => update('interest', event.target.value)}><option value="">All interests</option>{[...new Set(people.flatMap(item => item.interests))].sort().map(item => <option key={item}>{item}</option>)}</select></label>
          <button type="button" className="text-button" onClick={() => setParams({}, { replace: true })}>Clear filters</button>
        </form><p className="results-count" role="status">{matches.length} sample {matches.length === 1 ? 'tutor' : 'tutors'}</p>
        <section className="tutor-grid" aria-label="Tutor results">{matches.map(item => <article className="tutor-card" key={item.id}>
          <div className="card-heading"><Avatar person={item} size={60} /><div><h2>{item.name}</h2><p>{item.location}</p></div></div>
          <p className="card-role">{!kids && `${isKids(item) ? 'Kids' : 'Adults & business'} · `}{item.role}</p><p className="card-summary">{item.summary}</p><Tags items={item.interests} />
          <Link className="tutor-button secondary" to={profilePath(item.id)} aria-label={`Meet ${item.name}`}>Meet tutor</Link>
        </article>)}{!matches.length && <p className="empty">No tutors match these filters. Try changing one of your selections.</p>}</section>
      </>}
    </main><Footer />
  </div></div>;
}
