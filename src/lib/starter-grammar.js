import { createGrammarPattern } from './srs';

const RAW = [
  {
    pattern: '은/는',
    meaning: 'Topic particle — marks what the sentence is about',
    type: 'particle',
    level: 'beginner',
    notes: '은 after consonant, 는 after vowel. Contrasts with 이/가 (subject). 는 also marks contrast: "As for X…"',
    examples: [
      { korean: '저는 학생이에요', english: 'I am a student', targetText: '는' },
      { korean: '오늘은 날씨가 좋아요', english: 'Today, the weather is good', targetText: '는' },
    ],
  },
  {
    pattern: '이/가',
    meaning: 'Subject particle — marks the grammatical subject',
    type: 'particle',
    level: 'beginner',
    notes: '이 after consonant, 가 after vowel. Introduces new information; use for the first mention. 은/는 for known/contrasted topics.',
    examples: [
      { korean: '고양이가 귀여워요', english: 'The cat is cute', targetText: '가' },
      { korean: '비가 와요', english: 'It is raining', targetText: '가' },
    ],
  },
  {
    pattern: '을/를',
    meaning: 'Object particle — marks the direct object of the verb',
    type: 'particle',
    level: 'beginner',
    notes: '을 after consonant, 를 after vowel.',
    examples: [
      { korean: '밥을 먹어요', english: 'I eat rice', targetText: '을' },
      { korean: '한국어를 공부해요', english: 'I study Korean', targetText: '를' },
    ],
  },
  {
    pattern: '에',
    meaning: 'Location / time particle — at, in, on, to (destination or static location)',
    type: 'particle',
    level: 'beginner',
    notes: 'Used with 가다/오다/있다 for destination or static location. Also marks time: 세 시에 (at 3 o\'clock).',
    examples: [
      { korean: '학교에 가요', english: 'I go to school', targetText: '에' },
      { korean: '세 시에 만나요', english: "Let's meet at 3 o'clock", targetText: '에' },
    ],
  },
  {
    pattern: '에서',
    meaning: 'Action location particle — at, in, from (where the action happens)',
    type: 'particle',
    level: 'beginner',
    notes: 'Use 에서 where the action takes place. Use 에 for destination or static location with 있다.',
    examples: [
      { korean: '도서관에서 공부해요', english: 'I study at the library', targetText: '에서' },
      { korean: '집에서 요리해요', english: 'I cook at home', targetText: '에서' },
    ],
  },
  {
    pattern: '-아/어요',
    meaning: 'Polite present / future tense ending',
    type: 'sentence-ending',
    level: 'beginner',
    notes: '아요 when stem vowel is ㅏ or ㅗ; 어요 otherwise. 하다 → 해요. This is the standard polite speech level (해요체).',
    examples: [
      { korean: '저는 커피를 마셔요', english: 'I drink coffee', targetText: '마셔요' },
      { korean: '오늘 학교에 가요', english: 'I go to school today', targetText: '가요' },
    ],
  },
  {
    pattern: '-았/었어요',
    meaning: 'Polite past tense ending',
    type: 'tense',
    level: 'beginner',
    notes: '았어요 when stem vowel is ㅏ or ㅗ; 었어요 otherwise. 하다 → 했어요.',
    examples: [
      { korean: '어제 영화를 봤어요', english: 'I watched a movie yesterday', targetText: '봤어요' },
      { korean: '밥을 먹었어요', english: 'I ate rice', targetText: '먹었어요' },
    ],
  },
  {
    pattern: '-고',
    meaning: 'And / and then — connects two actions or states',
    type: 'connective',
    level: 'beginner',
    notes: 'Neutral connector with no tense in the first clause. Tense is expressed only on the final verb.',
    examples: [
      { korean: '밥을 먹고 공부해요', english: 'I eat and then study', targetText: '먹고' },
      { korean: '키가 크고 잘생겼어요', english: 'He is tall and handsome', targetText: '크고' },
    ],
  },
  {
    pattern: '-아/어서',
    meaning: 'Because / so / and then — causal or sequential connector',
    type: 'connective',
    level: 'beginner',
    notes: 'Cannot use past tense in the first clause. Sequential: do A then B. Causal: because of A, B happens.',
    examples: [
      { korean: '피곤해서 집에 갔어요', english: 'I was tired so I went home', targetText: '해서' },
      { korean: '일어나서 세수해요', english: 'I wake up and wash my face', targetText: '나서' },
    ],
  },
  {
    pattern: '-(으)면',
    meaning: 'If / when — conditional',
    type: 'connective',
    level: 'beginner',
    notes: '으면 after consonant stem, 면 after vowel stem or ㄹ.',
    examples: [
      { korean: '비가 오면 집에 있을 거예요', english: 'If it rains, I will stay home', targetText: '오면' },
      { korean: '시간이 있으면 같이 가요', english: "If you have time, let's go together", targetText: '있으면' },
    ],
  },
  {
    pattern: '-지만',
    meaning: 'But / however — concessive connector',
    type: 'connective',
    level: 'beginner',
    notes: 'Contrasts two clauses. Subject of both clauses is often the same.',
    examples: [
      { korean: '비싸지만 맛있어요', english: "It's expensive but delicious", targetText: '비싸지만' },
      { korean: '한국어는 어렵지만 재미있어요', english: 'Korean is hard but interesting', targetText: '어렵지만' },
    ],
  },
  {
    pattern: '-고 싶다',
    meaning: 'Want to — expressing desire to do something',
    type: 'expression',
    level: 'beginner',
    notes: 'Attach to verb stem. For third-person desires use -고 싶어하다. Polite present: -고 싶어요.',
    examples: [
      { korean: '한국에 가고 싶어요', english: 'I want to go to Korea', targetText: '가고 싶어요' },
      { korean: '물을 마시고 싶어요', english: 'I want to drink water', targetText: '마시고 싶어요' },
    ],
  },
  {
    pattern: '-고 있다',
    meaning: 'Currently doing — progressive aspect',
    type: 'aspect',
    level: 'beginner',
    notes: 'Polite: -고 있어요. Past progressive: -고 있었어요. Attach to verb stem.',
    examples: [
      { korean: '지금 밥을 먹고 있어요', english: 'I am eating right now', targetText: '먹고 있어요' },
      { korean: '한국어를 공부하고 있어요', english: 'I am studying Korean', targetText: '공부하고 있어요' },
    ],
  },
  {
    pattern: '-아/어야 하다',
    meaning: 'Must / have to — expressing obligation',
    type: 'expression',
    level: 'intermediate',
    notes: '-야 해요 is the natural spoken form. Also common: -아/어야 돼요.',
    examples: [
      { korean: '숙제를 해야 해요', english: 'I have to do my homework', targetText: '해야 해요' },
      { korean: '일찍 자야 해요', english: 'I must sleep early', targetText: '자야 해요' },
    ],
  },
  {
    pattern: '-(으)ㄹ 거예요',
    meaning: 'Will / going to — future intention or conjecture',
    type: 'tense',
    level: 'beginner',
    notes: '-(으)ㄹ 거예요 for intention; -(으)ㄹ 것 같아요 for conjecture. ㄹ 거예요 after vowel stem, 을 거예요 after consonant.',
    examples: [
      { korean: '내일 친구를 만날 거예요', english: 'I will meet a friend tomorrow', targetText: '만날 거예요' },
      { korean: '비가 올 거예요', english: 'It will probably rain', targetText: '올 거예요' },
    ],
  },
];

export function buildGrammarStarterData() {
  return RAW.map(r => createGrammarPattern(r));
}
