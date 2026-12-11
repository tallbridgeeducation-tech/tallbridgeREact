import type { Tutor } from './tutor';
// Illustrative profiles and schedules for the directory preview.
export const tutors: Tutor[] = [
  {
    id: 'maya', name: 'Maya Bennett', location: 'London, UK', zone: 'Europe/London',
    role: 'Education & language learning', industries: ['Education', 'Creative & Media'],
    interests: ['Books', 'Travel', 'Culture'],
    summary: 'Build confidence with supportive feedback and conversations you can take into everyday life.',
    bio: 'I like to start with something you’re curious about, then use it to practise the English you want to use outside class. We can work on pronunciation, vocabulary or simply finding the confidence to keep a conversation going.',
    lessons: ['Everyday conversations', 'Pronunciation and rhythm', 'Speaking with confidence'],
    hours: [9, 14, 17], days: [1, 2, 4, 6],
  },
  {
    id: 'sofia', name: 'Sofia Rivera', location: 'Barcelona, Spain', zone: 'Europe/Madrid',
    role: 'Creative & media English', industries: ['Creative & Media', 'Hospitality'],
    interests: ['Food', 'Film', 'Travel'],
    summary: 'Talk through everyday situations, from sharing a story to meeting new people abroad.',
    bio: 'I build lessons around practical scenes such as introducing yourself, talking about your work or catching up with a friend. We’ll practise a few phrases, try them in conversation and revisit the tricky parts together.',
    lessons: ['Travel and social English', 'Storytelling', 'Vocabulary for creative work'],
    hours: [10, 13, 16], days: [1, 3, 5, 6],
  },
  {
    id: 'daniel', name: 'Daniel Okoro', location: 'Lagos, Nigeria', zone: 'Africa/Lagos',
    role: 'Technology & business English', industries: ['Technology', 'Business & Finance'],
    interests: ['Technology', 'Sports', 'Travel'],
    summary: 'Practise the English you need to contribute in meetings and explain your ideas clearly.',
    bio: 'Bring an upcoming meeting, presentation or interview and we can practise it together. I use role-play and short feedback rounds to help you find words that sound natural and feel comfortable to use.',
    lessons: ['Meetings and presentations', 'Interview practice', 'Explaining technical ideas'],
    hours: [8, 12, 18], days: [1, 2, 4, 5],
  },
  {
    id: 'alex', name: 'Alex Morgan', location: 'Toronto, Canada', zone: 'America/Toronto',
    role: 'Technology & creative communication', industries: ['Technology', 'Creative & Media'],
    interests: ['Film', 'Technology', 'Books'],
    summary: 'Get more comfortable explaining what you do and asking questions in English.',
    bio: 'My lessons use short conversations to practise real tasks, such as walking someone through a project, asking for clarification or sharing an opinion. We’ll find a pace that gives you time to think and speak.',
    lessons: ['Project conversations', 'Listening and clarification', 'Everyday vocabulary'],
    hours: [14, 18, 22], days: [2, 3, 5, 0],
  },
  {
    id: 'marcus', name: 'Marcus Lee', location: 'Singapore', zone: 'Asia/Singapore',
    role: 'Business & workplace communication', industries: ['Business & Finance', 'Hospitality'],
    interests: ['Food', 'Sports', 'Culture'],
    summary: 'Rehearse client conversations, presentations and the informal chats that happen around them.',
    bio: 'I like to use short role-plays built around the conversations you actually have at work. We’ll practise your message, then work on pace, phrasing and the follow-up questions you might hear.',
    lessons: ['Client conversations', 'Presenting ideas clearly', 'Workplace small talk'],
    hours: [3, 7, 11], days: [1, 3, 4, 6],
  },
];
