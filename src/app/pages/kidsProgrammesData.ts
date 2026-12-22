export const FOUNDING_OFFER_ACTIVE = true;
export const FOUNDING_OFFER_END_DATE = '31 March';

export const KIDS_PRICING = {
  paygPerLesson: 15,
  payInFullDiscountLabel: FOUNDING_OFFER_ACTIVE ? "Save 5%" : "Save 10%",
  tracks: {
    firstWords: {
      weeks: 12,
      perWeek: {
        3: { lessons: 36, months: 3, normal: { monthly: 160, payInFull: 432 }, founding: { monthly: 140, payInFull: 399 }, paygValue: 540 },
        2: { lessons: 24, months: 3, normal: { monthly: 110, payInFull: 297 }, founding: { monthly: 100, payInFull: 285 }, paygValue: 360 }
      }
    },
    speakUp: {
      weeks: 12,
      perWeek: {
        3: { lessons: 36, months: 3, normal: { monthly: 160, payInFull: 432 }, founding: { monthly: 140, payInFull: 399 }, paygValue: 540 },
        2: { lessons: 24, months: 3, normal: { monthly: 110, payInFull: 297 }, founding: { monthly: 100, payInFull: 285 }, paygValue: 360 }
      }
    },
    youngVoices: {
      weeks: 24,
      perWeek: {
        3: { lessons: 72, months: 6, normal: { monthly: 165, payInFull: 891 }, founding: { monthly: 150, payInFull: 855 }, paygValue: 1080 },
        2: { lessons: 48, months: 6, normal: { monthly: 115, payInFull: 621 }, founding: { monthly: 104, payInFull: 593 }, paygValue: 720 }
      }
    }
  }
};

export const tracks = [
  {
    "key": "firstWords",
    "name": "First Words",
    "age": "Ages 5–8",
    "profile": "knows only a few English words",
    "outcomes": [
      "Say hello and introduce themselves and their family",
      "Follow simple classroom instructions",
      "Ask for help (\"Can you say that again, please?\")",
      "Name everyday things at home and at school",
      "Retell a short picture story"
    ]
  },
  {
    "key": "speakUp",
    "name": "Speak Up",
    "age": "Ages 7–12",
    "profile": "understands English but goes quiet when it's time to speak",
    "outcomes": [
      "Hold a 3-minute conversation about everyday life",
      "Ask questions (who, what, where, why) and check what they didn't understand",
      "Talk about their own culture: a food, a festival, their family",
      "Tell a 1-minute story with a beginning, middle and end",
      "Join a classroom discussion with confidence"
    ]
  },
  {
    "key": "youngVoices",
    "name": "Young Voices",
    "age": "Ages 9–14",
    "profile": "chats comfortably and is ready to present and debate",
    "outcomes": [
      "Give a 3-minute talk on a topic they choose",
      "Share an opinion and explain why",
      "Argue one side of a simple debate",
      "Respond politely to a different point of view",
      "Interview a classmate and report back"
    ]
  }
] as const;

export const steps = [
  [
    "Free placement.",
    "A 25-minute chat with a tutor to hear where your child is today."
  ],
  [
    "Your child's plan.",
    "You get the outcomes we'll work towards, in writing."
  ],
  [
    "Lessons + reports.",
    "One-to-one lessons, with a progress report and audio clips every 2 weeks."
  ],
  [
    "Showcase.",
    "Your child presents in English, and you watch the before-and-after."
  ]
] as const;

export const questions = [
  ...(FOUNDING_OFFER_ACTIVE ? [[
    "What is the founding family rate?",
    `Our first 20 families pay a lower rate for their child's first programme. In return, you agree to let us share your child's before-and-after video and a short review from you. Your place is confirmed once your first payment is made. The rate ends on ${FOUNDING_OFFER_END_DATE} or when all 20 places are filled, whichever comes first. Your child's next programme is at the normal price.`
  ]] : []),
  [
    "How do I know which programme is right?",
    "Book the free placement. The tutor will recommend a programme and show you the outcomes for your child."
  ],
  [
    "How long is each lesson?",
    "25 minutes, one-to-one, online. Short enough to keep young learners focused."
  ],
  [
    "Why do you recommend 3 lessons a week?",
    "Children build speaking confidence through regular practice. Three a week is enough to reach all five outcomes in the programme time. Two a week works too, with three outcomes guaranteed."
  ],
  [
    "Can I pay monthly?",
    `Yes. Pay monthly, or pay in full and ${KIDS_PRICING.payInFullDiscountLabel.toLowerCase()}.`
  ],
  [
    "Can I cancel?",
    "Monthly plans can be cancelled any time before your next payment date. Pay-in-full plans have a 14-day happiness guarantee. After that, we refund unused lessons, with lessons already taken charged at the pay-as-you-go rate of $15. The outcome guarantee applies to children who complete the programme."
  ],
  [
    "Can we pause for travel, exams or Ramadan?",
    "Yes. You can pause once for up to 2 weeks without losing any lessons."
  ],
  [
    "What happens if my child misses a lesson?",
    "Reschedule with at least 12 hours' notice and the lesson isn't lost."
  ],
  [
    "Who are the tutors?",
    "Qualified English tutors trained in the Tall Bridge method, with experience teaching children online. You can meet them on our tutors page."
  ]
] as const;
