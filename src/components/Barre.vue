<script setup lang="ts">
import { inject, nextTick, ref, watch } from 'vue'
import { PIED } from '../ecran'
import Son from './Son.vue'

// auto : durée (ms) avant le passage automatique à la suite, montrée par le bouton qui se remplit.
const props = withDefaults(defineProps<{ juste?: boolean; libelle: string; inactif?: boolean; audio?: string; auto?: number }>(), {
  juste: undefined,
})
defineEmits<{ action: [] }>()

const dansSession = inject(PIED, false)
const bouton = ref<HTMLButtonElement>()
watch(
  () => props.juste,
  async (j) => {
    if (j === undefined) return
    // Réponse tapée au clavier : le focus reste dans le champ, sinon le clavier mobile se ferme. Entrée enchaîne.
    if (document.activeElement instanceof HTMLInputElement && document.activeElement.type === 'text') return
    await nextTick()
    bouton.value?.focus({ preventScroll: true })
  },
)
</script>

<template>
  <!-- Dans un écran d'exercice, la barre va dans le pied : toujours visible, juste au-dessus du clavier, sans défiler. -->
  <Teleport to=".pied-session" defer :disabled="!dansSession">
    <div class="barre-action" :class="juste === undefined ? '' : juste ? 'juste' : 'faux'">
      <div class="retour-reponse" role="status">
        <span class="marque" aria-hidden="true">{{ juste === undefined ? '' : juste ? '✓' : '✕' }}</span>
        <strong v-if="juste !== undefined" class="titre-retour">{{ juste ? 'Bonne réponse' : 'Pas tout à fait' }}</strong>
        <span v-else class="aide"><slot name="aide" /></span>
        <span class="cellule-son"><Son v-if="audio" :texte="audio" /></span>
        <div class="correction"><slot v-if="juste !== undefined" /></div>
      </div>
      <div class="actions">
        <slot name="secondaire" />
        <!-- Garder le focus dans le champ : sinon, clavier mobile ouvert, le premier appui ne fait que le fermer et la page bouge sous le doigt. -->
        <button
          ref="bouton"
          class="primaire"
          :class="{ auto }"
          :style="auto ? { '--auto': `${auto}ms` } : undefined"
          type="button"
          :disabled="inactif"
          @pointerdown.prevent
          @click="$emit('action')"
        >
          {{ libelle }}
        </button>
      </div>
    </div>
  </Teleport>
</template>
