// The scripted sample session. Every number here is made up for the demo; no
// recognition model runs in this repository.

// facial, voice, text: happy, sad, surprised, angry, disgusted, fearful, neutral, attention.
// therapist: openness, conscientiousness, extraversion, agreeableness, neuroticism.

/** Scores before the first line. */
export const START = {
  facial: [12, 30, 8, 10, 4, 14, 62, 18],
  voice: [10, 34, 6, 12, 3, 18, 58, 20],
  text: [10, 25, 5, 8, 3, 10, 70, 18],
  therapist: [50, 50, 40, 55, 10],
};

/** The patient's lines carry new scores; the therapist's lines only answer. */
export const LINES = [
  {
    speaker: 'Malcolm',
    words:
      'Hi, Helen. I’ve been feeling a bit overwhelmed, to be honest. Work has been really stressful, and I feel like I can’t keep up with everything.',
    facial: [8, 66, 10, 22, 5, 28, 40, 20],
    voice: [6, 72, 8, 26, 4, 34, 34, 22],
    text: [5, 78, 6, 20, 5, 30, 28, 22],
    therapist: [70, 30, 25, 74, 8],
  },
  {
    speaker: 'HelenAI',
    words:
      'I’m sorry to hear that you’re feeling this way. Can you tell me more about what’s been particularly overwhelming at work?',
  },
  {
    speaker: 'Malcolm',
    words:
      'It’s just the sheer volume of tasks. I have deadlines piling up, and my manager keeps adding more projects. I feel like I’m constantly behind and can’t catch up.',
    facial: [5, 70, 12, 52, 14, 36, 24, 23],
    voice: [4, 62, 14, 66, 12, 40, 20, 26],
    text: [3, 74, 8, 58, 16, 44, 16, 25],
    therapist: [62, 44, 18, 85, 6],
  },
  {
    speaker: 'HelenAI',
    words:
      'That sounds incredibly stressful. When you feel behind like that, what goes through your mind?',
  },
  {
    speaker: 'Malcolm',
    words:
      'That I’ll let everyone down. I lie awake at night going through the list again and again.',
    facial: [4, 82, 10, 20, 6, 60, 18, 22],
    voice: [3, 76, 12, 16, 5, 68, 20, 23],
    text: [2, 80, 6, 14, 6, 72, 12, 22],
    therapist: [58, 36, 12, 92, 5],
  },
  {
    speaker: 'HelenAI',
    words:
      'That is a heavy thing to carry at night. Is there one task on the list that would bring some relief if it were done or moved?',
  },
  {
    speaker: 'Malcolm',
    words:
      'Probably the quarterly report. I could ask to move it by a week. I hadn’t really thought of asking.',
    facial: [28, 40, 52, 8, 3, 26, 46, 30],
    voice: [24, 44, 46, 10, 3, 30, 50, 28],
    text: [30, 34, 48, 6, 2, 24, 44, 32],
    therapist: [80, 58, 34, 72, 6],
  },
  {
    speaker: 'HelenAI',
    words:
      'Asking is a good first step. How does it feel to imagine that conversation with your manager?',
  },
  {
    speaker: 'Malcolm',
    words: 'A little scary, but lighter. I think I can do it tomorrow morning.',
    facial: [56, 20, 14, 5, 2, 22, 48, 27],
    voice: [50, 24, 12, 6, 2, 28, 52, 26],
    text: [58, 18, 10, 4, 2, 32, 40, 29],
    therapist: [74, 52, 60, 68, 6],
  },
];
