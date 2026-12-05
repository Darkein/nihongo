import { toHiragana, toRomaji } from 'wanakana'

export type Segment = { base: string; lecture?: string }

const FURIGANA = /\{([^|{}]+)\|([^|{}]+)\}/g

export function segments(s: string): Segment[] {
  const out: Segment[] = []
  let fin = 0
  for (const m of s.matchAll(FURIGANA)) {
    if (m.index > fin) out.push({ base: s.slice(fin, m.index) })
    out.push({ base: m[1], lecture: m[2] })
    fin = m.index + m[0].length
  }
  if (fin < s.length) out.push({ base: s.slice(fin) })
  return out
}

export const lecture = (s: string) => s.replace(FURIGANA, '$2')
// Les particules は et を, suivies d'une espace dans le contenu, se lisent « wa » et « o ».
const PARTICULE_WA = /(?<=\S)は(?=[\s\u3000、。？?]|$)/g
// Le kanji seul se lit mal en synthèse vocale ({人|じん} → « hito ») : on dicte la lecture du cours.
export const aDire = (s: string) => lecture(s).replace(PARTICULE_WA, 'わ')
export const romaji = (s: string) => toRomaji(aDire(s).replace(/を/g, 'お'))

const PONCTUATION = /[\s　。、．，,.?？!！…・「」]/g

// ー se lit comme la voyelle qui le précède : ミラー = みらあ, ce qu'on tape « miraa ».
export function allonger(s: string): string {
  let sortie = ''
  for (const c of s) {
    const voyelle = c === 'ー' ? toRomaji(sortie.slice(-1)).slice(-1) : ''
    sortie += 'aiueo'.includes(voyelle) && voyelle ? toHiragana(voyelle) : c
  }
  return sortie
}

// Le rōmaji Hepburn note la voyelle longue d'un macron (kōhī), certains d'un accent circonflexe.
const LONGUES: Record<string, string> = { ā: 'aa', ī: 'ii', ū: 'uu', ē: 'ee', ō: 'oo', â: 'aa', î: 'ii', û: 'uu', ê: 'ee', ô: 'oo' }
export const sansMacrons = (s: string) => s.replace(/[āīūēōâîûêô]/gi, (v) => LONGUES[v.toLowerCase()])

export function normaliser(s: string): string {
  return allonger(toHiragana(sansMacrons(lecture(s)), { convertLongVowelMark: false }))
    .replace(PONCTUATION, '')
    .replace(/ではありません/g, 'じゃありません')
    .toLowerCase()
}

export function normaliserRomaji(s: string): string {
  const kana = toHiragana(sansMacrons(s.toLowerCase()).replace(/dzu/g, 'zu'), { convertLongVowelMark: false })
  return toRomaji(allonger(kana)).replace(/[\s.]/g, '')
}

// On tape ce qu'on entend : les particules は et を s'acceptent aussi en « wa » (わ) et « o » (お).
const commeOnLEntend = (r: string) => aDire(r).replace(/を/g, 'お')

const enKana = (s: string) => toHiragana(s, { convertLongVowelMark: false }).replace(PONCTUATION, '')

// Pendant la saisie, ce qu'on tape comme on l'entend est réécrit comme la réponse l'écrit, tant que
// ce qui précède lui correspond : わ et お deviennent les particules は et を, « miraa » devient みらー.
export function corrigerSaisie(saisie: string, reponses: string[]): string {
  let meilleure = saisie
  let plusLoin = -1
  for (const r of reponses) {
    const ecrit = enKana(lecture(r))
    const dit = allonger(enKana(commeOnLEntend(r)))
    if (ecrit.length !== dit.length) continue
    let k = 0
    let sortie = ''
    let i = 0
    for (; i < saisie.length; i++) {
      const c = saisie[i]
      const h = enKana(c)
      if (h === '') {
        sortie += c
        continue
      }
      if (h.length !== 1 || k >= ecrit.length || (h !== ecrit[k] && h !== dit[k])) break
      sortie += h === dit[k] && h !== ecrit[k] ? ecrit[k] : c
      k++
    }
    if (k > plusLoin) {
      plusLoin = k
      meilleure = sortie + saisie.slice(i)
    }
  }
  return meilleure
}

export function estJuste(saisie: string, reponses: string[], attendu: 'kana' | 'romaji' = 'kana'): boolean {
  const n = attendu === 'romaji' ? normaliserRomaji : normaliser
  const s = n(saisie)
  return s !== '' && reponses.some((r) => n(r) === s || n(commeOnLEntend(r)) === s)
}
