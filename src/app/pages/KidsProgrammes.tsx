import { useState, type MouseEvent } from 'react';
import { Link } from 'react-router';
import { FOUNDING_OFFER_ACTIVE, FOUNDING_OFFER_END_DATE, KIDS_PRICING, questions, steps, tracks } from './kidsProgrammesData';
import '../styles/kids-programmes.css';

export function scrollToKidsSection(event: MouseEvent<HTMLAnchorElement>) {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const target = document.getElementById(event.currentTarget.hash.slice(1));
  if (!target) return;
  event.preventDefault();
  window.history.pushState(window.history.state, '', event.currentTarget.hash);
  target.focus({ preventScroll: true });
  target.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
}

const dollars = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });

const included = [
  'Free placement + written plan for your child',
  'Clear outcomes, guaranteed',
  'Progress report every 2 weeks, with audio clips of your child speaking',
  'Daily 10-minute practice tasks on WhatsApp',
  'Final showcase + before-and-after video (3 a week)',
];

function placementHref(track: string, frequency: number) {
  const message = `Hi Tall Bridge! I'd like a free placement for my child. I'm interested in ${track}, ${frequency} lessons a week. My child's age is: `;
  return `https://wa.me/2348164591710?text=${encodeURIComponent(message)}`;
}

export default function KidsProgrammes() {
  const [frequency, setFrequency] = useState<2 | 3>(3);
  const [payment, setPayment] = useState<'monthly' | 'payInFull'>('monthly');
  const full = payment === 'payInFull';
  const placementLabel = 'Book free placement';

  return <div className="kids-width kids-programmes-content" lang="en" dir="ltr" translate="no">
    <section id="kids-programmes" className="kids-programmes" tabIndex={-1} aria-labelledby="kids-programmes-title">
      <p className="kids-label">{'Programmes'}</p>
      <h2 id="kids-programmes-title">{'Where is your child now?'}</h2>
      <p className="kids-programmes-intro">{'Pick the card that sounds like your child. Each programme ends with things they can actually do, and we guarantee it.'}</p>
      {FOUNDING_OFFER_ACTIVE && <aside className="programme-founding">
        <span>Founding families</span>
        <p><strong>Founding family rate for our first 20 families,</strong> in return for sharing your child's before-and-after video. Ends {FOUNDING_OFFER_END_DATE} or when all 20 places are filled.</p>
      </aside>}
      <div className="programme-options">
        <div role="group" aria-label={'Lessons per week'}>
          <span>{'Lessons per week'}</span>
          <div className="programme-pills">
            <button type="button" aria-pressed={frequency === 2} onClick={() => setFrequency(2)}>{'2 a week'}</button>
            <button type="button" aria-pressed={frequency === 3} onClick={() => setFrequency(3)}>{'3 a week'} <small>{'Recommended'}</small></button>
          </div>
        </div>
        <div role="group" aria-label={'Payment'}>
          <span>{'Payment'}</span>
          <div className="programme-pills">
            <button type="button" aria-pressed={!full} onClick={() => setPayment('monthly')}>{'Monthly'}</button>
            <button type="button" aria-pressed={full} onClick={() => setPayment('payInFull')}>{'Pay in full'} <small>{KIDS_PRICING.payInFullDiscountLabel}</small></button>
          </div>
        </div>
      </div>
      <div className="programme-cards">
        {tracks.map(track => {
          const plan = KIDS_PRICING.tracks[track.key];
          const price = plan.perWeek[frequency];
          return <article key={track.key} className={`programme-card programme-${track.key}`}>
            <div className="programme-band">
              <p>{track.name}{track.key === 'speakUp' && ' · Most chosen'}</p>
              <span>{track.age}</span>
            </div>
            <header className="programme-situation">
              <p>Your child…</p>
              <h3>{track.profile}</h3>
            </header>
            <ul className="programme-facts">
              <li>{plan.weeks} weeks</li>
              <li>{price.lessons} lessons</li>
              <li>25-min 1-to-1</li>
            </ul>
            <div className="programme-price" aria-live="polite" aria-atomic="true">
              <div className="programme-price-value">
                <strong>{dollars.format((FOUNDING_OFFER_ACTIVE ? price.founding : price.normal)[payment])}</strong>
                {!full && <span>/month</span>}
                {FOUNDING_OFFER_ACTIVE && <s aria-label={`Standard price ${dollars.format(price.normal[payment])}`}>{dollars.format(price.normal[payment])}</s>}
              </div>
              <p>{full ? `one payment · ${price.lessons} lessons` : `for ${price.months} months${track.key === 'youngVoices' ? ' + club' : ''}`}
                {FOUNDING_OFFER_ACTIVE && <> · <b>Founding family rate</b></>}
              </p>
            </div>
            <a className="kids-button programme-book" href={placementHref(track.name, frequency)}>{placementLabel}</a>
            <h4>{`In ${plan.weeks} weeks, your child will be able to:`}</h4>
            <ol className="programme-outcomes">
              {track.outcomes.map((outcome, index) => {
                const guaranteed = frequency === 3 || index < 3;
                return <li className={guaranteed ? undefined : 'programme-working'} key={outcome}>
                  <span aria-hidden="true">{guaranteed ? '✓' : ''}</span>
                  <div>{outcome}{!guaranteed && <small>{'Working towards'}</small>}</div>
                </li>;
              })}
            </ol>
            <p className="programme-guaranteed">✓ {frequency === 3
              ? 'All 5 outcomes guaranteed · Final showcase + before-and-after video'
              : 'First 3 outcomes guaranteed · Choose 3 a week for all 5 + showcase'}</p>
          </article>;
        })}
      </div>
      <p className="programme-placement">
        Not sure which fits? <a className="programme-text-link" href={placementHref('a programme you recommend', frequency)}>Book a free 25-minute placement</a> and leave with a written plan for your child.
      </p>
    </section>

    <section id="kids-included" tabIndex={-1} aria-labelledby="kids-included-title">
      <h2 id="kids-included-title">{'Programme or pay as you go?'}</h2>
      <p className="kids-programmes-intro">{'Both use the same tutors. A programme gives your child a plan, a goal and proof of progress.'}</p>
      <div className="programme-comparison" role="table" aria-labelledby="kids-included-title">
        <div className="programme-comparison-head" role="row">
          <span role="columnheader" aria-label={'Feature'}></span>
          <span role="columnheader">{'Programme'}</span>
          <span role="columnheader">{'Pay as you go'}</span>
        </div>
        {[...included.map(feature => [feature, '✓', '—']),
          ["Who decides what's taught", "We follow your child's plan", 'You choose the topics'],
          ['Price per 25-minute lesson', FOUNDING_OFFER_ACTIVE ? 'from $11' : 'from $12', dollars.format(KIDS_PRICING.paygPerLesson)],
        ].map(([feature, programme, payg]) => <div role="row" key={feature}>
          <strong role="rowheader">{feature}</strong>
          <span role="cell" aria-label={programme === '✓' ? 'Included' : undefined}>{programme}</span>
          <span role="cell" aria-label={payg === '—' ? 'Not included' : undefined}>{payg}</span>
        </div>)}
      </div>
      <div className="programme-single">
        <h3>{'Prefer to choose your own lessons?'}</h3>
        <p>Book single 25-minute lessons for{' '} <strong>${KIDS_PRICING.paygPerLesson} each.</strong> {"You tell the tutor what to cover, whether that's your child's school curriculum, homework or a topic they love."}</p>
        <Link className="programme-text-link" to="/kids/tutors">{'Book a single lesson'} →</Link>
      </div>
    </section>

    <section className="programme-promise" aria-labelledby="kids-promise-title">
      <h2 id="kids-promise-title">{'Our promise to you'}</h2>
      <p>{"If your child attends at least 90% of their lessons and completes their weekly practice, and doesn't reach the outcomes in their plan by the final assessment,"} <strong>{"we'll keep teaching for up to 4 more weeks, free"}</strong>{', until they do.'}</p>
      <small>{'Plus a 14-day happiness guarantee: not happy in the first two weeks? Full refund.'}</small>
    </section>

    <section aria-labelledby="kids-programme-steps">
      <h2 id="kids-programme-steps">{'How it works'}</h2>
      <ol className="programme-steps">
        {steps.map(([title, body], index) => <li key={title}>
          <span aria-hidden="true">{index + 1}</span>
          <strong>{title}</strong>
          <p>{body}</p>
        </li>)}
      </ol>
    </section>

    <section aria-labelledby="kids-programme-faq">
      <h2 id="kids-programme-faq">{'Questions parents ask'}</h2>
      <div className="programme-faq">
        {questions.map(([question, answer]) => <details key={question}>
          <summary>{question}</summary>
          <p>{answer}</p>
        </details>)}
      </div>
    </section>
  </div>;
}
