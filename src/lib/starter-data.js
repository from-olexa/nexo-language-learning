import { createEntry } from './srs';

export function buildStarterData() {
  const data = [];
  const word = (hangul, meaning, pos, formality, notes, tags, children) => {
    const w = createEntry({ type: 'word', hangul, meaning, part_of_speech: pos, formality, notes, tags });
    data.push(w);
    (children || []).forEach(([sub, h, m, f]) => {
      data.push(createEntry({ type: 'child', subtype: sub, parent_id: w.id, hangul: h, meaning: m, formality: f || '' }));
    });
  };

  word('안녕하세요', 'hello', 'expression', 'polite', 'The standard polite greeting. Literally "are you at peace?"', ['greetings'], [
    ['phrase', '안녕', 'hi (casual)', 'casual'],
    ['phrase', '안녕히 가세요', 'goodbye (to person leaving)', 'polite'],
    ['phrase', '안녕히 계세요', 'goodbye (to person staying)', 'polite'],
    ['sentence', '안녕하세요, 저는 학생이에요', 'Hello, I am a student'],
  ]);
  word('감사합니다', 'thank you', 'expression', 'formal', 'Formal thanks. 감사 is a hanja-based word (感謝).', ['greetings'], [
    ['phrase', '고마워', 'thanks (casual)', 'casual'],
    ['phrase', '고맙습니다', 'thank you (formal, native Korean root)', 'formal'],
    ['sentence', '도와주셔서 감사합니다', 'Thank you for helping me'],
  ]);
  word('네', 'yes', 'interjection', 'polite', 'Also used as a filler/acknowledgment sound, like "uh-huh."', ['basics'], [
    ['phrase', '응', 'yeah (casual)', 'casual'],
    ['phrase', '네, 맞아요', 'yes, that\'s right', 'polite'],
    ['sentence', '네, 알겠습니다', 'Yes, I understand'],
  ]);
  word('아니요', 'no', 'interjection', 'polite', 'Polite "no." Casual form: 아니.', ['basics'], [
    ['phrase', '아니', 'no (casual)', 'casual'],
    ['sentence', '아니요, 괜찮아요', 'No, it\'s okay'],
  ]);
  word('저', 'I / me (humble)', 'pronoun', 'polite', 'Humble first person. Use in most situations. 나 is casual.', ['pronouns'], [
    ['phrase', '나', 'I / me (casual)', 'casual'],
    ['phrase', '저는', 'as for me (topic)', 'polite'],
    ['phrase', '저도', 'me too', 'polite'],
    ['sentence', '저는 한국어를 공부해요', 'I study Korean'],
  ]);
  word('하다', 'to do', 'verb', '', 'The most important verb. Attaches to nouns to make verb compounds (공부하다, 운동하다).', ['verbs', 'basics'], [
    ['phrase', '뭐 해요?', 'what are you doing? (polite)', 'polite'],
    ['phrase', '뭐 해?', 'what are you doing? (casual)', 'casual'],
    ['sentence', '지금 뭐 하고 있어요?', 'What are you doing right now?'],
    ['sentence', '숙제를 해야 해요', 'I have to do homework'],
    ['conjugation', '해요', 'polite present', 'polite'],
    ['conjugation', '해', 'casual present', 'casual'],
    ['conjugation', '했어요', 'polite past', 'polite'],
    ['conjugation', '해야 해요', 'must do (polite)', 'polite'],
  ]);
  word('가다', 'to go', 'verb', '', 'One of the first verbs to learn. Irregular in some forms.', ['verbs', 'basics'], [
    ['phrase', '같이 가요', 'let\'s go together (polite)', 'polite'],
    ['phrase', '같이 가', 'let\'s go together (casual)', 'casual'],
    ['phrase', '가고 싶어요', 'I want to go', 'polite'],
    ['sentence', '학교에 가요', 'I go to school'],
    ['sentence', '내일 서울에 가요', 'I\'m going to Seoul tomorrow'],
    ['conjugation', '가요', 'polite present', 'polite'],
    ['conjugation', '가', 'casual present', 'casual'],
    ['conjugation', '갔어요', 'polite past', 'polite'],
    ['conjugation', '갈 거예요', 'will go (polite)', 'polite'],
  ]);
  word('오다', 'to come', 'verb', '', 'Opposite of 가다. Also used in weather: 비가 오다 (rain comes).', ['verbs', 'basics'], [
    ['phrase', '이리 와', 'come here (casual)', 'casual'],
    ['phrase', '이리 오세요', 'please come here (polite)', 'polite'],
    ['sentence', '친구가 우리 집에 와요', 'My friend comes to our house'],
  ]);
  word('먹다', 'to eat', 'verb', '', 'Basic verb. Honorific form: 드시다 (used for elders).', ['verbs', 'food'], [
    ['phrase', '밥 먹었어요?', 'have you eaten? (polite)', 'polite'],
    ['phrase', '밥 먹었어?', 'have you eaten? (casual)', 'casual'],
    ['sentence', '아침을 안 먹었어요', 'I didn\'t eat breakfast'],
    ['sentence', '뭐 먹을까요?', 'What shall we eat?'],
    ['conjugation', '먹어요', 'polite present', 'polite'],
    ['conjugation', '먹어', 'casual present', 'casual'],
    ['conjugation', '먹었어요', 'polite past', 'polite'],
    ['conjugation', '먹을 거예요', 'will eat (polite)', 'polite'],
  ]);
  word('마시다', 'to drink', 'verb', '', '', ['verbs', 'food'], [
    ['phrase', '물 마시다', 'to drink water', ''],
    ['sentence', '커피를 마시고 싶어요', 'I want to drink coffee'],
  ]);
  word('보다', 'to see / to watch', 'verb', '', 'Also: to look at, to read (newspaper), to take (a test).', ['verbs', 'basics'], [
    ['phrase', '영화를 보다', 'to watch a movie', ''],
    ['sentence', '어제 드라마를 봤어요', 'I watched a drama yesterday'],
  ]);
  word('공부하다', 'to study', 'verb', '', '공부 (study, noun) + 하다 (to do). A 하다-verb compound.', ['verbs', 'school'], [
    ['phrase', '열심히 공부해요', 'I study hard (polite)', 'polite'],
    ['phrase', '공부해', 'study! (casual imperative)', 'casual'],
    ['sentence', '매일 한국어를 공부해요', 'I study Korean every day'],
  ]);
  word('사람', 'person / people', 'noun', '', 'Counter for people: 한 명, 두 명, etc.', ['nouns', 'basics'], [
    ['phrase', '좋은 사람', 'a good person', ''],
    ['sentence', '그 사람은 누구예요?', 'Who is that person?'],
  ]);
  word('물', 'water', 'noun', '', '', ['nouns', 'food'], [
    ['sentence', '물 주세요', 'Water, please'],
  ]);
  word('집', 'house / home', 'noun', '', '', ['nouns', 'places'], [
    ['phrase', '우리 집', 'our house / my house', ''],
    ['sentence', '집에 가고 싶어요', 'I want to go home'],
  ]);
  word('좋다', 'to be good / to like', 'adjective', '', 'Korean adjectives conjugate like verbs. 좋아요 is the polite present form.', ['adjectives', 'basics'], [
    ['phrase', '날씨가 좋아요', 'the weather is good (polite)', 'polite'],
    ['sentence', '이 노래가 좋아요', 'I like this song'],
    ['conjugation', '좋아요', 'polite present', 'polite'],
    ['conjugation', '좋아', 'casual present', 'casual'],
    ['conjugation', '좋았어요', 'polite past', 'polite'],
  ]);
  word('크다', 'to be big / large', 'adjective', '', '', ['adjectives'], [
    ['sentence', '이 방은 너무 커요', 'This room is too big'],
  ]);
  word('은/는', 'topic marker particle', 'particle', '', 'Marks the topic of the sentence. 은 after consonant, 는 after vowel. Compare with 이/가 (subject marker).', ['particles', 'grammar'], [
    ['sentence', '저는 학생이에요', 'As for me, I am a student'],
    ['sentence', '한국어는 재미있어요', 'Korean (as a topic) is fun'],
  ]);
  word('이/가', 'subject marker particle', 'particle', '', 'Marks the grammatical subject. 이 after consonant, 가 after vowel. Different nuance from 은/는.', ['particles', 'grammar'], [
    ['sentence', '비가 와요', 'It\'s raining (rain is coming)'],
    ['sentence', '누가 왔어요?', 'Who came?'],
  ]);
  word('을/를', 'object marker particle', 'particle', '', 'Marks the direct object. 을 after consonant, 를 after vowel. Often dropped in casual speech.', ['particles', 'grammar'], [
    ['sentence', '커피를 마셔요', 'I drink coffee'],
    ['sentence', '한국어를 배워요', 'I\'m learning Korean'],
  ]);

  return data;
}
