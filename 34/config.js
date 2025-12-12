const APP_CONFIG = {
  // Identité
  shopName: "La Frenchy 🇫🇷 - Hérault",
  welcomeTitle: "Couverture et tarifs — Hérault",
  welcomeSubtitle: "Livraison standard et express par code postal",

  // Carte (centrée sur Montpellier)
  map: {
    center: [43.6108, 3.8767],
    zoom: 12
  },

  // Départements couverts
  departments: ["34"],

  // Couleurs
  colors: {
    standard: "#3b82f6", // bleu
    both:     "#8b5cf6", // violet (standard + express)
    express:  "#fb923c", // orange
    noService:"#9ca3af", // gris
    stroke:   "#111827"
  },

  // Textes de l'interface
  ui: {
    legendTitle: "Légende",
    legendStandardTitle: "Livraison standard uniquement",
    legendStandardDetail: "En tournée programmée",
    legendBothTitle: "Standard + Express",
    legendBothDetail: "Les deux modes disponibles",
    legendExpressTitle: "Livraison express uniquement",
    legendExpressDetail: "Livraison rapide selon disponibilité",
    legendNoServiceTitle: "Zone non couverte",
    legendNoServiceDetail: "Pas de service actuellement",
    tarifsIntro: "<p>Découvrez nos tarifs de livraison par code postal.</p>",
    infosContact: "<p>Pour plus d'informations, contactez-nous.</p>"
  },

  // Règles standard (livraison en tournée)
  standard: {
    default: {
      min: 40,
      delivery: 0
    },
    // Liste des codes postaux éligibles en livraison standard
    csv: `
34000;40;0
34070;40;0
34080;40;0
34090;40;0
34130;70;10
34170;50;5
34250;70;10
34280;70;15
34430;50;5
34470;70;10
34570;70;10
34610;70;10
34670;70;10
34690;70;15
34740;70;10
34750;70;10
34790;70;10
34800;50;5
34830;70;10
34920;70;10
34970;50;5
34980;70;10
34990;50;5
    `.trim()
  },

  // Règles express (livraison immédiate)
  express: {
    blockedDepartments: [],  // Départements sans express
    
    // Format: code_postal;commande_min;frais_livraison
    csv: `
34000;40;10
34070;40;10
34080;40;10
34090;40;10
34130;70;20
34170;50;15
34250;70;20
34280;70;20
34430;50;15
34470;70;20
34570;70;20
34610;70;20
34670;70;20
34690;70;20
34740;70;20
34750;70;20
34800;50;15
34830;70;20
34920;70;20
34970;50;15
34980;70;20
34990;50;15
    `.trim()
  },

  // Date de dernière mise à jour
  lastUpdate: "2025-12-12 05:02:18"
};

// Export pour utilisation dans le navigateur
if (typeof module !== 'undefined' && module.exports) {
  module.exports = APP_CONFIG;
}
