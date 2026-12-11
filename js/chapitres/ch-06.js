// =====================================================================
// CHAPITRE 6 : LE BILAN DU VOYAGE  (le moment dataviz)
//
// Ce qui se passe dans ce chapitre :
//   1. Au chargement de la page, on demande 3 chiffres à une API (internet) avec fetch()
//   2. Quand on défile, les 3 chiffres montent de 0 jusqu'à leur valeur,
//      et 3 barres se remplissent à la même échelle (c'est le graphique)
//   3. La section reste ÉPINGLÉE (fixée à l'écran) pendant que ça monte
//   4. Si on remonte, tout redescend (le défilement dirige l'animation)
//
// L'apparence est dans css/chapitres/ch-06.css.
// =====================================================================

import { gsap, ScrollTrigger } from "../main.js";

// ---------------------------------------------------------------------
// RÉGLAGES : change ces valeurs pour modifier l'animation
// ---------------------------------------------------------------------

// Longueur du défilement pendant que les chiffres montent, en pixels.
// Plus petit = les chiffres montent plus VITE (ex: 800). Plus grand = plus LENTEMENT (ex: 3000).
const DISTANCE_SCROLL = 1500;

// QUAND les chiffres commencent à monter.
// "top top"  = quand le haut du chapitre touche le haut de l'écran (comme maintenant)
// "top 80%"  = PLUS TÔT : quand le haut du chapitre arrive à 80 % de l'écran
// (voir l'explication de "start" dans ch-02.js)
const DEBUT_ANIMATION = "top top";

// Petit retard pour que ce soit fluide. 0 = collé exactement à la molette. 1 = plus mou.
const LISSAGE = 0.6;

// true = la section reste fixée à l'écran pendant que les chiffres montent
const EPINGLER = true;

// ---------------------------------------------------------------------
// LES DONNÉES (l'API)
// ---------------------------------------------------------------------

// L'adresse de l'API (Elden Ring Fan API). Sur chaque liste, "?limit=1" demande 1 seul élément,
// et la réponse contient quand même "total" = combien il y en a en tout.
const URL_API = "https://eldenring.fanapis.com/api/";

// Si l'API ne répond pas en 5 secondes, on abandonne et on prend les chiffres de secours
const DELAI_MAX = 5000;

// Chiffres choisis pour l'histoire : ils REMPLACENT ceux de l'API.
// Pour afficher les vrais chiffres de l'API partout, écris : const CHIFFRES_FORCES = {};
const CHIFFRES_FORCES = { armures: 60 };

// Chiffres de secours si l'API ne répond pas (seul le 106 est vérifié, les autres sont des exemples)
const SECOURS = { bosses: 106, armes: 300, armures: 60 };

// Demande à l'API combien il y a d'éléments dans une liste ("bosses", "weapons" ou "armors")
async function demanderTotal(liste) {
  // AbortSignal.timeout : annule la demande si elle dure plus de DELAI_MAX
  const reponse = await fetch(URL_API + liste + "?limit=1", {
    signal: AbortSignal.timeout(DELAI_MAX),
  });
  const json = await reponse.json();

  if (!json.total) throw new Error("Pas de total dans la réponse de l'API");
  return json.total;
}

// Demande les 3 chiffres en même temps. En cas de problème, on utilise les chiffres de secours.
async function chargerDonnees() {
  try {
    const [bosses, armes, armures] = await Promise.all([
      demanderTotal("bosses"),
      demanderTotal("weapons"),
      demanderTotal("armors"),
    ]);
    return { valeurs: { bosses, armes, armures, ...CHIFFRES_FORCES }, enLigne: true };
  } catch (erreur) {
    console.warn("L'API ne répond pas, on utilise les chiffres de secours.", erreur);
    return { valeurs: { ...SECOURS, ...CHIFFRES_FORCES }, enLigne: false };
  }
}

// La petite phrase sous le graphique : d'où viennent les chiffres
function texteSource(enLigne) {
  let texte = enLigne
    ? "Données en direct : Elden Ring Fan API (eldenring.fanapis.com)."
    : "L'API ne répond pas pour le moment : des chiffres d'exemple sont affichés.";

  if (Object.keys(CHIFFRES_FORCES).length > 0) {
    texte += " Le nombre d'armures est choisi pour le récit.";
  }
  return texte;
}

// ---------------------------------------------------------------------
// FONCTION APPELÉE PAR main.js (une fois le HTML du chapitre dans la page)
// ---------------------------------------------------------------------
export function animate(section, chapter) {
  const nombres = section.querySelectorAll(".ch6-nombre");         // les 3 gros chiffres
  const barres = section.querySelectorAll(".ch6-barre-remplie");   // les 3 barres
  const source = section.querySelector(".ch6-source");             // la phrase "d'où viennent les chiffres"

  let valeurs = null;              // les chiffres (rempli quand l'API a répondu)
  const etat = { progression: 0 }; // 0 = tout à zéro, 1 = tout à sa valeur finale

  // -------------------------------------------------------------------
  // 1. METTRE À JOUR LES CHIFFRES ET LES BARRES selon la progression (0 à 1)
  // -------------------------------------------------------------------
  function mettreAJour() {
    if (!valeurs) return; // pas encore de données : on attend

    // Le plus grand chiffre donne une barre pleine, les autres sont proportionnels
    const maximum = Math.max(...Object.values(valeurs));

    // Chaque chiffre = sa valeur x la progression (à 0.5, il affiche la moitié)
    nombres.forEach((nombre) => {
      nombre.textContent = Math.round(valeurs[nombre.dataset.cle] * etat.progression);
    });

    // Chaque barre = sa part du maximum x la progression
    barres.forEach((barre) => {
      const part = valeurs[barre.dataset.cle] / maximum;
      gsap.set(barre, { scaleX: part * etat.progression });
    });
  }

  // -------------------------------------------------------------------
  // 2. DEMANDER LES DONNÉES TOUT DE SUITE (au chargement de la page)
  //    On voit la requête dans l'onglet "Réseau" (Network) du navigateur.
  // -------------------------------------------------------------------
  chargerDonnees().then((resultat) => {
    valeurs = resultat.valeurs;
    source.textContent = texteSource(resultat.enLigne);
    mettreAJour();
  });

  // -------------------------------------------------------------------
  // 3. INTERSECTIONOBSERVER : quand le chapitre entre dans l'écran,
  //    on ajoute la classe "est-visible" -> le titre et la source apparaissent (voir ch-06.css)
  // -------------------------------------------------------------------
  const observateur = new IntersectionObserver(
    (entrees) => {
      if (!entrees[0].isIntersecting) return; // pas encore visible

      section.classList.add("est-visible");
      observateur.disconnect(); // une seule fois
    },
    { threshold: 0.25 } // quand 25 % du chapitre est visible
  );
  observateur.observe(section);

  // -------------------------------------------------------------------
  // 4. L'ANIMATION LIÉE AU DÉFILEMENT : la progression passe de 0 à 1
  // -------------------------------------------------------------------
  const tl = gsap.timeline({
    scrollTrigger: {
      trigger: section,
      start: DEBUT_ANIMATION,
      end: "+=" + DISTANCE_SCROLL, // "+=1500" = 1500 px de défilement après le début
      scrub: LISSAGE,              // lié à la molette (avance et recule avec elle)
    },
  });

  // On anime "etat.progression" de 0 à 1, et à chaque image on appelle mettreAJour()
  tl.to(etat, { progression: 1, ease: "none", onUpdate: mettreAJour });

  // -------------------------------------------------------------------
  // 5. L'ÉPINGLAGE : la section reste fixée à l'écran pendant que les chiffres montent
  //    (séparé de l'animation pour pouvoir faire commencer l'animation plus tôt)
  // -------------------------------------------------------------------
  if (EPINGLER) {
    ScrollTrigger.create({
      trigger: section,
      start: "top top",
      end: "+=" + DISTANCE_SCROLL,
      pin: true,
      anticipatePin: 1,
    });
  }
}

// ---------------------------------------------------------------------
// LE HTML DU CHAPITRE (construit à partir de js/data.json)
// ---------------------------------------------------------------------
export function createMedia(chapitre) {
  // Un chiffre avec sa barre pour chaque entrée du JSON
  const chiffres = chapitre.chiffres
    .map(
      (c) => `
      <div class="ch6-chiffre">
        <span class="ch6-nombre" data-cle="${c.cle}">0</span>
        <span class="ch6-etiquette">${c.etiquette}</span>
        <div class="ch6-barre"><div class="ch6-barre-remplie" data-cle="${c.cle}"></div></div>
      </div>`
    )
    .join("");

  return `
    <h2 class="ch6-titre">${chapitre.titre}</h2>
    <p class="ch6-intro">${chapitre.textes[0]}</p>
    <div class="ch6-chiffres">${chiffres}</div>
    <p class="ch6-source" aria-live="polite">Chargement des données…</p>`;
}
