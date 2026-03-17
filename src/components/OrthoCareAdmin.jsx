import { useState, useEffect, useCallback } from "react";
import { AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from "recharts";

const BASE = "https://orthocarebackend-production.up.railway.app";

const api = {
  getUsers:           () => fetch(`${BASE}/auth/users`).then(r => r.json()),
  getUserStats:       () => fetch(`${BASE}/auth/stats`).then(r => r.json()),
  createUser:         (data) => fetch(`${BASE}/auth/users`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) }).then(r => r.json()),
  updateUser:         (id, data) => fetch(`${BASE}/auth/users/${id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) }).then(r => r.json()),
  deleteUser:         (id) => fetch(`${BASE}/auth/users/${id}`, { method: "DELETE" }).then(r => r.json()),
  getAllChecklists:    () => fetch(`${BASE}/api/checklist/all`).then(r => r.json()),
  getChecklistsByUser:(userId) => fetch(`${BASE}/api/checklist/user/${userId}`).then(r => r.json()),
  deleteChecklist:    (id, userId) => fetch(`${BASE}/api/checklist/${id}/${userId}`, { method: "DELETE" }).then(r => r.json()),
  getAllMedicalForms:  () => fetch(`${BASE}/medical`).then(r => r.json()),
  createMedicalForm:  (data) => fetch(`${BASE}/medical`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) }).then(r => r.json()),
  updateMedicalForm:  (id, data) => fetch(`${BASE}/medical/${id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) }).then(r => r.json()),
  deleteMedicalForm:  (id) => fetch(`${BASE}/medical/${id}`, { method: "DELETE" }),
};

// ─── LIGHT BLUE & WHITE THEME ─────────────────────────────────────────────────
const PRIMARY   = "#1e6fff";   // bleu principal
const PRIMARY_L = "#e8f0fe";   // bleu très clair (fond badges, hover)
const PRIMARY_D = "#1557d6";   // bleu foncé (hover boutons)
const BG        = "#f0f4ff";   // fond général légèrement bleuté
const WHITE     = "#ffffff";   // cartes
const BORDER    = "#d0daf5";   // bordures
const TEXT      = "#0f1f4b";   // texte principal (bleu marine)
const MUTED     = "#6b7db3";   // texte secondaire
const SUCCESS   = "#16a34a";
const DANGER    = "#dc2626";
const COLORS    = [PRIMARY, "#06b6d4", "#8b5cf6", "#f59e0b", "#ef4444"];

// ─── REUSABLE ────────────────────────────────────────────────────────────────
const Badge = ({ color, bg, children }) => (
  <span style={{ background: bg || color + "18", color, border: `1px solid ${color}33`, borderRadius: 20, padding: "2px 10px", fontSize: 11, fontWeight: 700, whiteSpace: "nowrap" }}>{children}</span>
);

const BoolBadge = ({ value }) => (
  <span style={{ background: value ? "#dcfce7" : "#fee2e2", color: value ? SUCCESS : DANGER, border: `1px solid ${value ? "#86efac" : "#fca5a5"}`, borderRadius: 20, padding: "2px 10px", fontSize: 11, fontWeight: 700, whiteSpace: "nowrap" }}>
    {value ? "✓ Oui" : "✗ Non"}
  </span>
);

const StatCard = ({ icon, label, value, delta, color, light }) => (
  <div style={{ background: WHITE, border: `1px solid ${BORDER}`, borderRadius: 18, padding: "24px 28px", display: "flex", flexDirection: "column", gap: 8, position: "relative", overflow: "hidden", boxShadow: "0 2px 12px #1e6fff0d" }}>
    <div style={{ position: "absolute", top: -24, right: -24, width: 110, height: 110, borderRadius: "50%", background: (light || color) + "18" }} />
    <div style={{ width: 44, height: 44, borderRadius: 14, background: (light || color) + "18", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 22 }}>{icon}</div>
    <div style={{ color: MUTED, fontSize: 12, fontWeight: 700, letterSpacing: "0.06em", textTransform: "uppercase", marginTop: 4 }}>{label}</div>
    <div style={{ color: color || TEXT, fontSize: 40, fontWeight: 800, lineHeight: 1 }}>{value}</div>
    {delta && <div style={{ color: SUCCESS, fontSize: 12, fontWeight: 700 }}>↑ {delta}</div>}
  </div>
);

const Modal = ({ title, onClose, children, wide }) => (
  <div style={{ position: "fixed", inset: 0, background: "#0f1f4b55", zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center", padding: 20, backdropFilter: "blur(4px)" }}>
    <div style={{ background: WHITE, border: `1px solid ${BORDER}`, borderRadius: 22, width: "100%", maxWidth: wide ? 920 : 720, maxHeight: "92vh", overflow: "auto", padding: 36, boxShadow: "0 20px 60px #1e6fff22" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 28 }}>
        <h2 style={{ color: TEXT, fontSize: 20, fontWeight: 800, margin: 0 }}>{title}</h2>
        <button onClick={onClose} style={{ background: PRIMARY_L, border: "none", color: PRIMARY, fontSize: 20, cursor: "pointer", width: 36, height: 36, borderRadius: 10, fontWeight: 700 }}>×</button>
      </div>
      {children}
    </div>
  </div>
);

const Inp = ({ label, value, onChange, type = "text", required, span }) => (
  <div style={{ display: "flex", flexDirection: "column", gap: 5, gridColumn: span ? `span ${span}` : undefined }}>
    <label style={{ color: MUTED, fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.06em" }}>
      {label}{required && <span style={{ color: DANGER }}> *</span>}
    </label>
    <input type={type} value={value ?? ""} onChange={e => onChange(e.target.value)}
      style={{ background: BG, border: `1px solid ${BORDER}`, borderRadius: 10, padding: "9px 13px", color: TEXT, fontSize: 13, outline: "none", transition: "border 0.2s" }}
      onFocus={e => e.target.style.border = `1px solid ${PRIMARY}`}
      onBlur={e => e.target.style.border = `1px solid ${BORDER}`}
    />
  </div>
);

const Sel = ({ label, value, onChange, options }) => (
  <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
    <label style={{ color: MUTED, fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.06em" }}>{label}</label>
    <select value={value ?? ""} onChange={e => onChange(e.target.value)}
      style={{ background: BG, border: `1px solid ${BORDER}`, borderRadius: 10, padding: "9px 13px", color: TEXT, fontSize: 13, outline: "none" }}>
      {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  </div>
);

const Chk = ({ label, checked, onChange }) => (
  <label style={{ display: "flex", alignItems: "center", gap: 9, cursor: "pointer", color: TEXT, fontSize: 13, fontWeight: 500 }}>
    <input type="checkbox" checked={!!checked} onChange={e => onChange(e.target.checked)} style={{ width: 16, height: 16, accentColor: PRIMARY }} />
    {label}
  </label>
);

const Btn = ({ onClick, children, variant = "primary", small, disabled }) => {
  const S = {
    primary: { background: PRIMARY, color: WHITE, border: "none", boxShadow: `0 2px 8px ${PRIMARY}44` },
    danger:  { background: "#fee2e2", color: DANGER, border: `1px solid #fca5a5` },
    ghost:   { background: WHITE, color: MUTED, border: `1px solid ${BORDER}` },
  };
  return (
    <button onClick={onClick} disabled={disabled}
      style={{ ...S[variant], borderRadius: 10, padding: small ? "5px 13px" : "10px 22px", fontSize: small ? 11 : 14, fontWeight: 700, cursor: disabled ? "not-allowed" : "pointer", opacity: disabled ? 0.5 : 1, fontFamily: "inherit", transition: "all 0.15s" }}>
      {children}
    </button>
  );
};

const SectionH = ({ children }) => (
  <div style={{ color: PRIMARY, fontSize: 11, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.08em", padding: "10px 0 6px", borderBottom: `2px solid ${PRIMARY_L}`, marginBottom: 12, gridColumn: "span 3" }}>{children}</div>
);

const TH = ({ children }) => (
  <th style={{ padding: "13px 16px", textAlign: "left", color: PRIMARY, fontSize: 11, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.05em", whiteSpace: "nowrap", borderBottom: `2px solid ${PRIMARY_L}`, background: WHITE, position: "sticky", top: 0, zIndex: 1 }}>{children}</th>
);

const TD = ({ children, muted, bold, center }) => (
  <td style={{ padding: "11px 16px", color: bold ? TEXT : muted ? MUTED : TEXT, fontSize: 13, fontWeight: bold ? 700 : 400, whiteSpace: "nowrap", borderBottom: `1px solid ${BORDER}`, textAlign: center ? "center" : "left" }}>
    {children ?? <span style={{ color: "#c7d2f0" }}>—</span>}
  </td>
);

const TABS = [
  { id: "dashboard",  label: "Dashboard",        icon: "📊" },
  { id: "users",      label: "Utilisateurs",      icon: "👥" },
  { id: "checklists", label: "Checklists",        icon: "✅" },
  { id: "medical",    label: "Dossiers Médicaux", icon: "🏥" },
];

const CL_SECTIONS = [
  { label: "Accueil & Évaluation", fields: [
    { key: "identiteConfirmee",      label: "Identité confirmée" },
    { key: "allergieMedicamenteuse", label: "Allergie médicamenteuse" },
    { key: "allergieMateriel",       label: "Allergie matériel" },
  ]},
  { label: "Préparation Administrative", fields: [
    { key: "consentementVerifie", label: "Consentement vérifié" },
    { key: "biaisAdmission",      label: "Biais admission" },
    { key: "dossierComplet",      label: "Dossier complet" },
    { key: "informationPatient",  label: "Information patient" },
    { key: "dossierSoins",        label: "Dossier soins" },
  ]},
  { label: "Contrôle Prescriptions", fields: [
    { key: "arretAnticoagulant",              label: "Arrêt anticoagulant" },
    { key: "arretAntiagregantsPlaquettaires", label: "Arrêt antiagrégants" },
    { key: "arretAINS",                       label: "Arrêt AINS" },
    { key: "arretAntidiabetiqueOral",         label: "Arrêt antidiabétique" },
    { key: "ajustementInsuline",              label: "Ajustement insuline" },
    { key: "ajustementCorticoides",           label: "Ajustement corticoïdes" },
    { key: "autreTraitement",                 label: "Autre traitement" },
    { key: "premedication",                   label: "Prémédication" },
    { key: "perfusionsPrescrites",            label: "Perfusions prescrites" },
    { key: "nebulisationOxygenotherapie",     label: "Nébulisation/O2" },
    { key: "transfusionSanguine",             label: "Transfusion sanguine" },
  ]},
  { label: "Préparation Physique", fields: [
    { key: "jeunConfirme",                label: "Jeûn confirmé" },
    { key: "examensComplementaires",      label: "Examens complémentaires" },
    { key: "preparationCutanee",          label: "Préparation cutanée" },
    { key: "doucheAntiseptique",          label: "Douche antiseptique" },
    { key: "habillagePatient",            label: "Habillage patient" },
    { key: "surveillanceParametresVitaux",label: "Paramètres vitaux" },
  ]},
  { label: "Salle Opératoire", fields: [
    { key: "materielSterile",      label: "Matériel stérile" },
    { key: "epi",                  label: "EPI" },
    { key: "systemeAspiration",    label: "Système aspiration" },
    { key: "garrouPneumatique",    label: "Garrot pneumatique" },
    { key: "bistouriElectrique",   label: "Bistouri électrique" },
    { key: "tableOperatoire",      label: "Table opératoire" },
    { key: "scialytique",          label: "Scialytique" },
    { key: "scope",                label: "Scope" },
    { key: "checklistDMI",         label: "Checklist DMI" },
    { key: "coordinationMateriel", label: "Coordination matériel" },
  ]},
  { label: "Au Bloc", fields: [
    { key: "preparationChariot",       label: "Préparation chariot" },
    { key: "accueilPatient",           label: "Accueil patient" },
    { key: "verificationIdentite",     label: "Vérification identité" },
    { key: "concordanceDossier",       label: "Concordance dossier" },
    { key: "consentementLibreEclaire", label: "Consentement éclairé" },
    { key: "confirmationIntervention", label: "Confirmation intervention" },
    { key: "documentationDisponible",  label: "Documentation disponible" },
    { key: "retraitBijoux",            label: "Retrait bijoux" },
    { key: "retraitProteses",          label: "Retrait prothèses" },
    { key: "retraitLunettes",          label: "Retrait lunettes" },
    { key: "jeunConfirmeBloc",         label: "Jeûn confirmé (bloc)" },
    { key: "priseEnChargePsy",         label: "Prise en charge psy" },
    { key: "positionnementPatient",    label: "Positionnement patient" },
    { key: "assistanceMedecin",        label: "Assistance médecin" },
    { key: "collaborationEquipe",      label: "Collaboration équipe" },
  ]},
  { label: "Per-Opératoire", fields: [
    { key: "realisationPansement", label: "Réalisation pansement" },
    { key: "interventionIncident", label: "Intervention incident" },
  ]},
  { label: "Post-Opératoire", fields: [
    { key: "gestionComptageMatériel", label: "Comptage matériel" },
    { key: "tracabiliteRegistre",     label: "Traçabilité registre" },
    { key: "declarationIncident",     label: "Déclaration incident" },
    { key: "sterilisationMateriel",   label: "Stérilisation matériel" },
    { key: "surveillanceTransport",   label: "Surveillance transport" },
  ]},
  { label: "Surveillance Immédiate", fields: [
    { key: "verificationConstantes",  label: "Vérification constantes" },
    { key: "surveillancePansement",   label: "Surveillance pansement" },
    { key: "surveillanceDrains",      label: "Surveillance drains" },
    { key: "evaluationDouleur",       label: "Évaluation douleur" },
    { key: "surveillanceBiologique",  label: "Surveillance biologique" },
    { key: "perfusionTransfusion",    label: "Perfusion/transfusion" },
    { key: "medicationPrescrite",     label: "Médication prescrite" },
    { key: "accompagnementLever",     label: "Accompagnement lever" },
    { key: "surveillanceAutonomie",   label: "Surveillance autonomie" },
    { key: "aideSoinsHygiene",        label: "Aide soins hygiène" },
  ]},
];

// ─── USER MODAL ───────────────────────────────────────────────────────────────
const UserModal = ({ user, onClose, onSave }) => {
  const [d, setD] = useState(user || { name: "", email: "", role: "USER", activated: false, password: "" });
  const [saving, setSaving] = useState(false);
  const set = (k, v) => setD(p => ({ ...p, [k]: v }));
  const handleSave = async () => { if (!d.email) { alert("Email requis"); return; } setSaving(true); await onSave(d); setSaving(false); };
  return (
    <Modal title={user ? `Modifier — ${user.name || user.email}` : "Nouvel Utilisateur"} onClose={onClose}>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
        <Inp label="Nom" value={d.name} onChange={v => set("name", v)} />
        <Inp label="Email" value={d.email} onChange={v => set("email", v)} required type="email" />
        <Sel label="Rôle" value={d.role} onChange={v => set("role", v)} options={[{ value: "USER", label: "Utilisateur" }, { value: "ADMIN", label: "Administrateur" }]} />
        {!user && <Inp label="Mot de passe" type="password" value={d.password} onChange={v => set("password", v)} />}
        <div style={{ gridColumn: "span 2" }}><Chk label="Compte activé" checked={d.activated} onChange={v => set("activated", v)} /></div>
      </div>
      <div style={{ display: "flex", justifyContent: "flex-end", gap: 12, marginTop: 24 }}>
        <Btn variant="ghost" onClick={onClose}>Annuler</Btn>
        <Btn onClick={handleSave} disabled={saving}>{saving ? "Enregistrement..." : "Enregistrer"}</Btn>
      </div>
    </Modal>
  );
};

// ─── MEDICAL FORM MODAL ───────────────────────────────────────────────────────
const MedicalModal = ({ form, onClose, onSave }) => {
  const empty = { nom: "", prenom: "", sexe: "", age: "", nationalite: "", matricule: "", service: "", codeService: "", lit: "", residence: "", telephone: "", etatCivil: "", groupeSanguin: "", poids: "", taille: "", allergie: false, allergieDetails: "", dateNaissance: "", dateHospitalisation: "", motifHospitalisation: "", diagnosticMedical: "", diagnosticChirurgical: "", autreIntervention: "", dateIntervention: "", antecedentsMedicaux: "", antecedentsChirurgicaux: "", kinesitherapie: false, traitements: [] };
  const [d, setD] = useState(form ? { ...form, dateNaissance: form.dateNaissance?.slice(0, 10) || "", dateHospitalisation: form.dateHospitalisation?.slice(0, 10) || "", dateIntervention: form.dateIntervention?.slice(0, 10) || "" } : empty);
  const [saving, setSaving] = useState(false);
  const set = (k, v) => setD(p => ({ ...p, [k]: v }));
  const addT = () => setD(p => ({ ...p, traitements: [...(p.traitements || []), { traitement: "", dose: "" }] }));
  const remT = (i) => setD(p => ({ ...p, traitements: p.traitements.filter((_, x) => x !== i) }));
  const setT = (i, k, v) => setD(p => { const t = [...p.traitements]; t[i] = { ...t[i], [k]: v }; return { ...p, traitements: t }; });
  const handleSave = async () => { if (!d.nom || !d.prenom) { alert("Nom et prénom requis"); return; } setSaving(true); await onSave(d); setSaving(false); };

  return (
    <Modal title={form ? "Modifier Dossier Médical" : "Nouveau Dossier Médical"} onClose={onClose} wide>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 14 }}>
        <SectionH>Coordonnées</SectionH>
        <Inp label="Nom" value={d.nom} onChange={v => set("nom", v)} required />
        <Inp label="Prénom" value={d.prenom} onChange={v => set("prenom", v)} required />
        <Inp label="Sexe" value={d.sexe} onChange={v => set("sexe", v)} />
        <Inp label="Date de naissance" type="date" value={d.dateNaissance} onChange={v => set("dateNaissance", v)} />
        <Inp label="Âge" type="number" value={d.age} onChange={v => set("age", v)} />
        <Inp label="Nationalité" value={d.nationalite} onChange={v => set("nationalite", v)} />
        <Inp label="Matricule" value={d.matricule} onChange={v => set("matricule", v)} />
        <Inp label="Service" value={d.service} onChange={v => set("service", v)} />
        <Inp label="Code Service" value={d.codeService} onChange={v => set("codeService", v)} />
        <Inp label="Lit" value={d.lit} onChange={v => set("lit", v)} />
        <Inp label="Résidence" value={d.residence} onChange={v => set("residence", v)} />
        <Inp label="Téléphone" value={d.telephone} onChange={v => set("telephone", v)} />
        <Inp label="État Civil" value={d.etatCivil} onChange={v => set("etatCivil", v)} />
        <Inp label="Groupe Sanguin" value={d.groupeSanguin} onChange={v => set("groupeSanguin", v)} />
        <Inp label="Poids (kg)" type="number" value={d.poids} onChange={v => set("poids", v)} />
        <Inp label="Taille (cm)" type="number" value={d.taille} onChange={v => set("taille", v)} />
        <div><Chk label="Allergie" checked={d.allergie} onChange={v => set("allergie", v)} /></div>
        {d.allergie && <Inp label="Détails allergie" value={d.allergieDetails} onChange={v => set("allergieDetails", v)} span={2} />}

        <SectionH>Hospitalisation</SectionH>
        <Inp label="Date hospitalisation" type="date" value={d.dateHospitalisation} onChange={v => set("dateHospitalisation", v)} />
        <Inp label="Motif hospitalisation" value={d.motifHospitalisation} onChange={v => set("motifHospitalisation", v)} span={2} />
        <Inp label="Diagnostic médical" value={d.diagnosticMedical} onChange={v => set("diagnosticMedical", v)} />
        <Inp label="Diagnostic chirurgical" value={d.diagnosticChirurgical} onChange={v => set("diagnosticChirurgical", v)} />
        <Inp label="Autre intervention" value={d.autreIntervention} onChange={v => set("autreIntervention", v)} />
        <Inp label="Date intervention" type="date" value={d.dateIntervention} onChange={v => set("dateIntervention", v)} />

        <SectionH>Antécédents & Rééducation</SectionH>
        <Inp label="Antécédents médicaux" value={d.antecedentsMedicaux} onChange={v => set("antecedentsMedicaux", v)} span={3} />
        <Inp label="Antécédents chirurgicaux" value={d.antecedentsChirurgicaux} onChange={v => set("antecedentsChirurgicaux", v)} span={3} />
        <div style={{ gridColumn: "span 3" }}><Chk label="Kinésithérapie prescrite" checked={d.kinesitherapie} onChange={v => set("kinesitherapie", v)} /></div>
      </div>

      <div style={{ marginTop: 20 }}>
        <div style={{ color: PRIMARY, fontSize: 11, fontWeight: 800, textTransform: "uppercase", marginBottom: 10, borderBottom: `2px solid ${PRIMARY_L}`, paddingBottom: 6 }}>Traitements</div>
        {(d.traitements || []).map((t, i) => (
          <div key={i} style={{ display: "grid", gridTemplateColumns: "1fr 1fr auto", gap: 10, marginBottom: 8, alignItems: "end", background: BG, padding: 12, borderRadius: 10, border: `1px solid ${BORDER}` }}>
            <Inp label="Traitement" value={t.traitement} onChange={v => setT(i, "traitement", v)} />
            <Inp label="Dose" value={t.dose} onChange={v => setT(i, "dose", v)} />
            <Btn variant="danger" small onClick={() => remT(i)}>✕</Btn>
          </div>
        ))}
        <Btn variant="ghost" small onClick={addT}>+ Ajouter traitement</Btn>
      </div>

      <div style={{ display: "flex", justifyContent: "flex-end", gap: 12, marginTop: 24 }}>
        <Btn variant="ghost" onClick={onClose}>Annuler</Btn>
        <Btn onClick={handleSave} disabled={saving}>{saving ? "Enregistrement..." : "Enregistrer"}</Btn>
      </div>
    </Modal>
  );
};

// ─── MEDICAL DETAIL MODAL ─────────────────────────────────────────────────────
const MedicalDetailModal = ({ form, onClose }) => {
  const row = (label, value) => (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", padding: "7px 0", borderBottom: `1px solid ${PRIMARY_L}` }}>
      <span style={{ color: MUTED, fontSize: 12, fontWeight: 600, minWidth: 140 }}>{label}</span>
      <span style={{ color: TEXT, fontSize: 13, textAlign: "right", maxWidth: 220 }}>{value != null && value !== "" ? String(value) : <span style={{ color: "#c7d2f0" }}>—</span>}</span>
    </div>
  );
  const brow = (label, value) => (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "7px 0", borderBottom: `1px solid ${PRIMARY_L}` }}>
      <span style={{ color: MUTED, fontSize: 12, fontWeight: 600 }}>{label}</span>
      <BoolBadge value={value} />
    </div>
  );
  const Section = ({ title, children }) => (
    <div style={{ background: BG, borderRadius: 14, padding: 16, border: `1px solid ${BORDER}` }}>
      <div style={{ color: PRIMARY, fontSize: 11, fontWeight: 800, textTransform: "uppercase", marginBottom: 10, letterSpacing: "0.06em" }}>{title}</div>
      {children}
    </div>
  );
  return (
    <Modal title={`Dossier — ${form.nom} ${form.prenom}`} onClose={onClose} wide>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
        <Section title="Coordonnées">
          {row("ID", "#" + form.id)} {row("Nom", form.nom)} {row("Prénom", form.prenom)}
          {row("Sexe", form.sexe)} {row("Âge", form.age)}
          {row("Date naissance", form.dateNaissance ? new Date(form.dateNaissance).toLocaleDateString("fr-FR") : null)}
          {row("Nationalité", form.nationalite)} {row("Matricule", form.matricule)}
          {row("Service", form.service)} {row("Code service", form.codeService)}
          {row("Lit", form.lit)} {row("Résidence", form.residence)}
          {row("Téléphone", form.telephone)} {row("État civil", form.etatCivil)}
          {row("Groupe sanguin", form.groupeSanguin)}
          {row("Poids", form.poids ? form.poids + " kg" : null)}
          {row("Taille", form.taille ? form.taille + " cm" : null)}
          {brow("Allergie", form.allergie)}
          {form.allergie && row("Détails allergie", form.allergieDetails)}
          {row("Couverture sociale", Array.isArray(form.couvertureSociale) ? form.couvertureSociale.join(", ") : form.couvertureSociale)}
        </Section>
        <Section title="Hospitalisation">
          {row("Date hospitalisation", form.dateHospitalisation ? new Date(form.dateHospitalisation).toLocaleDateString("fr-FR") : null)}
          {row("Motif", form.motifHospitalisation)}
          {row("Diagnostic médical", form.diagnosticMedical)}
          {row("Diagnostic chirurgical", form.diagnosticChirurgical)}
          {row("Membres concernés", Array.isArray(form.membreConcerne) ? form.membreConcerne.join(", ") : form.membreConcerne)}
          {row("Type intervention", Array.isArray(form.typeIntervention) ? form.typeIntervention.join(", ") : form.typeIntervention)}
          {row("Autre intervention", form.autreIntervention)}
          {row("Date intervention", form.dateIntervention ? new Date(form.dateIntervention).toLocaleDateString("fr-FR") : null)}
          {row("Type anesthésie", Array.isArray(form.typeAnesthesie) ? form.typeAnesthesie.join(", ") : form.typeAnesthesie)}
          {row("Dispositif placé", Array.isArray(form.dispositifPlace) ? form.dispositifPlace.join(", ") : form.dispositifPlace)}
        </Section>
        <Section title="Antécédents & Rééducation">
          {row("Antécédents médicaux", form.antecedentsMedicaux)}
          {row("Antécédents chirurgicaux", form.antecedentsChirurgicaux)}
          {brow("Kinésithérapie", form.kinesitherapie)}
        </Section>
        <Section title={`Traitements (${(form.traitements || []).length})`}>
          {(form.traitements || []).length === 0 ? <div style={{ color: MUTED, fontSize: 13 }}>Aucun traitement</div> :
            (form.traitements || []).map((t, i) => (
              <div key={i} style={{ padding: "6px 0", borderBottom: `1px solid ${PRIMARY_L}` }}>
                <span style={{ color: TEXT, fontWeight: 700, fontSize: 13 }}>{t.traitement}</span>
                <span style={{ color: MUTED, fontSize: 12, marginLeft: 12 }}>Dose: {t.dose}</span>
              </div>
            ))
          }
        </Section>
        <Section title="Système">
          {row("Créé le", new Date(form.createdAt).toLocaleString("fr-FR"))}
          {row("Modifié le", new Date(form.updatedAt).toLocaleString("fr-FR"))}
          {row("User ID", form.userId)}
        </Section>
      </div>
    </Modal>
  );
};

// ─── CHECKLIST DETAIL MODAL ───────────────────────────────────────────────────
const ChecklistDetailModal = ({ checklist, onClose }) => (
  <Modal title={`Checklist #${checklist.id} — User ${checklist.userId}`} onClose={onClose} wide>
    <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 12, marginBottom: 20 }}>
      {[
        { label: "Type intervention",   key: "typeIntervention" },
        { label: "Côté à opérer",       key: "coteOperer" },
        { label: "Autre côté",          key: "autreCote" },
        { label: "État site opératoire",key: "etatSiteOperatoire" },
        { label: "Examen pré-AG",       key: "examenPreAG" },
        { label: "Date", key: "date", fmt: v => new Date(v || checklist.createdAt).toLocaleString("fr-FR") },
      ].map(f => (
        <div key={f.key} style={{ background: BG, borderRadius: 10, padding: 12, border: `1px solid ${BORDER}` }}>
          <div style={{ color: MUTED, fontSize: 11, fontWeight: 700, textTransform: "uppercase", marginBottom: 4 }}>{f.label}</div>
          <div style={{ color: TEXT, fontSize: 13, fontWeight: 600 }}>{f.fmt ? f.fmt(checklist[f.key]) : (checklist[f.key] || <span style={{ color: "#c7d2f0" }}>—</span>)}</div>
        </div>
      ))}
    </div>
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
      {CL_SECTIONS.map(section => (
        <div key={section.label} style={{ background: BG, borderRadius: 14, padding: 14, border: `1px solid ${BORDER}` }}>
          <div style={{ color: PRIMARY, fontSize: 11, fontWeight: 800, textTransform: "uppercase", marginBottom: 10, letterSpacing: "0.06em" }}>{section.label}</div>
          {section.fields.map(f => (
            <div key={f.key} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "5px 0", borderBottom: `1px solid ${PRIMARY_L}` }}>
              <span style={{ color: MUTED, fontSize: 12 }}>{f.label}</span>
              <BoolBadge value={checklist[f.key]} />
            </div>
          ))}
        </div>
      ))}
    </div>
  </Modal>
);

// ─── MAIN ─────────────────────────────────────────────────────────────────────
export default function OrthoCareAdmin() {
  const [tab, setTab]               = useState("dashboard");
  const [users, setUsers]           = useState([]);
  const [checklists, setChecklists] = useState([]);
  const [medicalForms, setMedicalForms] = useState([]);
  const [userStats, setUserStats]   = useState(null);
  const [loading, setLoading]       = useState(true);
  const [modal, setModal]           = useState(null);
  const [search, setSearch]         = useState("");
  const [notify, setNotify]         = useState(null);

  const showNotify = (msg, type = "success") => { setNotify({ msg, type }); setTimeout(() => setNotify(null), 3000); };

  const loadData = useCallback(async () => {
    setLoading(true);
    const [uR, sR, cR, mR] = await Promise.allSettled([api.getUsers(), api.getUserStats(), api.getAllChecklists(), api.getAllMedicalForms()]);
    if (uR.status === "fulfilled" && uR.value?.data) setUsers(uR.value.data);
    if (sR.status === "fulfilled" && sR.value?.data) setUserStats(sR.value.data);
    if (cR.status === "fulfilled") { const v = cR.value; setChecklists(v?.data || (Array.isArray(v) ? v : [])); }
    if (mR.status === "fulfilled" && mR.value?.data) setMedicalForms(mR.value.data);
    setLoading(false);
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  const stats = { users: userStats?.totalUsers ?? users.length, activeUsers: userStats?.activeUsers ?? users.filter(u => u.activated).length, checklists: checklists.length, medicalForms: medicalForms.length };

  const byMonth = medicalForms.reduce((a, f) => { const k = new Date(f.createdAt).toLocaleDateString("fr-FR", { month: "short", year: "2-digit" }); a[k] = (a[k] || 0) + 1; return a; }, {});
  const clByMonth = checklists.reduce((a, c) => { const k = new Date(c.createdAt || c.date).toLocaleDateString("fr-FR", { month: "short", year: "2-digit" }); a[k] = (a[k] || 0) + 1; return a; }, {});
  const allMonths = [...new Set([...Object.keys(byMonth), ...Object.keys(clByMonth)])].slice(-6);
  const monthlyData = allMonths.length > 0 ? allMonths.map(m => ({ month: m, dossiers: byMonth[m] || 0, checklists: clByMonth[m] || 0 })) : [{ month: "Actuel", dossiers: medicalForms.length, checklists: checklists.length }];
  const roleData = [{ name: "Admin", value: userStats?.adminUsers ?? users.filter(u => u.role === "ADMIN").length }, { name: "Utilisateur", value: userStats?.normalUsers ?? users.filter(u => u.role === "USER").length }];
  const allergyData = [{ name: "Avec allergie", value: medicalForms.filter(f => f.allergie).length }, { name: "Sans allergie", value: medicalForms.filter(f => !f.allergie).length }];
  const serviceData = Object.entries(medicalForms.reduce((a, f) => { const s = f.service || "Non spécifié"; a[s] = (a[s] || 0) + 1; return a; }, {})).map(([service, count]) => ({ service, count }));

  const handleSaveUser = async (data) => {
    try {
      const res = data.id ? await api.updateUser(data.id, data) : await api.createUser(data);
      if (res.success) { data.id ? setUsers(p => p.map(u => u.id === data.id ? res.data : u)) : setUsers(p => [res.data, ...p]); showNotify(data.id ? "Utilisateur mis à jour" : "Utilisateur créé"); }
      else showNotify(res.error || "Erreur", "error");
    } catch { showNotify("Erreur serveur", "error"); }
    setModal(null);
  };
  const handleDeleteUser = async (id) => {
    if (!window.confirm("Supprimer cet utilisateur ?")) return;
    const res = await api.deleteUser(id);
    if (res.success) { setUsers(p => p.filter(u => u.id !== id)); showNotify("Utilisateur supprimé"); }
    else showNotify(res.error || "Erreur", "error");
  };
  const handleSaveMedical = async (data) => {
    try {
      const res = data.id ? await api.updateMedicalForm(data.id, data) : await api.createMedicalForm(data);
      if (res.success) { data.id ? setMedicalForms(p => p.map(f => f.id === data.id ? res.data : f)) : setMedicalForms(p => [res.data, ...p]); showNotify(data.id ? "Dossier mis à jour" : "Dossier créé"); }
      else showNotify("Erreur", "error");
    } catch { showNotify("Erreur serveur", "error"); }
    setModal(null);
  };
  const handleDeleteMedical = async (id) => {
    if (!window.confirm("Supprimer ce dossier ?")) return;
    await api.deleteMedicalForm(id);
    setMedicalForms(p => p.filter(f => f.id !== id));
    showNotify("Dossier supprimé");
  };
  const handleDeleteChecklist = async (id, userId) => {
    if (!window.confirm("Supprimer cette checklist ?")) return;
    await api.deleteChecklist(id, userId);
    setChecklists(p => p.filter(c => c.id !== id));
    showNotify("Checklist supprimée");
  };

  const filteredUsers   = users.filter(u => `${u.name || ""} ${u.email}`.toLowerCase().includes(search.toLowerCase()));
  const filteredMedical = medicalForms.filter(f => `${f.nom} ${f.prenom} ${f.service || ""} ${f.diagnosticMedical || ""}`.toLowerCase().includes(search.toLowerCase()));
  const filteredChecks  = checklists.filter(c => `${c.id} ${c.typeIntervention || ""} ${c.userId}`.toLowerCase().includes(search.toLowerCase()));

  const TT = { contentStyle: { background: WHITE, border: `1px solid ${BORDER}`, borderRadius: 10, color: TEXT, boxShadow: "0 4px 20px #1e6fff22" } };

  // ─── DASHBOARD ────────────────────────────────────────────────────────────
  const renderDashboard = () => (
    <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))", gap: 16 }}>
        <StatCard icon="👥" label="Utilisateurs"   value={stats.users}        delta={`${stats.activeUsers} actifs`} color={PRIMARY} />
        <StatCard icon="✅" label="Checklists"     value={stats.checklists}    color="#06b6d4" />
        <StatCard icon="🗂️" label="Dossiers"       value={stats.medicalForms} color="#8b5cf6" />
        <StatCard icon="⚠️" label="Avec Allergies" value={medicalForms.filter(f => f.allergie).length} color="#f59e0b" />
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: 16 }}>
        <div style={{ background: WHITE, border: `1px solid ${BORDER}`, borderRadius: 18, padding: 24, boxShadow: "0 2px 12px #1e6fff0d" }}>
          <h3 style={{ color: TEXT, marginBottom: 20, fontSize: 15, fontWeight: 800 }}>Activité Mensuelle</h3>
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={monthlyData}>
              <defs>
                <linearGradient id="gd" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor={PRIMARY} stopOpacity={0.25} /><stop offset="95%" stopColor={PRIMARY} stopOpacity={0} /></linearGradient>
                <linearGradient id="gb" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.25} /><stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} /></linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke={BORDER} />
              <XAxis dataKey="month" stroke={MUTED} tick={{ fill: MUTED, fontSize: 12 }} />
              <YAxis stroke={MUTED} tick={{ fill: MUTED, fontSize: 12 }} />
              <Tooltip {...TT} />
              <Legend />
              <Area type="monotone" dataKey="dossiers"   name="Dossiers"   stroke={PRIMARY}   fill="url(#gd)" strokeWidth={2} />
              <Area type="monotone" dataKey="checklists" name="Checklists" stroke="#8b5cf6" fill="url(#gb)" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {[{ title: "Rôles", data: roleData, colors: [PRIMARY, "#06b6d4"] }, { title: "Allergies", data: allergyData, colors: [DANGER, SUCCESS] }].map(({ title, data, colors }) => (
            <div key={title} style={{ background: WHITE, border: `1px solid ${BORDER}`, borderRadius: 18, padding: 20, boxShadow: "0 2px 12px #1e6fff0d" }}>
              <h3 style={{ color: TEXT, marginBottom: 14, fontSize: 14, fontWeight: 800 }}>{title}</h3>
              <ResponsiveContainer width="100%" height={100}>
                <PieChart><Pie data={data.filter(d => d.value > 0)} cx="50%" cy="50%" innerRadius={28} outerRadius={44} dataKey="value" nameKey="name">
                  {data.map((_, i) => <Cell key={i} fill={colors[i]} />)}
                </Pie><Tooltip {...TT} /><Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 11, color: MUTED }} /></PieChart>
              </ResponsiveContainer>
            </div>
          ))}
        </div>
      </div>

      <div style={{ background: WHITE, border: `1px solid ${BORDER}`, borderRadius: 18, padding: 24, boxShadow: "0 2px 12px #1e6fff0d" }}>
        <h3 style={{ color: TEXT, marginBottom: 20, fontSize: 15, fontWeight: 800 }}>Dossiers par Service</h3>
        {serviceData.length === 0 ? <div style={{ color: MUTED, textAlign: "center", padding: 30 }}>Aucune donnée</div> : (
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={serviceData}>
              <CartesianGrid strokeDasharray="3 3" stroke={BORDER} />
              <XAxis dataKey="service" stroke={MUTED} tick={{ fill: MUTED, fontSize: 12 }} />
              <YAxis stroke={MUTED} tick={{ fill: MUTED, fontSize: 12 }} />
              <Tooltip {...TT} />
              <Bar dataKey="count" name="Dossiers" fill={PRIMARY} radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );

  // ─── USERS ────────────────────────────────────────────────────────────────
  const renderUsers = () => (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
        <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
          <input placeholder="Rechercher..." value={search} onChange={e => setSearch(e.target.value)}
            style={{ background: WHITE, border: `1px solid ${BORDER}`, borderRadius: 10, padding: "10px 16px", color: TEXT, fontSize: 14, width: 280, outline: "none" }} />
          <Badge color={PRIMARY}>{filteredUsers.length} utilisateurs</Badge>
        </div>
        <Btn onClick={() => setModal({ type: "userForm", data: null })}>+ Nouvel Utilisateur</Btn>
      </div>
      <div style={{ background: WHITE, border: `1px solid ${BORDER}`, borderRadius: 18, overflow: "auto", boxShadow: "0 2px 12px #1e6fff0d" }}>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead><tr>{["ID", "Nom", "Email", "Téléphone", "Rôle", "Statut", "Créé le", "Modifié le", "Actions"].map(h => <TH key={h}>{h}</TH>)}</tr></thead>
          <tbody>
            {filteredUsers.length === 0 ? <tr><td colSpan={9} style={{ padding: 40, textAlign: "center", color: MUTED }}>Aucun utilisateur</td></tr>
              : filteredUsers.map((u, i) => (
                <tr key={u.id} style={{ background: i % 2 === 0 ? WHITE : BG }} onMouseEnter={e => e.currentTarget.style.background = PRIMARY_L} onMouseLeave={e => e.currentTarget.style.background = i % 2 === 0 ? WHITE : BG}>
                  <TD muted>#{u.id}</TD>
                  <TD bold>{u.name || "—"}</TD>
                  <TD muted>{u.email}</TD>
                  <TD muted>{u.phone || "—"}</TD>
                  <TD><Badge color={u.role === "ADMIN" ? "#f59e0b" : PRIMARY}>{u.role}</Badge></TD>
                  <TD><Badge color={u.activated ? SUCCESS : DANGER}>{u.activated ? "Actif" : "Inactif"}</Badge></TD>
                  <TD muted>{new Date(u.createdAt).toLocaleDateString("fr-FR")}</TD>
                  <TD muted>{new Date(u.updatedAt).toLocaleDateString("fr-FR")}</TD>
                  <TD><div style={{ display: "flex", gap: 6 }}>
                    <Btn small onClick={() => setModal({ type: "userForm", data: u })}>Modifier</Btn>
                    <Btn small variant="ghost" onClick={() => { api.getChecklistsByUser(u.id).then(cl => { setChecklists(Array.isArray(cl) ? cl : (cl?.data || [])); setModal({ type: "userChecklists", data: u }); }); }}>Checklists</Btn>
                    <Btn small variant="danger" onClick={() => handleDeleteUser(u.id)}>Suppr.</Btn>
                  </div></TD>
                </tr>
              ))}
          </tbody>
        </table>
      </div>
    </div>
  );

  // ─── CHECKLISTS — TOUTES COLONNES ─────────────────────────────────────────
  const renderChecklists = () => {
    const allBool = CL_SECTIONS.flatMap(s => s.fields);
    return (
      <div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
          <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
            <input placeholder="Rechercher..." value={search} onChange={e => setSearch(e.target.value)}
              style={{ background: WHITE, border: `1px solid ${BORDER}`, borderRadius: 10, padding: "10px 16px", color: TEXT, fontSize: 14, width: 280, outline: "none" }} />
            <Badge color="#06b6d4">{filteredChecks.length} checklists</Badge>
          </div>
        </div>
        {filteredChecks.length === 0 ? (
          <div style={{ background: WHITE, border: `1px solid ${BORDER}`, borderRadius: 18, padding: 60, textAlign: "center", color: MUTED }}>
            <div style={{ fontSize: 48, marginBottom: 12 }}>✅</div>
            <div style={{ fontSize: 16, fontWeight: 600, color: TEXT }}>Aucune checklist trouvée</div>
          </div>
        ) : (
          <div style={{ background: WHITE, border: `1px solid ${BORDER}`, borderRadius: 18, overflow: "auto", maxHeight: "70vh", boxShadow: "0 2px 12px #1e6fff0d" }}>
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead><tr>
                <TH>ID</TH><TH>User ID</TH><TH>Date</TH>
                <TH>Type Intervention</TH><TH>Côté Opérer</TH><TH>Autre Côté</TH><TH>État Site Op.</TH><TH>Examen Pré-AG</TH>
                {allBool.map(f => <TH key={f.key}>{f.label}</TH>)}
                <TH>Actions</TH>
              </tr></thead>
              <tbody>
                {filteredChecks.map((c, i) => (
                  <tr key={c.id} style={{ background: i % 2 === 0 ? WHITE : BG }} onMouseEnter={e => e.currentTarget.style.background = PRIMARY_L} onMouseLeave={e => e.currentTarget.style.background = i % 2 === 0 ? WHITE : BG}>
                    <TD muted>#{c.id}</TD>
                    <TD>{c.userId}</TD>
                    <TD muted>{new Date(c.date || c.createdAt).toLocaleDateString("fr-FR")}</TD>
                    <TD>{c.typeIntervention}</TD><TD>{c.coteOperer}</TD><TD>{c.autreCote}</TD><TD>{c.etatSiteOperatoire}</TD><TD>{c.examenPreAG}</TD>
                    {allBool.map(f => (
                      <td key={f.key} style={{ padding: "8px 14px", borderBottom: `1px solid ${BORDER}`, textAlign: "center" }}><BoolBadge value={c[f.key]} /></td>
                    ))}
                    <td style={{ padding: "8px 14px", borderBottom: `1px solid ${BORDER}`, whiteSpace: "nowrap" }}>
                      <div style={{ display: "flex", gap: 6 }}>
                        <Btn small onClick={() => setModal({ type: "viewChecklist", data: c })}>Voir</Btn>
                        <Btn small variant="danger" onClick={() => handleDeleteChecklist(c.id, c.userId)}>Suppr.</Btn>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    );
  };

  // ─── MEDICAL — TOUTES COLONNES ────────────────────────────────────────────
  const renderMedical = () => (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
        <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
          <input placeholder="Nom, prénom, service, diagnostic..." value={search} onChange={e => setSearch(e.target.value)}
            style={{ background: WHITE, border: `1px solid ${BORDER}`, borderRadius: 10, padding: "10px 16px", color: TEXT, fontSize: 14, width: 320, outline: "none" }} />
          <Badge color="#8b5cf6">{filteredMedical.length} dossiers</Badge>
        </div>
        <Btn onClick={() => setModal({ type: "medicalForm", data: null })}>+ Nouveau Dossier</Btn>
      </div>
      <div style={{ background: WHITE, border: `1px solid ${BORDER}`, borderRadius: 18, overflow: "auto", maxHeight: "70vh", boxShadow: "0 2px 12px #1e6fff0d" }}>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead><tr>
            <TH>ID</TH><TH>Nom</TH><TH>Prénom</TH><TH>Sexe</TH><TH>Âge</TH><TH>Date Naiss.</TH>
            <TH>Nationalité</TH><TH>Matricule</TH><TH>Service</TH><TH>Code Service</TH><TH>Lit</TH>
            <TH>Résidence</TH><TH>Téléphone</TH><TH>État Civil</TH><TH>Couverture Sociale</TH>
            <TH>Groupe Sanguin</TH><TH>Poids (kg)</TH><TH>Taille (cm)</TH>
            <TH>Allergie</TH><TH>Détails Allergie</TH>
            <TH>Date Hospit.</TH><TH>Motif Hospit.</TH><TH>Diagnostic Médical</TH><TH>Diagnostic Chir.</TH>
            <TH>Membres Concernés</TH><TH>Type Intervention</TH><TH>Autre Intervention</TH><TH>Date Intervention</TH>
            <TH>Type Anesthésie</TH><TH>Dispositif Placé</TH>
            <TH>Antéc. Médicaux</TH><TH>Antéc. Chirurgicaux</TH>
            <TH>Kinésithérapie</TH><TH>Traitements</TH><TH>Créé le</TH><TH>Actions</TH>
          </tr></thead>
          <tbody>
            {filteredMedical.length === 0 ? (
              <tr><td colSpan={36} style={{ padding: 40, textAlign: "center", color: MUTED }}>Aucun dossier trouvé</td></tr>
            ) : filteredMedical.map((f, i) => (
              <tr key={f.id} style={{ background: i % 2 === 0 ? WHITE : BG }} onMouseEnter={e => e.currentTarget.style.background = PRIMARY_L} onMouseLeave={e => e.currentTarget.style.background = i % 2 === 0 ? WHITE : BG}>
                <TD muted>#{f.id}</TD>
                <TD bold>{f.nom}</TD><TD bold>{f.prenom}</TD>
                <TD muted>{f.sexe}</TD><TD muted>{f.age}</TD>
                <TD muted>{f.dateNaissance ? new Date(f.dateNaissance).toLocaleDateString("fr-FR") : null}</TD>
                <TD muted>{f.nationalite}</TD><TD muted>{f.matricule}</TD>
                <TD muted>{f.service}</TD><TD muted>{f.codeService}</TD><TD muted>{f.lit}</TD>
                <TD muted>{f.residence}</TD><TD muted>{f.telephone}</TD><TD muted>{f.etatCivil}</TD>
                <TD muted>{Array.isArray(f.couvertureSociale) ? f.couvertureSociale.join(", ") : f.couvertureSociale}</TD>
                <TD muted>{f.groupeSanguin}</TD><TD muted>{f.poids}</TD><TD muted>{f.taille}</TD>
                <td style={{ padding: "8px 16px", borderBottom: `1px solid ${BORDER}`, textAlign: "center" }}><BoolBadge value={f.allergie} /></td>
                <TD muted>{f.allergieDetails}</TD>
                <TD muted>{f.dateHospitalisation ? new Date(f.dateHospitalisation).toLocaleDateString("fr-FR") : null}</TD>
                <TD muted>{f.motifHospitalisation}</TD>
                <TD muted>{f.diagnosticMedical}</TD><TD muted>{f.diagnosticChirurgical}</TD>
                <TD muted>{Array.isArray(f.membreConcerne) ? f.membreConcerne.join(", ") : f.membreConcerne}</TD>
                <TD muted>{Array.isArray(f.typeIntervention) ? f.typeIntervention.join(", ") : f.typeIntervention}</TD>
                <TD muted>{f.autreIntervention}</TD>
                <TD muted>{f.dateIntervention ? new Date(f.dateIntervention).toLocaleDateString("fr-FR") : null}</TD>
                <TD muted>{Array.isArray(f.typeAnesthesie) ? f.typeAnesthesie.join(", ") : f.typeAnesthesie}</TD>
                <TD muted>{Array.isArray(f.dispositifPlace) ? f.dispositifPlace.join(", ") : f.dispositifPlace}</TD>
                <TD muted>{f.antecedentsMedicaux}</TD><TD muted>{f.antecedentsChirurgicaux}</TD>
                <td style={{ padding: "8px 16px", borderBottom: `1px solid ${BORDER}`, textAlign: "center" }}><BoolBadge value={f.kinesitherapie} /></td>
                <TD muted>{(f.traitements || []).length > 0 ? (f.traitements || []).map(t => `${t.traitement}(${t.dose})`).join(" | ") : null}</TD>
                <TD muted>{new Date(f.createdAt).toLocaleDateString("fr-FR")}</TD>
                <td style={{ padding: "8px 16px", borderBottom: `1px solid ${BORDER}`, whiteSpace: "nowrap" }}>
                  <div style={{ display: "flex", gap: 6 }}>
                    <Btn small onClick={() => setModal({ type: "viewMedical", data: f })}>Détail</Btn>
                    <Btn small onClick={() => setModal({ type: "medicalForm", data: f })}>Modifier</Btn>
                    <Btn small variant="danger" onClick={() => handleDeleteMedical(f.id)}>Suppr.</Btn>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );

  const CONTENT = { dashboard: renderDashboard, users: renderUsers, checklists: renderChecklists, medical: renderMedical };

  return (
    <div style={{ minHeight: "100vh", background: BG, fontFamily: "'DM Sans','Segoe UI',sans-serif", color: TEXT }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        ::-webkit-scrollbar { width: 6px; height: 6px; }
        ::-webkit-scrollbar-track { background: ${BG}; }
        ::-webkit-scrollbar-thumb { background: ${BORDER}; border-radius: 4px; }
        input:focus, select:focus { outline: none; }
      `}</style>

      {/* Toast */}
      {notify && (
        <div style={{ position: "fixed", top: 20, right: 20, zIndex: 9999, background: WHITE, border: `1px solid ${notify.type === "error" ? "#fca5a5" : "#86efac"}`, color: notify.type === "error" ? DANGER : SUCCESS, padding: "12px 20px", borderRadius: 12, fontWeight: 700, fontSize: 14, boxShadow: "0 8px 32px #1e6fff22" }}>
          {notify.type === "error" ? "⚠️" : "✅"} {notify.msg}
        </div>
      )}

      {/* Sidebar */}
      <div style={{ position: "fixed", left: 0, top: 0, bottom: 0, width: 248, background: WHITE, borderRight: `1px solid ${BORDER}`, display: "flex", flexDirection: "column", zIndex: 100, boxShadow: "2px 0 16px #1e6fff0d" }}>
        {/* Logo */}
        <div style={{ padding: "26px 22px 18px", borderBottom: `1px solid ${BORDER}` }}>
          <div style={{ display: "flex", alignItems: "center", gap: 11 }}>
            <div style={{ width: 44, height: 44, borderRadius: 14, background: `linear-gradient(135deg, ${PRIMARY}, #06b6d4)`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 22, boxShadow: `0 4px 14px ${PRIMARY}44` }}>🦴</div>
            <div>
              <div style={{ color: PRIMARY, fontSize: 18, fontWeight: 800, letterSpacing: "-0.02em" }}>OrthoeCare</div>
              <div style={{ color: MUTED, fontSize: 10, fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.08em" }}>Administration</div>
            </div>
          </div>
        </div>

        {/* Quick stats */}
        <div style={{ padding: "14px 18px", borderBottom: `1px solid ${BORDER}`, background: BG }}>
          {[{ label: "Utilisateurs", value: stats.users, color: PRIMARY }, { label: "Checklists", value: stats.checklists, color: "#06b6d4" }, { label: "Dossiers", value: stats.medicalForms, color: "#8b5cf6" }].map(s => (
            <div key={s.label} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "4px 0" }}>
              <span style={{ color: MUTED, fontSize: 12, fontWeight: 600 }}>{s.label}</span>
              <span style={{ color: s.color, fontWeight: 800, fontSize: 14 }}>{s.value}</span>
            </div>
          ))}
        </div>

        {/* Nav */}
        <nav style={{ flex: 1, padding: "14px 12px", display: "flex", flexDirection: "column", gap: 4 }}>
          {TABS.map(t => (
            <button key={t.id} onClick={() => { setTab(t.id); setSearch(""); }}
              style={{ display: "flex", alignItems: "center", gap: 12, padding: "11px 14px", borderRadius: 12, border: "none", background: tab === t.id ? PRIMARY_L : "transparent", color: tab === t.id ? PRIMARY : MUTED, fontWeight: tab === t.id ? 800 : 500, fontSize: 14, cursor: "pointer", width: "100%", textAlign: "left", transition: "all 0.15s", fontFamily: "inherit" }}>
              <span style={{ fontSize: 17 }}>{t.icon}</span>
              {t.label}
              {tab === t.id && <div style={{ marginLeft: "auto", width: 6, height: 6, borderRadius: "50%", background: PRIMARY }} />}
            </button>
          ))}
        </nav>

        <div style={{ padding: "14px 20px", borderTop: `1px solid ${BORDER}` }}>
          <div style={{ color: MUTED, fontSize: 11, fontWeight: 600 }}>
            {new Date().toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" })}
          </div>
        </div>
      </div>

      {/* Main */}
      <div style={{ marginLeft: 248, padding: "28px 32px", minHeight: "100vh" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 28 }}>
          <div>
            <h1 style={{ color: TEXT, fontSize: 24, fontWeight: 800, letterSpacing: "-0.02em" }}>
              {TABS.find(t => t.id === tab)?.icon} {TABS.find(t => t.id === tab)?.label}
            </h1>
            <div style={{ color: MUTED, fontSize: 13, marginTop: 4, fontWeight: 500 }}>
              {new Date().toLocaleDateString("fr-FR", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}
            </div>
          </div>
          <Btn variant="ghost" onClick={loadData}>🔄 Actualiser</Btn>
        </div>

        {loading ? (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", height: 340, gap: 16 }}>
            <div style={{ width: 48, height: 48, borderRadius: "50%", border: `4px solid ${PRIMARY_L}`, borderTopColor: PRIMARY, animation: "spin 0.8s linear infinite" }} />
            <div style={{ color: MUTED, fontSize: 14, fontWeight: 600 }}>Connexion au serveur...</div>
            <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
          </div>
        ) : CONTENT[tab]?.()}
      </div>

      {/* Modals */}
      {modal?.type === "userForm"       && <UserModal          user={modal.data}      onClose={() => setModal(null)} onSave={handleSaveUser} />}
      {modal?.type === "medicalForm"    && <MedicalModal       form={modal.data}      onClose={() => setModal(null)} onSave={handleSaveMedical} />}
      {modal?.type === "viewMedical"    && <MedicalDetailModal form={modal.data}      onClose={() => setModal(null)} />}
      {modal?.type === "viewChecklist"  && <ChecklistDetailModal checklist={modal.data} onClose={() => setModal(null)} />}

      {modal?.type === "userChecklists" && (
        <Modal title={`Checklists de ${modal.data.name || modal.data.email}`} onClose={() => setModal(null)} wide>
          {checklists.length === 0 ? (
            <div style={{ textAlign: "center", color: MUTED, padding: 40 }}>Aucune checklist pour cet utilisateur</div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {checklists.map(c => (
                <div key={c.id} style={{ background: BG, border: `1px solid ${BORDER}`, borderRadius: 12, padding: 14, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div>
                    <span style={{ color: PRIMARY, fontWeight: 700 }}>#{c.id}</span>
                    <span style={{ color: MUTED, fontSize: 13, marginLeft: 12 }}>{c.typeIntervention || "Sans type"}</span>
                    <span style={{ color: MUTED, fontSize: 12, marginLeft: 8 }}>{c.coteOperer || ""}</span>
                  </div>
                  <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                    <span style={{ color: MUTED, fontSize: 12 }}>{new Date(c.date || c.createdAt).toLocaleDateString("fr-FR")}</span>
                    <Btn small variant="ghost" onClick={() => setModal({ type: "viewChecklist", data: c })}>Voir tout</Btn>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Modal>
      )}
    </div>
  );
}