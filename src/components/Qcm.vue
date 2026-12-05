<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue'
import type { Exercice } from '../content/schema'
import Barre from './Barre.vue'
import JpText from './JpText.vue'

const props = defineProps<{ exercice: Extract<Exercice, { type: 'qcm' }> }>()
const emit = defineEmits<{ fini: [juste: boolean] }>()

// Bonne réponse : on passe tout seul à la suite. Mauvaise : on laisse lire la correction, puis
// un appui n'importe où sur les choix (là où est déjà le doigt) ou sur Suivant enchaîne.
const AUTO = 1200
// Évite qu'un double appui saute la correction.
const DELAI = 400

const choisi = ref<number>()
let depuis = 0
let minuterie: ReturnType<typeof setTimeout> | undefined
let parti = false
const etat = (i: number) =>
  choisi.value === undefined ? '' : i === props.exercice.reponse ? 'juste' : i === choisi.value ? 'faux' : 'ecarte'

function suivant() {
  if (parti) return
  parti = true
  clearTimeout(minuterie)
  emit('fini', choisi.value === props.exercice.reponse)
}
function toucher(i: number) {
  if (choisi.value !== undefined) return void (Date.now() - depuis >= DELAI && suivant())
  choisi.value = i
  depuis = Date.now()
  if (i === props.exercice.reponse) minuterie = setTimeout(suivant, AUTO)
}
onBeforeUnmount(() => clearTimeout(minuterie))
</script>

<template>
  <p class="question"><JpText :texte="exercice.question" /></p>
  <div class="choix" :class="{ repondu: choisi !== undefined }">
    <button v-for="(c, i) in exercice.choix" :key="i" type="button" :class="etat(i)" @click="toucher(i)">
      <JpText :texte="c" />
    </button>
  </div>
  <Barre
    :juste="choisi === undefined ? undefined : choisi === exercice.reponse"
    libelle="Suivant"
    :inactif="choisi === undefined"
    :auto="choisi === exercice.reponse ? AUTO : undefined"
    @action="suivant"
  >
    <template #aide>Touche une réponse.</template>
    <template v-if="choisi !== exercice.reponse">Réponse : <JpText :texte="exercice.choix[exercice.reponse]" /></template>
  </Barre>
</template>
