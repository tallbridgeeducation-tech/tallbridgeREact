import { useEffect, useMemo, useRef, useState } from 'react';
import type { Tutor } from '../data/tutor';

const dayKey = (date: Date, zone: string) => new Intl.DateTimeFormat('sv-SE', {
  timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit',
}).format(date);
const format = (date: Date, zone: string) => new Intl.DateTimeFormat('en', {
  timeZone: zone, weekday: 'short', month: 'short', day: 'numeric',
  hour: 'numeric', minute: '2-digit', timeZoneName: 'short',
}).format(date);

// Illustrative availability from the new design, never a production reservation.
export function upcomingSlots(person: Tutor, now = new Date()) {
  const slots: Date[] = [];
  const day = new Date(now);
  day.setUTCHours(0, 0, 0, 0);
  for (let offset = 0; offset < 90; offset++) {
    for (const hour of person.hours) {
      const slot = new Date(day); slot.setUTCHours(hour);
      const weekday = new Intl.DateTimeFormat('en', { timeZone: person.zone, weekday: 'short' }).format(slot);
      if (slot.getTime() > now.getTime() + 30 * 60_000 && person.days.includes(['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(weekday))) slots.push(slot);
    }
    day.setUTCDate(day.getUTCDate() + 1);
  }
  return slots;
}

export default function TrialBooking({ tutor }: { tutor: Tutor }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const [zone, setZone] = useState(() => Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC');
  const [selectedDay, setSelectedDay] = useState('');
  const [selected, setSelected] = useState('');
  const [step, setStep] = useState<'choose' | 'review' | 'done'>('choose');
  const [saved, setSaved] = useState(false);
  const [month, setMonth] = useState(() => { const now = new Date(); return new Date(Date.UTC(now.getFullYear(), now.getMonth(), 1)); });
  const slots = useMemo(() => upcomingSlots(tutor), [tutor]);
  const availableDays = new Set(slots.map(slot => dayKey(slot, zone)));
  const matching = slots.filter(slot => dayKey(slot, zone) === selectedDay);
  const zones = [...new Set([zone, 'Africa/Lagos', 'Europe/London', 'America/New_York', 'America/Toronto', 'Asia/Singapore', 'Asia/Hong_Kong', 'UTC'])];
  const offset = (month.getUTCDay() + 6) % 7;
  const totalDays = new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth() + 1, 0)).getUTCDate();
  const minMonth = slots[0] ? dayKey(slots[0], zone).slice(0, 7) : '';
  const maxMonth = slots.at(-1) ? dayKey(slots.at(-1)!, zone).slice(0, 7) : '';
  const currentMonth = month.toISOString().slice(0, 7);
  useEffect(() => () => dialog.current?.close(), []);
  function confirm() {
    const startsAt = new Date(selected);
    try {
      localStorage.setItem(`tall-bridge-trial:${tutor.id}`, JSON.stringify({
        tutorId: tutor.id, startsAt: startsAt.toISOString(),
        endsAt: new Date(startsAt.getTime() + 25 * 60_000).toISOString(),
        learnerTimeZone: zone, tutorTimeZone: tutor.zone, status: 'demo',
      }));
      setSaved(true);
    } catch { setSaved(false); }
    setStep('done');
  }
  return <>
    <section className="panel booking"><h2>Book a trial class</h2><p>25 minutes · One-time fee</p>
      <p className="trial-price"><strong>US$10</strong> <span>Sample price</span></p>
      <p className="muted">Preview availability. No charge or tutor notification.</p>
      <button ref={trigger} className="tutor-button" onClick={() => { setStep('choose'); dialog.current?.showModal(); }}>Book a session</button>
    </section>
    <dialog ref={dialog} className="schedule-dialog" aria-labelledby="schedule-title" onClose={() => trigger.current?.focus()}>
      <button className="dialog-close" aria-label="Close booking" onClick={() => dialog.current?.close()}>×</button>
      <h2 id="schedule-title">{step === 'choose' ? `Find a time with ${tutor.name.split(' ')[0]}` : step === 'review' ? 'Review your trial' : 'Demo booking complete'}</h2>
      {step === 'choose' && <>
        <p className="muted">25-minute trial · US$10 sample fee</p>
        <label className="zone-label">Your time zone<select value={zone} onChange={event => { setZone(event.target.value); setSelected(''); setSelectedDay(''); }}>{zones.map(value => <option key={value}>{value}</option>)}</select></label>
        <div className="schedule-layout"><section aria-label="Choose a date">
          <div className="calendar-nav"><button aria-label="Previous month" disabled={currentMonth <= minMonth} onClick={() => setMonth(new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth() - 1, 1)))}>‹</button>
            <h3 aria-live="polite">{new Intl.DateTimeFormat('en', { timeZone: 'UTC', month: 'long', year: 'numeric' }).format(month)}</h3>
            <button aria-label="Next month" disabled={currentMonth >= maxMonth} onClick={() => setMonth(new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth() + 1, 1)))}>›</button></div>
          <div className="calendar-weekdays" aria-hidden="true">{['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(day => <span key={day}>{day}</span>)}</div>
          <div className="calendar-days">{Array.from({ length: offset }, (_, index) => <span key={`blank-${index}`} />)}
            {Array.from({ length: totalDays }, (_, index) => {
              const date = new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth(), index + 1));
              const key = date.toISOString().slice(0, 10);
              return <button key={key} aria-label={key} aria-pressed={selectedDay === key} disabled={!availableDays.has(key)} onClick={() => { setSelectedDay(key); setSelected(''); }}>{index + 1}</button>;
            })}</div>
        </section><section className="time-panel" aria-label="Session time">
          <h3>{selectedDay || 'Choose an available date'}</h3>
          <div className="slots">{matching.map(slot => <label key={slot.toISOString()}><input type="radio" name="trial-time" checked={selected === slot.toISOString()} onChange={() => setSelected(slot.toISOString())} /><span>{new Intl.DateTimeFormat('en', { timeZone: zone, hour: 'numeric', minute: '2-digit' }).format(slot)}</span></label>)}</div>
          <button className="tutor-button" disabled={!selected} onClick={() => setStep('review')}>Review trial booking</button>
        </section></div>
      </>}
      {step === 'review' && <div className="booking-review"><dl><dt>Tutor</dt><dd>{tutor.name}</dd><dt>Your time</dt><dd>{format(new Date(selected), zone)}</dd><dt>Tutor time</dt><dd>{format(new Date(selected), tutor.zone)}</dd><dt>Duration</dt><dd>25 minutes</dd><dt>Sample fee</dt><dd>US$10</dd></dl>
        <p>Preview only. No payment will be taken and the tutor will not be notified.</p>
        <button className="tutor-button" onClick={confirm}>Confirm demo booking</button><button className="text-button" onClick={() => setStep('choose')}>Change time</button>
      </div>}
      {step === 'done' && <><p role="status">{saved ? 'Saved in this browser.' : 'Completed for this session.'} No payment was taken or notification sent.</p><button className="tutor-button" onClick={() => dialog.current?.close()}>Done</button></>}
    </dialog>
  </>;
}
