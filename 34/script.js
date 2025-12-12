// ========= Variables globales dérivées de la config =========

function parseCSV(csv) {
  var map = Object.create(null);
  csv.split(/\r?\n/).forEach(function(line) {
    line = line.trim();
    if (!line) return;
    var parts = line.split(";");
    var cp = (parts[0] || "").trim();
    if (!/^\d{5}$/.test(cp)) return;
    var min = parseFloat(parts[1] || "0");
    var fee = parseFloat(parts[2] || "0");
    map[cp] = { min: min, fee: fee };
  });
  return map;
}

var STANDARD_BY_CP = parseCSV(APP_CONFIG.standard.csv || "");
var EXPRESS_BY_CP = parseCSV(APP_CONFIG.express.csv || "");
var SEEN_POSTCODES = new Set();
var POSTCODE_TO_CITY = {};

// Créer un Set de TOUS les codes postaux éligibles (standard OU express)
var ALL_ELIGIBLE_CP = new Set();
Object.keys(STANDARD_BY_CP).forEach(function(cp){ ALL_ELIGIBLE_CP.add(cp); });
Object.keys(EXPRESS_BY_CP).forEach(function(cp){ ALL_ELIGIBLE_CP.add(cp); });

// ========= Initialisation UI statique =========

(function initUI() {
  var yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  if (document.getElementById("shopNameHeader")) {
    document.getElementById("shopNameHeader").textContent = APP_CONFIG.shopName;
  }
  if (document.getElementById("shopNameFooter")) {
    document.getElementById("shopNameFooter").textContent = APP_CONFIG.shopName;
  }
  if (document.getElementById("welcomeTitle")) {
    document.getElementById("welcomeTitle").textContent = APP_CONFIG.welcomeTitle;
  }
  if (document.getElementById("welcomeSubtitle")) {
    document.getElementById("welcomeSubtitle").textContent = APP_CONFIG.welcomeSubtitle;
  }

  var ui = APP_CONFIG.ui;
  var legendEl = document.getElementById("legendBlock");
  if (legendEl) {
    legendEl.innerHTML = `
      <h3>${ui.legendTitle}</h3>
      <div class="legend-row">
        <span class="sw" style="background:${APP_CONFIG.colors.standard}"></span>
        <div><strong>${ui.legendStandardTitle}</strong><br>${ui.legendStandardDetail}</div>
      </div>
      <div class="legend-row">
        <span class="sw" style="background:${APP_CONFIG.colors.both}"></span>
        <div><strong>${ui.legendBothTitle}</strong><br>${ui.legendBothDetail}</div>
      </div>
      <div class="legend-row">
        <span class="sw" style="background:${APP_CONFIG.colors.express}"></span>
        <div><strong>${ui.legendExpressTitle}</strong><br>${ui.legendExpressDetail}</div>
      </div>
      <div class="legend-row">
        <span class="sw" style="background:${APP_CONFIG.colors.noService}"></span>
        <div><strong>${ui.legendNoServiceTitle}</strong><br>${ui.legendNoServiceDetail}</div>
      </div>
      <p class="legend-note">${ui.legendNote}</p>
    `;
  }

  if (document.getElementById("tarifsTitle")) {
    document.getElementById("tarifsTitle").textContent = ui.tarifsTitle;
  }
  if (document.getElementById("tarifsContent")) {
    document.getElementById("tarifsContent").innerHTML = ui.tarifsIntro || "";
  }

  if (document.getElementById("infosTitle")) {
    document.getElementById("infosTitle").textContent = ui.infosTitle;
  }
  if (document.getElementById("infosContent")) {
    document.getElementById("infosContent").innerHTML = ui.infosHtml;
  }
})();

// ========= Logique communes / statuts =========

function hasExpressForCP(cp) {
  if (!/^\d{5}$/.test(cp)) return false;
  var dept = cp.slice(0, 2);
  if ((APP_CONFIG.express.blockedDepartments || []).indexOf(dept) >= 0) return false;
  return !!EXPRESS_BY_CP[cp];
}

function evaluateCommune(codesPostaux) {
  var noServiceList = APP_CONFIG.noServicePostcodes || [];

  // Vérifier si au moins un code postal est éligible
  var hasEligible = false;
  for (var i = 0; i < codesPostaux.length; i++) {
    if (ALL_ELIGIBLE_CP.has(codesPostaux[i])) {
      hasEligible = true;
      break;
    }
  }
  
  // Si aucun code postal éligible, ne pas afficher cette commune
  if (!hasEligible) {
    return null;
  }

  for (var i = 0; i < codesPostaux.length; i++) {
    if (noServiceList.indexOf(codesPostaux[i]) >= 0) {
      return { status: "noservice", express: [] };
    }
  }

  // Vérifier si la commune a à la fois standard ET express
  var hasStandard = false;
  var hasExpress = false;
  var exp = [];
  
  for (var j = 0; j < codesPostaux.length; j++) {
    var cp = codesPostaux[j];
    if (STANDARD_BY_CP[cp]) hasStandard = true;
    if (hasExpressForCP(cp)) {
      hasExpress = true;
      var ex = EXPRESS_BY_CP[cp];
      exp.push({ cp: cp, min: ex.min, fee: ex.fee });
    }
  }
  
  // Si la commune a les deux services, retourner "both"
  if (hasStandard && hasExpress) return { status: "both", express: exp };
  if (hasExpress) return { status: "express", express: exp };

  return { status: "standard", express: [] };
}

function styleForStatus(status) {
  var c = APP_CONFIG.colors;
  if (status === "noservice")
    return { color: c.stroke, weight: 1, fillColor: c.noService, fillOpacity: 0.35 };
  if (status === "both")
    return { color: c.stroke, weight: 1, fillColor: c.both, fillOpacity: 0.50 };
  if (status === "express")
    return { color: c.stroke, weight: 1, fillColor: c.express, fillOpacity: 0.45 };
  return { color: c.stroke, weight: 1, fillColor: c.standard, fillOpacity: 0.45 };
}

function popupHtml(name, codesPostaux, status, expressList) {
  var cpsAll = codesPostaux.join(", ");
  var labelAll = (codesPostaux.length > 1 ? "Codes postaux : " : "Code postal : ");
  var stdRule = APP_CONFIG.standard.default;
  var dept = codesPostaux[0].slice(0, 2);

  if (status === "noservice") {
    return "<div style='font:14px/1.35 system-ui,-apple-system,Segoe UI,Roboto,Arial'>" +
             "<div style='font-weight:600;margin-bottom:4px'>" + name + "</div>" +
             "<div>" + labelAll + cpsAll + "</div>" +
             "<div style='margin-top:6px;color:#b91c1c'><b>Non desservi</b></div>" +
           "</div>";
  }

  var stdBlock =
    "<div style='margin-top:4px'>" +
      "<b>Livraison Tournée</b><br>" +
      labelAll + cpsAll + "<br>" +
      "Minimum commande : " + stdRule.min + " € — Livraison : " + stdRule.delivery + " €" +
    "</div>";

  var expressBlocks = "";

  if (status === "express" || status === "both") {
    var byTarif = {};
    expressList.forEach(function(e) {
      var key = e.min + "|" + e.fee;
      if (!byTarif[key]) byTarif[key] = [];
      byTarif[key].push(e.cp);
    });

    for (var k in byTarif) {
      if (!byTarif.hasOwnProperty(k)) continue;
      var parts = k.split("|");
      var m = parts[0];
      var f = parts[1];
      var cpsExpress = byTarif[k];
      var labelExp = (cpsExpress.length > 1 ? "Codes postaux : " : "Code postal : ");

      expressBlocks +=
        "<div style='margin-top:8px'>" +
          "<b>Livraison Express</b><br>" +
          labelExp + cpsExpress.join(", ") + "<br>" +
          "Minimum commande : " + m + " € — Livraison : " + f + " €" +
        "</div>";
    }
  } else if ((APP_CONFIG.express.blockedDepartments || []).indexOf(dept) >= 0) {
    expressBlocks =
      "<div style='margin-top:8px;color:#6b7280'>" +
      "Pas de livraison express sur le département " + dept + "." +
      "</div>";
  }

  return "<div style='font:14px/1.35 system-ui,-apple-system,Segoe UI,Roboto,Arial'>" +
           "<div style='font-weight:600;margin-bottom:4px'>" + name + "</div>" +
           stdBlock +
           expressBlocks +
         "</div>";
}

// ========= Recherche par code postal (logique) =========

// Calcule les frais pour un code postal + commune associée
function pricingForPostcode(rawCp) {
  var cp = (rawCp || "").trim();
  if (!/^\d{5}$/.test(cp)) {
    return { status: "invalid", cp: cp };
  }

  var dept = cp.slice(0, 2);
  var communeName = POSTCODE_TO_CITY[cp] || null;

  if ((APP_CONFIG.departments || []).indexOf(dept) === -1) {
    return { status: "out", cp: cp, dept: dept, city: communeName };
  }

  if ((APP_CONFIG.noServicePostcodes || []).indexOf(cp) >= 0) {
    return { status: "noservice", cp: cp, dept: dept, city: communeName };
  }

  var stdRule = APP_CONFIG.standard.default;
  var expressBlocked = (APP_CONFIG.express.blockedDepartments || []).indexOf(dept) >= 0;
  var expressData = (!expressBlocked && EXPRESS_BY_CP[cp]) ? EXPRESS_BY_CP[cp] : null;

  if (expressData) {
    return {
      status: "express",
      cp: cp,
      dept: dept,
      city: communeName,
      standard: stdRule,
      express: expressData
    };
  }

  return {
    status: "standard",
    cp: cp,
    dept: dept,
    city: communeName,
    standard: stdRule
  };
}

function renderCpResult(info) {
  var el = document.getElementById("cpResult");
  if (!el) return;

  if (info.status === "invalid") {
    el.className = "cp-result cp-result-error";
    el.innerHTML = "Veuillez entrer un code postal à 5 chiffres.";
    return;
  }

  if (info.status === "out") {
    el.className = "cp-result cp-result-error";
    el.innerHTML = "Code postal " + info.cp + " hors des départements couverts.";
    return;
  }

  if (info.status === "noservice") {
    el.className = "cp-result cp-result-error";
    el.innerHTML = (info.city ? "<strong>" + info.city + "</strong><br>" : "") +
                   "Code postal : " + info.cp + "<br>" +
                   "<strong>Non desservi</strong>.";
    return;
  }

  var cityLabel = info.city ? ("<div><strong>" + info.city + "</strong></div>") : "";

  var html =
    cityLabel +
    "<div><strong>Livraison Tournée</strong><br>" +
    "Code postal : " + info.cp + "<br>" +
    "Minimum commande : " + info.standard.min + " € — Livraison : " + info.standard.delivery + " €</div>";

  if (info.status === "express" && info.express) {
    html +=
      "<div style='margin-top:6px'><strong>Livraison Express</strong><br>" +
      "Code postal : " + info.cp + "<br>" +
      "Minimum commande : " + info.express.min + " € — Livraison : " + info.express.fee + " €</div>";
  } else if ((APP_CONFIG.express.blockedDepartments || []).indexOf(info.dept) >= 0) {
    html +=
      "<div style='margin-top:6px;color:#6b7280'>" +
      "Pas de livraison express sur le département " + info.dept + "." +
      "</div>";
  }

  el.className = "cp-result";
  el.innerHTML = html;
}

// ========= Construction de la section "Tarifs détaillés" =========

function buildTarifsDetailsFromPostcodes() {
  var el = document.getElementById("tarifsContent");
  if (!el) return;

  var html = "";
  if (APP_CONFIG.ui && APP_CONFIG.ui.tarifsIntro) {
    html += APP_CONFIG.ui.tarifsIntro;
  }

  // Grouper les codes postaux STANDARD par tarifs
  var standardGroups = {};
  Object.keys(STANDARD_BY_CP).forEach(function(cp) {
    var tarif = STANDARD_BY_CP[cp];
    var key = tarif.min + "|" + tarif.fee;
    if (!standardGroups[key]) standardGroups[key] = [];
    standardGroups[key].push(cp);
  });

  // Trier et afficher les tarifs standard
  var standardKeys = Object.keys(standardGroups);
  if (standardKeys.length) {
    html += "<h3>📦 Livraison Standard (en tournée programmée)</h3>";
    standardKeys.sort(function(a,b){
      var pa = a.split("|").map(Number);
      var pb = b.split("|").map(Number);
      if (pa[0] !== pb[0]) return pa[0] - pb[0];
      return pa[1] - pb[1];
    });

    standardKeys.forEach(function(k){
      var parts = k.split("|");
      var minOrder = parts[0];
      var deliveryFee = parts[1];
      var cps = standardGroups[k].sort();
      
      // Affichage compact selon le nombre de codes
      var cpsInfo;
      if (cps.length <= 12) {
        // Afficher tous les codes si peu nombreux
        cpsInfo = "<div style='font-size:14px'><strong>Codes postaux :</strong> " + cps.join(", ") + "</div>";
      } else {
        // Afficher seulement le nombre si trop nombreux
        cpsInfo = "<div style='font-size:14px'><strong>" + cps.length + " codes postaux</strong> éligibles (" + cps[0] + ", " + cps[1] + ", " + cps[2] + "...)</div>";
      }

      html +=
        "<div style='margin-bottom:16px;padding:12px;background:#f3f4f6;border-radius:8px;color:#1f2937'>" +
        "<div style='font-weight:600;margin-bottom:8px'>Commande minimum : " + minOrder + " € | Frais de livraison : " + deliveryFee + " €</div>" +
        cpsInfo +
        "</div>";
    });
  }

  // Grouper les codes postaux EXPRESS par tarifs
  var expressGroups = {};
  Object.keys(EXPRESS_BY_CP).forEach(function(cp) {
    var tarif = EXPRESS_BY_CP[cp];
    var key = tarif.min + "|" + tarif.fee;
    if (!expressGroups[key]) expressGroups[key] = [];
    expressGroups[key].push(cp);
  });

  // Trier et afficher les tarifs express
  var expressKeys = Object.keys(expressGroups);
  if (expressKeys.length) {
    html += "<h3>🚀 Livraison Express (livraison rapide)</h3>";
    expressKeys.sort(function(a,b){
      var pa = a.split("|").map(Number);
      var pb = b.split("|").map(Number);
      if (pa[0] !== pb[0]) return pa[0] - pb[0];
      return pa[1] - pb[1];
    });

    expressKeys.forEach(function(k){
      var parts = k.split("|");
      var minOrder = parts[0];
      var deliveryFee = parts[1];
      var cps = expressGroups[k].sort();
      
      // Affichage compact selon le nombre de codes
      var cpsInfo;
      if (cps.length <= 12) {
        // Afficher tous les codes si peu nombreux
        cpsInfo = "<div style='font-size:14px'><strong>Codes postaux :</strong> " + cps.join(", ") + "</div>";
      } else {
        // Afficher seulement le nombre si trop nombreux
        cpsInfo = "<div style='font-size:14px'><strong>" + cps.length + " codes postaux</strong> éligibles (" + cps[0] + ", " + cps[1] + ", " + cps[2] + "...)</div>";
      }

      html +=
        "<div style='margin-bottom:16px;padding:12px;background:#fff7ed;border-radius:8px;color:#1f2937'>" +
        "<div style='font-weight:600;margin-bottom:8px'>Commande minimum : " + minOrder + " € | Frais de livraison : " + deliveryFee + " €</div>" +
        cpsInfo +
        "</div>";
    });
  }

  // Afficher un message si aucun code postal éligible
  if (standardKeys.length === 0 && expressKeys.length === 0) {
    html += "<p>Aucun code postal éligible pour le moment.</p>";
  }

  el.innerHTML = html;
}

// ========= Carte Leaflet =========

var center = APP_CONFIG.map.center;
var zoom   = APP_CONFIG.map.zoom;

var map = L.map("mapCanvas", {
  zoomControl: true,
  preferCanvas: true
}).setView(center, zoom);

L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
  maxZoom: 19,
  attribution: "© OpenStreetMap"
}).addTo(map);

// contours départements
(APP_CONFIG.departments || []).forEach(function(dep) {
  var url = "https://geo.api.gouv.fr/departements/" + dep + "?format=geojson&geometry=contour";
  fetch(url)
    .then(function(r){ return r.ok ? r.json() : null; })
    .then(function(gj){
      if (!gj) return;
      L.geoJSON(gj, { style:{ color:"#1f2937", weight:2, fillOpacity:0 } }).addTo(map);
    })
    .catch(function(){});
});

function loadCommunesForDepartment(depCode) {
  var url = "https://geo.api.gouv.fr/departements/" + depCode +
            "/communes?fields=nom,codesPostaux,centre,contour&format=geojson&geometry=contour";
  return fetch(url)
    .then(function(r){
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.json();
    })
    .then(function(fc){
      var feats = (fc && fc.features) ? fc.features : [];
      feats.forEach(function(f){
        var name = (f.properties && f.properties.nom) ? f.properties.nom : "Commune";
        var cps  = (f.properties && f.properties.codesPostaux) ? f.properties.codesPostaux : [];
        if (!cps.length) return;

        cps.forEach(function(cp){
          SEEN_POSTCODES.add(cp);
          POSTCODE_TO_CITY[cp] = name;
        });

        var evalR = evaluateCommune(cps);
        
        // Si null, la commune n'est pas éligible, ne pas l'afficher
        if (!evalR) return;
        
        var style = styleForStatus(evalR.status);

        var layer = L.geoJSON(f, { style: style }).addTo(map);

        try {
          var c = turf.centroid(f).geometry.coordinates;
          L.marker([c[1], c[0]], {
            icon: L.divIcon({ className:"leaflet-tooltip lbl", html:name, iconSize:null })
          }).addTo(map);
        } catch(e){}

        layer.bindTooltip(name, {
          sticky:true,
          direction:"center",
          className:"leaflet-tooltip lbl"
        });
        layer.bindPopup(popupHtml(name, cps, evalR.status, evalR.express));
      });
    })
    .catch(function(err){
      console.warn("Échec chargement communes", depCode, err);
    });
}

Promise.all((APP_CONFIG.departments || []).map(loadCommunesForDepartment))
  .then(function(){
    buildTarifsDetailsFromPostcodes();
  });

// ========= Initialisation du module "code postal" =========

(function initCpChecker() {
  var input = document.getElementById("cpInput");
  var btn   = document.getElementById("cpCheckBtn");
  var res   = document.getElementById("cpResult");
  if (!input || !btn || !res) return;

  function runCheck() {
    var info = pricingForPostcode(input.value);
    renderCpResult(info);
  }

  btn.addEventListener("click", runCheck);
  input.addEventListener("keydown", function(e){
    if (e.key === "Enter") runCheck();
  });
})();
