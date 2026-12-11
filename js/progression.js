// =====================================================================
// LA BARRE DE PROGRESSION (Vue.js)
//
// Une barre dorée en haut de la page qui se remplit de gauche à droite
// pendant qu'on défile (vide en haut de la page, pleine en bas).
//
// Dans index.html, la barre fait : transform: scaleX(progress)
// Vue change "progress" (de 0 à 1) et la barre suit.
// =====================================================================

export function createProgression() {
  return Vue.createApp({
    // ----- Les valeurs -----
    data() {
      return {
        progress: 0,   // 0 = tout en haut de la page, 1 = tout en bas
      };
    },

    // ----- Les fonctions -----
    methods: {
      updateProgress() {
        // Distance totale qu'on peut défiler (les chapitres épinglés sont compris)
        const total = document.documentElement.scrollHeight - window.innerHeight;

        // Où on est = la position de défilement divisée par la distance totale.
        // Math.min / Math.max : gardent le résultat entre 0 et 1.
        this.progress = Math.min(Math.max(window.scrollY / total, 0), 1);
      },
    },

    // ----- Au démarrage -----
    mounted() {
      // On met à jour à chaque défilement, et quand on change la taille de la fenêtre
      window.addEventListener("scroll", this.updateProgress, { passive: true });
      window.addEventListener("resize", this.updateProgress);

      // Et une première fois tout de suite
      this.updateProgress();
    },
  }).mount("#barre-progression");   // "#barre-progression" = le bloc de index.html que Vue contrôle
}
