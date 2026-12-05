import { nextTick, onBeforeUnmount, onMounted, provide, type InjectionKey } from 'vue'

/** Présent dans un écran d'exercice : la barre d'action va dans le pied, hors de la zone qui défile. */
export const PIED: InjectionKey<boolean> = Symbol('pied')

const estChamp = (el: Element | null): el is HTMLInputElement => el instanceof HTMLInputElement && el.type === 'text'

/**
 * Écran d'exercice sur mobile. Sans ça, le clavier faisait défiler toute la page : la question sortait en haut,
 * le bouton passait sous le clavier, et tout se replaçait quand le clavier se fermait entre deux questions.
 *
 * - L'écran est calé sur la zone réellement visible (visualViewport) : clavier ouvert, il rétrécit
 *   et la barre d'action reste juste au-dessus du clavier, sans que la page bouge.
 * - Entre deux questions, le focus passe par un champ invisible qui ne change pas : le clavier reste ouvert
 *   (iOS ne le rouvre pas pour un focus donné après coup, mais accepte de passer d'un champ à l'autre).
 */
export function useEcranSession() {
  provide(PIED, true)
  const racine = document.documentElement
  const vv = window.visualViewport
  const tactile = matchMedia('(pointer: coarse)').matches
  const garde = document.createElement('input')
  garde.className = 'garde-clavier'
  garde.tabIndex = -1
  garde.setAttribute('aria-hidden', 'true')
  garde.autocomplete = 'off'

  function caler() {
    if (!vv) return
    racine.style.setProperty('--visible-hauteur', `${vv.height}px`)
    racine.style.setProperty('--visible-haut', `${vv.offsetTop}px`)
  }
  // Après focusin/focusout, le focus n'est pas encore posé : on regarde au tour suivant.
  const suivreClavier = () => setTimeout(() => racine.classList.toggle('clavier', tactile && estChamp(document.activeElement)))

  onMounted(() => {
    racine.classList.add('plein-ecran')
    document.body.append(garde)
    caler()
    vv?.addEventListener('resize', caler)
    vv?.addEventListener('scroll', caler)
    document.addEventListener('focusin', suivreClavier)
    document.addEventListener('focusout', suivreClavier)
  })
  onBeforeUnmount(() => {
    vv?.removeEventListener('resize', caler)
    vv?.removeEventListener('scroll', caler)
    document.removeEventListener('focusin', suivreClavier)
    document.removeEventListener('focusout', suivreClavier)
    garde.remove()
    racine.classList.remove('plein-ecran', 'clavier')
    racine.style.removeProperty('--visible-hauteur')
    racine.style.removeProperty('--visible-haut')
  })

  /**
   * À appeler au moment de passer à la question suivante, pendant le geste (appui, touche Entrée) :
   * garde le clavier ouvert si la prochaine question a un champ, le ferme sinon, et remonte en haut.
   */
  function questionSuivante(defile?: HTMLElement) {
    if (estChamp(document.activeElement)) garde.focus({ preventScroll: true })
    nextTick(() => {
      if (document.activeElement === garde) garde.blur()
      defile?.scrollTo(0, 0)
    })
  }

  return { questionSuivante }
}
