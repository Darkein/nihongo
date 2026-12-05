import { expect, test } from 'vitest'
import { aDire, corrigerSaisie, estJuste, lecture, romaji, segments } from '../src/content/text.ts'

test('le balisage furigana se découpe en segments', () => {
  expect(segments('ミラーさんは {会社員|かいしゃいん}です')).toEqual([
    { base: 'ミラーさんは ' },
    { base: '会社員', lecture: 'かいしゃいん' },
    { base: 'です' },
  ])
  expect(lecture('{山田|やまだ}さん')).toBe('やまださん')
  expect(romaji('{先生|せんせい}')).toBe('sensei')
})

test('la synthèse vocale dicte la lecture du cours et la particule は en « wa »', () => {
  expect(aDire('{人|じん}')).toBe('じん')
  expect(aDire('ミラーさんは {会社員|かいしゃいん}です')).toBe('ミラーさんわ かいしゃいんです')
  expect(aDire('はな')).toBe('はな')
})

test('une réponse en kana ignore espaces, ponctuation, katakana et furigana', () => {
  const reponses = ['ワットさんは イギリス{人|じん}です。']
  expect(estJuste('わっとさんはいぎりすじんです', reponses)).toBe(true)
  expect(estJuste('wattosanhaigirisujindesu', reponses)).toBe(true)
  expect(estJuste('わっとさんはどいつじんです', reponses)).toBe(false)
  expect(estJuste('', reponses)).toBe(false)
})

test('la voyelle longue des katakana se saisit avec un tiret', () => {
  expect(estJuste('mira-sanha kaishaindesu', ['ミラーさんは かいしゃいんです。'])).toBe(true)
})

test('では et じゃ sont équivalents dans la négation', () => {
  expect(estJuste('がくせいではありません', ['がくせいじゃ ありません'])).toBe(true)
})

test('une réponse en romaji accepte les variantes de transcription', () => {
  expect(estJuste('tsu', ['つ'], 'romaji')).toBe(true)
  expect(estJuste('tu', ['つ'], 'romaji')).toBe(true)
  expect(estJuste('dzu', ['づ'], 'romaji')).toBe(true)
  expect(estJuste('Sakana', ['さかな'], 'romaji')).toBe(true)
  expect(estJuste('su', ['つ'], 'romaji')).toBe(false)
})

test('le rōmaji lit la particule は « wa » sans toucher aux mots', () => {
  expect(romaji('わたしは がくせいです。')).toBe('watashiwa gakuseidesu.')
  expect(romaji('こんにちは')).toBe('konnichiwa')
  expect(romaji('はな')).toBe('hana')
})

test('les particules は et を peuvent se taper comme elles se prononcent', () => {
  const reponses = ['わたしは フランス{人|じん}です。']
  expect(estJuste('わたしわふらんすじんです', reponses)).toBe(true)
  expect(estJuste('watashiwa furansujindesu', reponses)).toBe(true)
  expect(estJuste('watashihafuransujindesu', reponses)).toBe(true)
  expect(estJuste('watashiwa furansujindesu', reponses, 'romaji')).toBe(true)
  expect(estJuste('ほんおよみます', ['ほんを よみます'])).toBe(true)
  expect(estJuste('わな', ['はな'])).toBe(false)
})

test('la saisie réécrit わ et お en particules は et を quand la réponse les attend', () => {
  const reponses = ['わたしは フランス{人|じん}です。']
  expect(corrigerSaisie('わたしわ', reponses)).toBe('わたしは')
  expect(corrigerSaisie('わたしわ ふらんすじんです', reponses)).toBe('わたしは ふらんすじんです')
  expect(corrigerSaisie('わ', reponses)).toBe('わ')
  expect(corrigerSaisie('あなたわ', reponses)).toBe('あなたわ')
  expect(corrigerSaisie('ほんお', ['ほんを よみます'])).toBe('ほんを')
  expect(corrigerSaisie('こんにちわ', ['こんにちは'])).toBe('こんにちは')
  expect(corrigerSaisie('わたし', ['わたしは がくせいです'])).toBe('わたし')
  expect(corrigerSaisie('w', reponses)).toBe('w')
})

test('la voyelle longue ー se tape aussi en doublant la voyelle', () => {
  expect(estJuste('miraasanwa kaishaindesu', ['ミラーさんは かいしゃいんです。'])).toBe(true)
  expect(estJuste('koohii', ['コーヒー'])).toBe(true)
  expect(estJuste('kyuu', ['キュー'])).toBe(true)
  expect(estJuste('koohi', ['コーヒー'])).toBe(false)
  expect(estJuste('kouhii', ['コーヒー'])).toBe(false)
  expect(corrigerSaisie('みらあさんわ', ['ミラーさんは かいしゃいんです。'])).toBe('みらーさんは')
  expect(corrigerSaisie('こおひい', ['コーヒー'])).toBe('こーひー')
  expect(corrigerSaisie('おかあさん', ['おかあさん'])).toBe('おかあさん')
})

test('la voyelle longue se note aussi avec un macron ou un circonflexe', () => {
  expect(estJuste('kōhī', ['コーヒー'])).toBe(true)
  expect(estJuste('kôhî', ['コーヒー'])).toBe(true)
  expect(estJuste('okāsan', ['おかあさん'])).toBe(true)
})

test('en rōmaji, la voyelle longue ー se lit en doublant la voyelle', () => {
  expect(estJuste('koohii', ['コーヒー'], 'romaji')).toBe(true)
  expect(estJuste('kōhī', ['コーヒー'], 'romaji')).toBe(true)
  expect(estJuste('kouhii', ['コーヒー'], 'romaji')).toBe(false)
  expect(estJuste('okaasan', ['おかあさん'], 'romaji')).toBe(true)
})
