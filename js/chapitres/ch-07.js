// =====================================================================
// CHAPITRE 7 : LE TRÔNE
//
// Ce qui bouge dans ce chapitre (GSAP + ScrollTrigger) :
//   1. La section reste ÉPINGLÉE (fixée à l'écran) pendant toute l'animation
//   2. Le château en fond recule et s'éclaire doucement
//   3. L'Arbre-Monde passe de gris à ses vraies couleurs
//   4. Le trône avec le héros glisse dans la scène
//   5. Des braises dorées montent (elles apparaissent quand le trône arrive)
//   6. Le texte change 3 fois
//
// L'apparence est dans css/chapitres/ch-07.css.
// =====================================================================

import { gsap, ScrollTrigger } from "../main.js";

// ---------------------------------------------------------------------
// RÉGLAGES : change ces valeurs pour modifier l'animation
// ---------------------------------------------------------------------

// Longueur du défilement pendant l'animation, en pixels.
// Plus petit = animation plus RAPIDE (ex: 2000). Plus grand = plus LENTE (ex: 5000).
const DISTANCE_SCROLL = 3500;

// QUAND l'animation commence.
// "top top"  = quand le haut du chapitre touche le haut de l'écran (comme maintenant)
// "top 80%"  = PLUS TÔT : quand le haut du chapitre arrive à 80 % de l'écran
// (voir l'explication de "start" dans ch-02.js)
const DEBUT_ANIMATION = "top top";

// D'où le trône arrive : "droite", "gauche" ou "bas"
const TRONE_ARRIVE_DE = "droite";

// Les braises : true = elles apparaissent quand le trône arrive. NOMBRE_BRAISES = combien.
const BRAISES = true;
const NOMBRE_BRAISES = 22;

// Les filtres de départ et d'arrivée. Les deux doivent avoir les mêmes mots dans le même ordre,
// sinon GSAP ne sait pas passer de l'un à l'autre.
const ARBRE_GRIS = "grayscale(1) brightness(0.6)";
const ARBRE_COULEUR = "grayscale(0) brightness(1)";
const CHATEAU_SOMBRE = "brightness(0.45) saturate(0.7)";
const CHATEAU_ECLAIRE = "brightness(0.8) saturate(1)";

// Où le trône commence (xPercent = décalage de gauche à droite, yPercent = de haut en bas, en % de sa taille)
const DEPARTS_TRONE = {
  droite: { xPercent: 150, yPercent: 0 },
  gauche: { xPercent: -150, yPercent: 0 },
  bas: { xPercent: 0, yPercent: 110 },
};

// ---------------------------------------------------------------------
// LES BRAISES : de petits points dorés qui montent en boucle
// ---------------------------------------------------------------------
function creerBraise(conteneur) {
  const braise = document.createElement("span");
  braise.className = "ch7-braise";
  conteneur.appendChild(braise);

  // Chaque braise a sa propre taille, sa vitesse et sa position (au hasard)
  const taille = gsap.utils.random(3, 9);
  const duree = gsap.utils.random(7, 14);  // temps pour monter jusqu'en haut, en secondes
  const retard = gsap.utils.random(0, duree);
  const hauteurEcran = window.innerHeight;

  gsap.set(braise, { left: gsap.utils.random(0, 100) + "%", width: taille, height: taille, opacity: 0 });

  // Elle monte du bas jusqu'en haut, puis recommence (repeat: -1 = pour toujours)
  gsap.fromTo(braise, { y: 0 }, { y: -hauteurEcran - 40, duration: duree, delay: retard, repeat: -1, ease: "none" });

  // Elle apparaît pendant la première moitié du trajet et disparaît pendant la deuxième
  // (yoyo : après avoir monté à 1, l'opacité redescend à 0)
  gsap.to(braise, { opacity: 1, duration: duree / 2, delay: retard, repeat: -1, yoyo: true, ease: "none" });

  // Elle se balance de gauche à droite en même temps
  gsap.to(braise, {
    xPercent: gsap.utils.random(-300, 300),
    duration: gsap.utils.random(2, 4),
    repeat: -1,
    yoyo: true,
    ease: "sine.inOut",
  });
}

// ---------------------------------------------------------------------
// FONCTION APPELÉE PAR main.js (une fois le HTML du chapitre dans la page)
// ---------------------------------------------------------------------
export function animate(section, chapter) {
  const chateau = section.querySelector(".ch7-chateau");
  const arbre = section.querySelector(".ch7-arbre");
  const trone = section.querySelector(".ch7-trone");
  const conteneurBraises = section.querySelector(".ch7-braises");
  const textes = section.querySelectorAll(".ch7-texte");

  // -------------------------------------------------------------------
  // 1. LES BRAISES (créées maintenant, mais le conteneur est invisible jusqu'à l'arrivée du trône)
  // -------------------------------------------------------------------
  const veutBraises = BRAISES && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (veutBraises) {
    for (let i = 0; i < NOMBRE_BRAISES; i++) creerBraise(conteneurBraises);
  }

  // -------------------------------------------------------------------
  // 2. AFFICHER LE TEXTE (un seul à la fois)
  // -------------------------------------------------------------------
  let texteActif = -1;

  function afficherTexte(i) {
    if (i === texteActif) return; // déjà affiché : on ne fait rien
    texteActif = i;

    // Le texte i apparaît, les autres disparaissent
    textes.forEach((texte, n) => {
      gsap.to(texte, {
        opacity: n === i ? 1 : 0,
        y: n === i ? 0 : 15,
        duration: 0.5,
        overwrite: true,
      });
    });
  }
  afficherTexte(0);

  // -------------------------------------------------------------------
  // 3. L'ANIMATION LIÉE AU DÉFILEMENT
  //    Une timeline de durée 6.5 (temps relatif, pas des secondes).
  //    Le texte change à 2 et à 4.
  // -------------------------------------------------------------------
  const tl = gsap.timeline({
    defaults: { ease: "none" }, // vitesse constante
    scrollTrigger: {
      trigger: section,
      start: DEBUT_ANIMATION,
      end: "+=" + DISTANCE_SCROLL, // "+=3500" = 3500 px de défilement après le début
      scrub: true,                 // lié à la molette (avance et recule avec elle)
    },
    onUpdate: () => {
      // tl.time() = où on est dans la timeline (0 à 6.5)
      const t = tl.time();
      afficherTexte(t < 2 ? 0 : t < 4 ? 1 : 2);
    },
  });

  // Pendant tout le chapitre (0 à 6.5) : le château recule et s'éclaire
  tl.fromTo(chateau, { scale: 1.12 }, { scale: 1, duration: 6.5 }, 0);
  tl.fromTo(chateau, { filter: CHATEAU_SOMBRE }, { filter: CHATEAU_ECLAIRE, duration: 6 }, 0);

  // Temps 2 à 4 : l'Arbre-Monde passe de gris à ses couleurs (le dernier chiffre = le moment où ça commence)
  tl.fromTo(
    arbre,
    { filter: ARBRE_GRIS, scale: 0.94 },
    { filter: ARBRE_COULEUR, scale: 1, duration: 2 },
    2
  );

  // Temps 4 à 5.5 : le trône avec le héros glisse dans la scène
  tl.fromTo(
    trone,
    { ...DEPARTS_TRONE[TRONE_ARRIVE_DE], opacity: 0 },
    { xPercent: 0, yPercent: 0, opacity: 1, duration: 1.5, ease: "power2.out" },
    4
  );

  // Temps 4.5 à 5.5 : les braises apparaissent quand le trône arrive
  if (veutBraises) {
    tl.fromTo(conteneurBraises, { opacity: 0 }, { opacity: 1, duration: 1 }, 4.5);
  }

  // Cette ligne fixe la durée de la timeline à 6.5 (une petite pause à la fin)
  tl.set({}, {}, 6.5);

  // -------------------------------------------------------------------
  // 4. L'ÉPINGLAGE : la section reste fixée à l'écran pendant toute l'animation
  //    (séparé de l'animation pour pouvoir faire commencer l'animation plus tôt)
  // -------------------------------------------------------------------
  ScrollTrigger.create({
    trigger: section,
    start: "top top",
    end: "+=" + DISTANCE_SCROLL,
    pin: true,
    anticipatePin: 1,
  });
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

  const textes = chapitre.textes
    .map((texte) => `<div class="ch7-texte"><p>${texte}</p></div>`)
    .join("");

  return `
    <img class="ch7-chateau" ${image("chateau")} aria-hidden="true" />

    <div class="ch7-arbre-zone">
      <img class="ch7-arbre" ${image("arbre")} aria-hidden="true" />
    </div>

    <div class="ch7-braises"></div>

    <div class="ch7-trone-zone">
      <img class="ch7-trone" ${image("trone")} />
    </div>

    <h2 class="ch7-titre">${chapitre.titre}</h2>

    <div class="ch7-textes">${textes}</div>`;
}
