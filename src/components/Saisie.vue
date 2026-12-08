<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { bind, unbind } from 'wanakana'
import type { Exercice, Fiche } from '../content/schema'
import { corrigerSaisie, estJuste, romaji, sansMacrons } from '../content/text'
import Barre from './Barre.vue'
import Fiches from './Fiches.vue'
import JpText from './JpText.vue'

const props = defineProps<{ exercice: Extract<Exercice, { type: 'saisie' | 'transformation' }>; fiches?: Fiche[]; grand?: boolean }>()
const emit = defineEmits<{ fini: [juste: boolean] }>()

const enRomaji = props.exercice.type === 'saisie' && props.exercice.attendu === 'romaji'
const champ = ref<HTMLInputElement>()
const juste = ref<boolean>()

function remplacer(c: HTMLInputElement, valeur: string) {
  if (valeur === c.value) return
  const decalage = valeur.length - c.value.length
  const [debut, fin] = [c.selectionStart ?? 0, c.selectionEnd ?? 0]
  c.value = valeur
  c.setSelectionRange(debut + decalage, fin + decalage)
}
// Avant wanakana : « nō » devient « noo », que wanakana convertit en のお.
const macrons = () => remplacer(champ.value!, sansMacrons(champ.value!.value))
// Après wanakana : わ tapé « wa » devient は là où la réponse attend la particule,
// « miraa » devient みらー là où elle attend une voyelle longue.
const corriger = () => remplacer(champ.value!, corrigerSaisie(champ.value!.value, props.exercice.reponses))

onMounted(() => {
  if (!enRomaji) {
    champ.value!.addEventListener('input', macrons)
    bind(champ.value!, { IMEMode: true })
    champ.value!.addEventListener('input', corriger)
  }
  champ.value!.focus({ preventScroll: true })
})
onBeforeUnmount(() => {
  if (!enRomaji) {
    champ.value!.removeEventListener('input', macrons)
    champ.value!.removeEventListener('input', corriger)
    unbind(champ.value!)
  }
})

// Réponse vérifiée : le champ ne bouge plus. Pas de readonly, qui ferait fermer le clavier mobile avant la question suivante.
let fige = ''
function figer() {
  if (juste.value !== undefined) champ.value!.value = fige
}

function valider() {
  if (juste.value !== undefined) return emit('fini', juste.value)
  fige = champ.value!.value
  if (fige.trim()) juste.value = estJuste(fige, props.exercice.reponses, enRomaji ? 'romaji' : 'kana')
}
</script>

<template>
  <template v-if="exercice.type === 'transformation'">
    <p class="serie">{{ exercice.serie }}</p>
    <p v-if="exercice.consigne" class="consigne"><JpText :texte="exercice.consigne" /></p>
    <Fiches v-if="fiches" :fiches="fiches" />
    <p class="exemple">Exemple : <JpText :texte="exercice.exemple" /></p>
    <p v-if="exercice.traductionExemple" class="traduction">{{ exercice.traductionExemple }}</p>
    <p class="question"><JpText :texte="exercice.enonce" /> →</p>
    <p v-if="exercice.traduction" class="traduction">{{ exercice.traduction }}</p>
  </template>
  <template v-else-if="grand">
    <p class="serie">Écris la prononciation en rōmaji</p>
    <p class="carte grand">{{ exercice.question }}</p>
  </template>
  <p v-else class="question"><JpText :texte="exercice.question" /></p>

  <form @submit.prevent="valider">
    <input
      ref="champ"
      class="saisie"
      type="text"
      enterkeyhint="go"
      :aria-readonly="juste !== undefined"
      @input="figer"
      :placeholder="enRomaji ? 'rōmaji' : 'tape en rōmaji → かな'"
      aria-label="Ta réponse"
      autocomplete="off"
      autocapitalize="off"
      autocorrect="off"
      spellcheck="false"
    />
  </form>

  <Barre
    :juste="juste"
    :libelle="juste === undefined ? 'Vérifier' : 'Suivant'"
    :audio="juste !== undefined && (!enRomaji || grand) ? exercice.reponses[0] : undefined"
    @action="valider"
  >
    <template v-if="enRomaji" #aide>Tape la lecture en lettres latines.</template>
    <template v-if="enRomaji">{{ romaji(exercice.reponses[0]) }}</template>
    <JpText v-else :texte="exercice.reponses[0]" romaji />
  </Barre>
</template>
