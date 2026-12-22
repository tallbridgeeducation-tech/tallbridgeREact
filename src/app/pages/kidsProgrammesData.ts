export const KIDS_PRICING = {
  paygPerLesson: 15,
  tracks: {
    firstWords: {
      weeks: 12,
      perWeek: {
        3: { lessons: 36, monthly: 160, months: 3, payInFull: 432, paygValue: 540 },
        2: { lessons: 24, monthly: 110, months: 3, payInFull: 297, paygValue: 360 }
      }
    },
    speakUp: {
      weeks: 12,
      perWeek: {
        3: { lessons: 36, monthly: 160, months: 3, payInFull: 432, paygValue: 540 },
        2: { lessons: 24, monthly: 110, months: 3, payInFull: 297, paygValue: 360 }
      }
    },
    youngVoices: {
      weeks: 24,
      perWeek: {
        3: { lessons: 72, monthly: 165, months: 6, payInFull: 891, paygValue: 1080 },
        2: { lessons: 48, monthly: 115, months: 6, payInFull: 621, paygValue: 720 }
      }
    }
  }
};

export const tracks = [
  {
    "key": "firstWords",
    "name": "First Words",
    "age": "Ages 5–8 · Beginner (Pre-A1)",
    "profile": "knows only a few English words.",
    "length": "12 weeks · 25-minute one-to-one lessons",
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
    "age": "Ages 7–12 · Elementary (A1)",
    "profile": "understands some English but goes quiet when it's time to speak.",
    "length": "12 weeks · 25-minute one-to-one lessons",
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
    "age": "Ages 9–14 · Confident (A2)",
    "profile": "chats comfortably and is ready to present and debate.",
    "length": "24 weeks · one-to-one lessons + a small-group Speak & Debate Club every other week",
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
    "Yes. Pay monthly, or pay in full and save 10%."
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
