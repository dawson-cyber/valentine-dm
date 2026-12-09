// ====== À REMPLIR (Supabase > Project Settings > API) ======
const SUPABASE_URL = "https://okbjgwarhiylsreovtit.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_W4qXncgf_HIFDQiDhNjFKQ_7iFemkH6";
// ============================================================

// En-têtes compatibles avec l'ancienne clé (anon, commence par eyJ) et la nouvelle (sb_publishable_...)
function supaHeaders() {
  const h = { "Content-Type": "application/json", "apikey": SUPABASE_ANON_KEY };
  if (SUPABASE_ANON_KEY.startsWith("eyJ")) h["Authorization"] = "Bearer " + SUPABASE_ANON_KEY;
  return h;
}

// Identifiant anonyme d'une personne (reste le même sur son navigateur)
function getSessionId() {
  let id = localStorage.getItem("vt_session");
  if (!id) {
    id = (crypto.randomUUID && crypto.randomUUID()) ||
         Date.now().toString(36) + Math.random().toString(36).slice(2);
    localStorage.setItem("vt_session", id);
  }
  return id;
}

// Localisation approximative (ville/pays via l'adresse IP), mise en cache
async function getLocation() {
  const cached = sessionStorage.getItem("vt_loc");
  if (cached) return JSON.parse(cached);
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 2500);
    const r = await fetch("https://ipwho.is/", { signal: ctrl.signal });
    clearTimeout(timer);
    const d = await r.json();
    const loc = { ville: d.city || null, region: d.region || null, pays: d.country || null };
    sessionStorage.setItem("vt_loc", JSON.stringify(loc));
    return loc;
  } catch (e) {
    return { ville: null, region: null, pays: null };
  }
}

// type = 'visite' | 'oui' | 'non'
// Une ligne par personne : les compteurs augmentent côté Supabase.
// Une "visite" n'est comptée qu'une fois par session (rafraîchir la page ne recompte pas).
async function track(type, prenom) {
  try {
    const loc = await getLocation();
    let nouvelle = false;
    if (type === "visite" && !sessionStorage.getItem("vt_visit")) {
      nouvelle = true;
      sessionStorage.setItem("vt_visit", "1");
    }
    await fetch(SUPABASE_URL + "/rest/v1/rpc/enregistrer", {
      method: "POST",
      keepalive: true, // l'envoi continue même si la page change juste après
      headers: supaHeaders(),
      body: JSON.stringify({
        p_session: getSessionId(),
        p_type: type,
        p_prenom: prenom ? String(prenom).slice(0, 50) : null,
        p_ville: loc.ville,
        p_region: loc.region,
        p_pays: loc.pays,
        p_nouvelle: nouvelle
      })
    });
  } catch (e) {
    // On ne bloque jamais la page si l'enregistrement échoue
    console.warn("track failed", e);
  }
}
