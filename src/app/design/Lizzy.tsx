import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router';
import { supportHref } from '../components/Footer';

type Message = { speaker: 'Lizzy' | 'You'; text: string; to?: string; label?: string };
const words = [
  ['curious', 'wanting to know or learn more', 'I was curious about how birds find their way home.'],
  ['brave', 'ready to try something even if it feels scary', 'It was brave of me to ask a question in class.'],
  ['giggle', 'to laugh quietly or in little bursts', 'The puppet made us giggle.'],
  ['wonder', 'to think about something because you want to know more', 'I wonder what will happen next in the story.'],
  ['cheerful', 'noticeably happy and positive', 'My friend gave me a cheerful wave.'],
  ['patient', 'able to wait or keep trying calmly', 'I was patient while my friend found the right word.'],
  ['imagine', 'to picture something in your mind', 'Imagine a lizard who can talk!'],
];
function reply(input: string): Omit<Message, 'speaker'> {
  const text = input.trim().toLowerCase();
  const word = text.match(/^(?:define |meaning of |what does )([a-z]{2,30})(?: mean)?[?.!]?$/)?.[1];
  if (word) {
    const entry = words.find(item => item[0] === word);
    return { text: entry ? `${entry[0]}: ${entry[1]}. Example: ${entry[2]}` : 'Try “meaning of curious” or “meaning of brave” from my practice list.' };
  }
  if (/word of the day|daily word/.test(text)) {
    const entry = words[Math.floor(Date.now() / 86_400_000) % words.length];
    return { text: `Today’s word is ${entry[0]}. It means ${entry[1]}. ${entry[2]}` };
  }
  if (/reschedul|cancel|refund|payment.*(?:fail|problem|twice)|support|contact|human/.test(text)) return { text: 'The Tall Bridge team can help with accounts, payment concerns and lesson enquiries. Use the support links below.' };
  if (/log ?in|sign ?up|account|password/.test(text)) return { text: 'Use your Tall Bridge account to sign in. Password recovery is available on the login screen.', to: '/auth?mode=login', label: 'Open login' };
  if (/esl|teach online|course|certificate/.test(text)) return { text: 'Explore the professional training courses and enrol through the existing Tall Bridge checkout.', to: '/courses', label: 'Browse courses' };
  if (/business|team|customer support|corporate/.test(text)) return { text: 'Explore customer support English and group coaching for teams.', to: '/business', label: 'Explore team training' };
  if (/book|trial|calendar|price|cost|time zone/.test(text)) return { text: 'Choose a sample tutor to explore a 25-minute trial calendar. Tutor bookings are a preview: no charge or notification is sent. Course payments still use the existing checkout.', to: '/tutors', label: 'Browse tutors' };
  if (/kids|child|reading|phonics/.test(text)) return { text: 'Tall Bridge Kids has practice for reading, writing, speaking, listening and school English.', to: '/kids', label: 'Explore Kids' };
  if (/tutor|teacher/.test(text)) return { text: 'Read tutor profiles and see their teaching interests before exploring a session.', to: '/tutors', label: 'Explore tutors' };
  if (/dashboard|progress|classin|classroom/.test(text)) return { text: 'Open your existing student dashboard to see your course access. Contact the team for lesson or classroom enquiries.', to: '/dashboard', label: 'Open dashboard' };
  if (/sad|tired|hard|upset|bad day/.test(text)) return { text: 'That sounds like a difficult day. To practise describing it, try “I felt ___ because ___.”' };
  if (/today|yesterday|happy|excited|i went|i played|i saw|i had/.test(text)) return { text: 'Let’s add one detail. Where did it happen, or how did you feel? Try answering in a full sentence.' };
  if (/practice|practise|^hi[!. ]*$|hello|how are you/.test(text)) return { text: 'Tell me one thing you did today. You can start with “Today I…”' };
  return { text: 'Could you tell me a little more? I can help with tutors, kids’ English, courses and account questions. The support team can help with anything else.' };
}

export default function Lizzy() {
  const dialog = useRef<HTMLDialogElement>(null);
  const log = useRef<HTMLDivElement>(null);
  const launcher = useRef<HTMLButtonElement>(null);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<Message[]>([{ speaker: 'Lizzy', text: 'Hi, I’m Lizzy, your English buddy! How’s your day going?' }]);
  const { pathname } = useLocation();
  useEffect(() => { dialog.current?.close(); }, [pathname]);
  useEffect(() => { if (log.current) log.current.scrollTop = log.current.scrollHeight; }, [messages]);
  return <div className="tb-design"><div className="lizzy-widget">
    <button ref={launcher} className="lizzy-launch" aria-label="Chat with Lizzy" aria-haspopup="dialog" onClick={() => dialog.current?.showModal()}><img src="/media/lizzy.webp" width="80" height="80" alt="" /></button>
    <dialog ref={dialog} className="lizzy-dialog" aria-labelledby="lizzy-title" onClose={() => launcher.current?.focus()}>
      <header className="lizzy-header"><img src="/media/lizzy.webp" width="34" height="40" alt="" /><h2 id="lizzy-title">Chat with Lizzy</h2><button aria-label="Close Lizzy chat" onClick={() => dialog.current?.close()}>×</button></header>
      <div ref={log} className="lizzy-log" role="log" aria-label="Chat messages" aria-live="polite">{messages.map((message, index) => <p className={message.speaker === 'Lizzy' ? 'lizzy-reply' : 'lizzy-user'} key={index}><strong>{message.speaker}</strong>{message.text}{message.to && <> <Link to={message.to}>{message.label}</Link></>}</p>)}</div>
      <form className="lizzy-form" onSubmit={event => {
        event.preventDefault(); const value = input.trim(); if (!value) return;
        setMessages(current => [...current, { speaker: 'You', text: value }, { speaker: 'Lizzy', ...reply(value) }]); setInput('');
      }}><label className="lizzy-sr-only" htmlFor="lizzy-message">Message Lizzy</label><input id="lizzy-message" value={input} onChange={event => setInput(event.target.value)} placeholder="Type your question" maxLength={220} required /><button type="submit">Send</button></form>
      <p className="lizzy-note">Scripted answers and English practice.</p><div className="lizzy-prompts"><a className="lizzy-support" href={supportHref}>Get support on WhatsApp</a><a className="lizzy-support" href="https://u.wechat.com/kOFqnC5POulkkILJzpvz464?s=4">Get support on WeChat</a></div>
    </dialog>
  </div></div>;
}
