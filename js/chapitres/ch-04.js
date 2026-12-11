// =====================================================================
// CHAPITRE 4 : LE VOYAGE
//
// Ce qui bouge dans ce chapitre (GSAP + ScrollTrigger + MotionPath) :
//   1. La section reste ÉPINGLÉE (fixée à l'écran) pendant tout le voyage
//   2. Un trait doré se dessine de plus en plus quand on défile
//   3. Un marqueur suit ce trait
//   4. La carte en fond monte doucement en zoomant
//   5. Le texte de la région change (Limgrave -> Liurnia -> Caelid)
//
// L'apparence est dans css/chapitres/ch-04.css.
// =====================================================================

import { gsap, ScrollTrigger } from "../main.js";

// ---------------------------------------------------------------------
// RÉGLAGES : change ces valeurs pour modifier l'animation
// ---------------------------------------------------------------------

// Longueur du défilement pendant le voyage, en pixels.
// Plus petit = animation plus RAPIDE (ex: 1500). Plus grand = plus LENTE (ex: 5000).
const DISTANCE_SCROLL = 3000;

// QUAND l'animation (le trait et le marqueur) commence.
// "top top"  = quand le haut du chapitre touche le haut de l'écran (comme maintenant)
// "top 80%"  = PLUS TÔT : quand le haut du chapitre arrive à 80 % de l'écran
// (voir l'explication de "start" dans ch-02.js)
const DEBUT_ANIMATION = "top top";

// Zoom de la carte en fond (1 = taille normale)
const ZOOM_FOND_DEPART = 1.1;
const ZOOM_FOND_FIN = 1.3;

// Les régions : nom + position sur le trait (0 = début du trait, 0.5 = milieu, 1 = fin)
const REGIONS = [
  { nom: "Limgrave", p: 0 },
  { nom: "Liurnia", p: 0.5 },
  { nom: "Caelid", p: 1 },
];

// ---------------------------------------------------------------------
// UNE PETITE FONCTION : crée un élément SVG (un cercle, un texte...)
// ---------------------------------------------------------------------
function creerSVG(type, attributs) {
  const element = document.createElementNS("http://www.w3.org/2000/svg", type);
  Object.entries(attributs).forEach(([nom, valeur]) => element.setAttribute(nom, valeur));
  return element;
}

// ---------------------------------------------------------------------
// FONCTION APPELÉE PAR main.js (une fois le HTML du chapitre dans la page)
// ---------------------------------------------------------------------
export function animate(section, chapter) {
  const svg = section.querySelector("#ch4-svg");
  const chemin = section.querySelector("#ch4-chemin");      // le trait doré
  const marqueur = section.querySelector("#ch4-marqueur");  // le petit rond qui voyage
  const fond = section.querySelector(".ch4-fond");          // la carte en fond
  const textes = section.querySelectorAll(".ch4-texte");    // les 3 textes des régions

  // -------------------------------------------------------------------
  // 1. LES POINTS ET LES NOMS DES RÉGIONS
  //    On les place sur le trait avec getPointAtLength (un point à tel % de la longueur du trait)
  // -------------------------------------------------------------------
  const longueur = chemin.getTotalLength();

  const noms = REGIONS.map((region) => {
    const pt = chemin.getPointAtLength(longueur * region.p);

    const point = creerSVG("circle", { class: "ch4-point", cx: pt.x, cy: pt.y, r: 10 });
    const nom = creerSVG("text", { class: "ch4-etiquette", x: pt.x, y: pt.y - 28 });
    nom.textContent = region.nom;

    // insertBefore : on les met avant le marqueur pour que le marqueur reste par-dessus
    svg.insertBefore(point, marqueur);
    svg.insertBefore(nom, marqueur);
    return nom;
  });

  // -------------------------------------------------------------------
  // 2. L'ÉTAT DE DÉPART
  // -------------------------------------------------------------------
  // Le trait est invisible : strokeDasharray = la longueur du trait, strokeDashoffset = décalé de cette longueur.
  // Le trait "se dessine" quand strokeDashoffset descend jusqu'à 0.
  gsap.set(chemin, { strokeDasharray: longueur, strokeDashoffset: longueur });

  // Le marqueur commence au début du trait
  const depart = chemin.getPointAtLength(0);
  gsap.set(marqueur, { x: depart.x, y: depart.y });

  // La carte en fond commence au zoom de départ
  gsap.set(fond, { scale: ZOOM_FOND_DEPART });

  // -------------------------------------------------------------------
  // 3. AFFICHER LE TEXTE DE LA RÉGION (un seul à la fois)
  // -------------------------------------------------------------------
  let regionActive = -1;

  function afficherRegion(i) {
    if (i === regionActive) return; // déjà affichée : on ne fait rien
    regionActive = i;

    // Le texte de la région i apparaît, les autres disparaissent
    textes.forEach((texte, n) => {
      gsap.to(texte, {
        opacity: n === i ? 1 : 0,
        y: n === i ? 0 : 15,
        duration: 0.5,
        overwrite: true,
      });
    });

    // Les noms des régions déjà visitées restent allumés
    noms.forEach((nom, n) => nom.classList.toggle("actif", n <= i));
  }
  afficherRegion(0);

  // -------------------------------------------------------------------
  // 4. L'ANIMATION LIÉE AU DÉFILEMENT
  //    Une timeline de durée 1 : à 0 = début du voyage, à 1 = fin du voyage.
  // -------------------------------------------------------------------
  const tl = gsap.timeline({
    defaults: { ease: "none" }, // vitesse constante
    scrollTrigger: {
      trigger: section,
      start: DEBUT_ANIMATION,
      end: "+=" + DISTANCE_SCROLL, // "+=3000" = 3000 px de défilement après le début
      scrub: true,                 // lié à la molette (avance et recule avec elle)
      onUpdate: (self) => {
        // self.progress va de 0 à 1 : on choisit la région selon l'avancement
        const i = self.progress < 0.25 ? 0 : self.progress < 0.75 ? 1 : 2;
        afficherRegion(i);
      },
    },
  });

  // Le trait doré se dessine (le dernier "0" = ça commence au début de la timeline)
  tl.to(chemin, { strokeDashoffset: 0, duration: 1 }, 0);

  // Le marqueur suit le trait (MotionPath)
  tl.to(marqueur, { motionPath: { path: chemin }, duration: 1 }, 0);

  // La carte monte doucement en zoomant, comme si on voyageait dessus
  tl.fromTo(
    fond,
    { scale: ZOOM_FOND_DEPART, objectPosition: "50% 85%" },
    { scale: ZOOM_FOND_FIN, objectPosition: "50% 55%", duration: 1 },
    0
  );

  // -------------------------------------------------------------------
  // 5. L'ÉPINGLAGE : la section reste fixée à l'écran pendant tout le voyage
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
  const fond = chapitre.medias.find((x) => x.nom === "fond");

  // Un texte pour chaque région du JSON
  const textes = chapitre.regions
    .map(
      (region) => `
      <div class="ch4-texte">
        <h3>${region.nom}</h3>
        <p>${region.texte}</p>
      </div>`
    )
    .join("");

  return `
    <img class="ch4-fond" src="${fond.src}" alt="${fond.alt}" aria-hidden="true" />

    <h2 class="ch4-titre">${chapitre.titre}</h2>

    <svg id="ch4-svg" viewBox="0 0 1200 600" aria-label="Trajet du Sans-éclat">
      <path class="ch4-chemin-fond"
        d="M120,430 C260,540 330,200 520,160 C700,140 780,470 940,440 C1040,420 1090,340 1090,270" />
      <path id="ch4-chemin"
        d="M120,430 C260,540 330,200 520,160 C700,140 780,470 940,440 C1040,420 1090,340 1090,270" />
      <circle id="ch4-marqueur" cx="0" cy="0" r="14" />
    </svg>

    <div class="ch4-textes">${textes}</div>`;
}
