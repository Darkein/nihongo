<script setup lang="ts">
import HanziWriter from 'hanzi-writer'
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { toRomaji } from 'wanakana'
import Barre from './Barre.vue'

// `libre` : pas de barre d'exercice, le parent enchaîne. `contour` : opacité du modèle, de 0 à 1.
const props = withDefaults(defineProps<{ kana: string; rappel?: boolean; libre?: boolean; contour?: number }>(), { contour: 1 })
const emit = defineEmits<{ fini: [juste: boolean, erreurs: number] }>()

const MAX_ERREURS = 2
const PADDING = 16
const cible = ref<HTMLDivElement>()
const erreurs = ref<number>()
let writer: HanziWriter | undefined

// Mode facile (modèle plein, première rencontre) : numéro et sens de chaque trait par-dessus le modèle.
const guide = computed(() => !props.rappel && props.contour >= 1)
const taille = ref(0)
const reperes = ref<{ chemin: string; x: number; y: number }[]>([])
const faits = ref(0)
const anime = ref(false)

// Médianes (repère hanzi-writer, y vers le haut) → coordonnées de l'écran.
function placer(medianes: number[][][], cote: number) {
  const { x, y, scale } = HanziWriter.getScalingTransform(cote, cote, PADDING)
  const ecran = ([px, py]: number[]) => [x + px * scale, cote - y - py * scale]
  reperes.value = medianes.map((m) => {
    const points = m.map(ecran)
    const [x0, y0] = points[0]
    const [x1, y1] = points[Math.min(2, points.length - 1)]
    const d = Math.hypot(x1 - x0, y1 - y0) || 1
    const borne = (v: number) => Math.min(Math.max(v, 11), cote - 11)
    return {
      chemin: 'M' + points.map(([a, b]) => `${a.toFixed(1)},${b.toFixed(1)}`).join('L'),
      // Le numéro se place juste avant le départ du trait, dans son prolongement.
      x: borne(x0 - ((x1 - x0) / d) * 14),
      y: borne(y0 - ((y1 - y0) / d) * 14),
    }
  })
}

// Passe par `color` pour obtenir une couleur résolue (light-dark, thème de la session).
function couleur(nom: string) {
  const sonde = cible.value!
  sonde.style.color = `var(${nom})`
  const rgb = getComputedStyle(sonde).color
  sonde.style.color = ''
  return rgb
}

function quiz() {
  erreurs.value = undefined
  faits.value = 0
  writer?.quiz({
    onCorrectStroke: (trait) => (faits.value = trait.strokeNum + 1),
    onComplete: (bilan) => {
      erreurs.value = bilan.totalMistakes
      if (props.libre) emit('fini', bilan.totalMistakes <= MAX_ERREURS, bilan.totalMistakes)
    },
  })
}

onMounted(async () => {
  const traces: Record<string, any> = (await import('../data/kana-strokes.json')).default
  if (!cible.value) return
  taille.value = Math.min(cible.value.clientWidth, 320)
  if (guide.value) placer(traces[props.kana].medians, taille.value)
  writer = HanziWriter.create(cible.value, props.kana, {
    width: taille.value,
    height: taille.value,
    padding: PADDING,
    showCharacter: false,
    showOutline: !props.rappel && props.contour > 0,
    showHintAfterMisses: 2,
    strokeColor: couleur('--encre'),
    outlineColor: couleur('--trait').replace('rgb(', 'rgba(').replace(')', `, ${props.contour})`),
    drawingColor: couleur('--accent'),
    highlightColor: couleur('--accent'),
    drawingWidth: 24,
    charDataLoader: (c, pret) => pret(traces[c]),
  })
  quiz()
})
onBeforeUnmount(() => writer?.cancelQuiz())

async function montrer() {
  writer?.cancelQuiz()
  anime.value = true
  await writer?.animateCharacter()
  anime.value = false
  quiz()
}
defineExpose({ montrer })
</script>

<template>
  <p class="question">
    Trace <strong class="cible">{{ toRomaji(kana) }}</strong> en {{ /[ァ-ヶ]/.test(kana) ? 'katakana' : 'hiragana' }}
  </p>
  <div class="trace">
    <div ref="cible"></div>
    <svg v-if="guide && !anime && reperes.length" class="guide" :width="taille" :height="taille" aria-hidden="true">
      <defs>
        <marker v-for="m in ['fleche-trait', 'fleche-courant']" :id="m" :key="m" class="pointe" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto">
          <path d="M0,0L10,5L0,10z" />
        </marker>
      </defs>
      <g v-for="(r, i) in reperes" v-show="i >= faits" :key="i" :class="{ courant: i === faits }">
        <path :d="r.chemin" :marker-end="`url(#${i === faits ? 'fleche-courant' : 'fleche-trait'})`" />
        <circle :cx="r.x" :cy="r.y" r="10" />
        <text :x="r.x" :y="r.y">{{ i + 1 }}</text>
      </g>
    </svg>
  </div>
  <Barre
    v-if="!libre"
    :juste="erreurs === undefined ? undefined : erreurs <= MAX_ERREURS"
    libelle="Suivant"
    :inactif="erreurs === undefined"
    :audio="kana"
    @action="emit('fini', erreurs! <= MAX_ERREURS, erreurs!)"
  >
    <template #aide>Trait par trait, dans l'ordre.</template>
    <template #secondaire>
      <button v-if="!rappel" type="button" :disabled="erreurs !== undefined" @click="montrer">Montrer le tracé</button>
    </template>
    {{ erreurs ? `${erreurs} trait${erreurs > 1 ? 's' : ''} raté${erreurs > 1 ? 's' : ''}` : 'Aucun trait raté' }}
  </Barre>
</template>
