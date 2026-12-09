// ====== À REMPLIR (Supabase > Project Settings > API) ======
const SUPABASE_URL = "https://okbjgwarhiylsreovtit.supabase.co/rest/v1/";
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
async function track(type, prenom) {
  try {
    const loc = await getLocation();
    await fetch(SUPABASE_URL + "/rest/v1/events", {
      method: "POST",
      keepalive: true, // l'envoi continue même si la page change juste après
      headers: Object.assign(supaHeaders(), { "Prefer": "return=minimal" }),
      body: JSON.stringify({
        session_id: getSessionId(),
        prenom: prenom ? String(prenom).slice(0, 50) : null,
        type: type,
        ville: loc.ville,
        region: loc.region,
        pays: loc.pays
      })
    });
  } catch (e) {
    // On ne bloque jamais la page si l'enregistrement échoue
    console.warn("track failed", e);
  }
}
