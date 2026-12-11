// =====================================================================
// CHAPITRE 2 : LE BRIS
//
// Ce qui bouge dans ce chapitre (tout est fait avec GSAP + ScrollTrigger) :
//   1. Le fond (le paysage) monte plus lentement que la page -> effet de profondeur (parallaxe)
//   2. Le logo et le titre apparaissent une seule fois
//   3. Chaque carte : la boîte s'ouvre, les mots s'allument un par un, puis la carte se referme
//
// L'apparence (couleurs, tailles, positions) est dans css/chapitres/ch-02.css.
// =====================================================================

import { gsap } from "../main.js";

// ---------------------------------------------------------------------
// RÉGLAGES : change ces chiffres pour modifier l'animation
// ---------------------------------------------------------------------

// Vitesse du fond. C'est de combien le fond monte pendant tout le chapitre, en "hauteurs d'écran".
// Plus petit = le fond bouge moins = plus lent (ex: 0.2). Plus grand = plus rapide (ex: 1).
const DECALAGE_FOND = 0.5;

// Quand la carte commence à s'animer, et quand elle finit (voir l'explication de "start" plus bas).
// Pour déclencher PLUS TÔT : garde "top bottom" (c'est déjà le plus tôt possible) ou écris "top bottom+=200".
// Pour déclencher PLUS TARD : écris "top 80%".
const DEBUT_CARTE = "top bottom";
const FIN_CARTE = "bottom top";

// Vitesse à laquelle les mots s'allument. Plus grand = plus lent (c'est la durée totale pour tous les mots).
const DUREE_MOTS = 1.3;

// true = la carte se referme quand elle sort de l'écran. false = elle reste ouverte.
const CARTES_SE_REFERMENT = true;

// ---------------------------------------------------------------------
// COMMENT LIRE "start" ET "end" (ScrollTrigger)
// "start: 'A B'" veut dire : l'animation commence quand le point A de l'élément
// touche le point B de l'écran.
//   "top bottom" = le HAUT de l'élément touche le BAS de l'écran (l'élément entre dans l'écran)
//   "top 80%"    = le haut de l'élément arrive à 80 % de la hauteur de l'écran
//   "top top"    = le haut de l'élément touche le haut de l'écran
//   "bottom top" = le BAS de l'élément touche le HAUT de l'écran (l'élément sort de l'écran)
//
// "scrub: true" lie l'animation à la molette : elle avance quand on descend et recule quand on remonte.
// Sans "scrub", l'animation jouerait toute seule, une fois.
// ---------------------------------------------------------------------

// ---------------------------------------------------------------------
// 1. LE FOND : il monte plus lentement que la page (parallaxe)
// ---------------------------------------------------------------------
function animerFond(section) {
  const fond = section.querySelector(".ch2-fond");

  // L'image est plus haute que l'écran (100vh + le décalage) pour avoir de la place pour monter
  fond.style.height = (1 + DECALAGE_FOND) * 100 + "vh";

  gsap.to(fond, {
    // "y" négatif = vers le haut. C'est une fonction pour que ça se recalcule si on change la taille de la fenêtre.
    y: () => -DECALAGE_FOND * window.innerHeight,
    ease: "none", // vitesse constante, sans accélération
    scrollTrigger: {
      trigger: section,
      start: "top top",       // commence quand le chapitre atteint le haut de l'écran
      end: "bottom bottom",   // finit quand le bas du chapitre atteint le bas de l'écran
      scrub: true,            // lié à la molette
      invalidateOnRefresh: true,
    },
  });
}

// ---------------------------------------------------------------------
// 2. LE LOGO ET LE TITRE : ils apparaissent une seule fois
// ---------------------------------------------------------------------
function animerEntete(section) {
  gsap.from(section.querySelectorAll(".ch2-logo, .ch2-titre"), {
    y: 40,            // ils partent 40 px plus bas
    opacity: 0,       // ils partent invisibles
    duration: 1.2,    // l'apparition dure 1,2 seconde (plus petit = plus rapide)
    stagger: 0.2,     // le titre arrive 0,2 seconde après le logo
    ease: "power3.out",
    scrollTrigger: {
      trigger: section.querySelector(".ch2-entete"),
      start: "top 80%",                        // se déclenche quand l'en-tête arrive à 80 % de l'écran
      toggleActions: "play none none none",    // joue une seule fois (pas de scrub ici)
    },
  });
}

// ---------------------------------------------------------------------
// 3. LES CARTES
// ---------------------------------------------------------------------

// Coupe un paragraphe en mots (un <span> par mot) pour pouvoir allumer chaque mot séparément
function decouperMots(paragraphe) {
  const mots = paragraphe.textContent.trim().split(" ");
  paragraphe.innerHTML = mots
    .map((mot) => `<span style="display:inline-block">${mot}</span>`)
    .join(" ");
  return paragraphe.querySelectorAll("span");
}

function animerCartes(section) {
  // Si le visiteur a demandé moins d'animations dans son système, on laisse les cartes fixes
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  // On fait la même chose pour chaque carte
  section.querySelectorAll(".ch2-carte").forEach((carte) => {
    const boite = carte.querySelector(".ch2-carte-fond");
    const texte = carte.querySelector(".ch2-paragraphe");
    const mots = decouperMots(texte);

    // Les 3 formes de la boîte. "inset(haut droite bas gauche)" découpe la boîte par les côtés.
    // Les valeurs négatives laissent déborder l'ombre et le petit losange du haut.
    const OUVERTE = "inset(-30% -25% -30% -25%)";
    const FERMEE_AU_CENTRE = "inset(-30% 50% -30% 50%)"; // une ligne verticale au centre
    const FERMEE_EN_LIGNE = "inset(50% -25% 50% -25%)";  // une ligne horizontale au centre

    // Une timeline = une suite d'animations. Ici elle est étirée sur tout le passage de la carte
    // dans l'écran. Son temps va de 0 à 6 : ce ne sont pas des secondes, c'est un temps relatif.
    const tl = gsap.timeline({
      defaults: { ease: "none" },
      scrollTrigger: {
        trigger: carte,
        start: DEBUT_CARTE,
        end: FIN_CARTE,
        scrub: true,
      },
    });

    // Étape 1 (temps 0 à 1) : la boîte s'ouvre depuis le centre
    tl.fromTo(
      boite,
      { clipPath: FERMEE_AU_CENTRE, opacity: 0 },
      { clipPath: OUVERTE, opacity: 1, duration: 1, ease: "power2.out" },
      0 // le dernier chiffre = le moment où l'étape commence dans la timeline
    );

    // Étape 2 (temps 0.5 à 2.1) : les mots s'allument un par un
    tl.fromTo(
      mots,
      { opacity: 0.1, y: 10 },
      { opacity: 1, y: 0, duration: 0.3, stagger: { amount: DUREE_MOTS } },
      0.5
    );

    // Étape 3 (temps 4.8 à 6) : la carte reste entière jusqu'à 4.8, puis elle se referme
    if (CARTES_SE_REFERMENT) {
      tl.to(boite, { clipPath: FERMEE_EN_LIGNE, opacity: 0, duration: 1.2, ease: "power2.in" }, 4.8);
      tl.to(texte, { opacity: 0, y: -30, filter: "blur(4px)", duration: 1, ease: "power2.in" }, 4.8);
    }

    // Cette ligne garde la durée de la timeline à 6, même si les cartes ne se referment pas
    tl.set({}, {}, 6);
  });
}

// ---------------------------------------------------------------------
// FONCTION APPELÉE PAR main.js (une fois le HTML du chapitre dans la page)
// ---------------------------------------------------------------------
export function animate(section, chapter) {
  animerFond(section);
  animerEntete(section);
  animerCartes(section);
}

// ---------------------------------------------------------------------
// LE HTML DU CHAPITRE (construit à partir de js/data.json)
// ---------------------------------------------------------------------
export function createMedia(chapitre) {
  // Donne src="..." alt="..." pour le média qui porte ce nom dans le JSON
  const image = (nom) => {
    const m = chapitre.medias.find((x) => x.nom === nom);
    return `src="${m.src}" alt="${m.alt}"`;
  };

  // Une carte pour chaque texte du JSON
  const cartes = chapitre.textes
    .map(
      (texte) => `
      <div class="ch2-carte">
        <div class="ch2-carte-fond"></div>
        <p class="ch2-paragraphe">${texte}</p>
      </div>`
    )
    .join("");

  return `
    <div class="ch2-fond-wrap">
      <div class="ch2-fond-cadre">
        <img class="ch2-fond" ${image("fond")} aria-hidden="true" />
      </div>
    </div>
    <div class="ch2-entete">
      <img class="ch2-logo" ${image("logo")} />
      <h2 class="ch2-titre">${chapitre.titre}</h2>
    </div>
    <div class="ch2-textes">${cartes}</div>`;
}
