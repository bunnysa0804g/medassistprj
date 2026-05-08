/**
 * MedAssist – AI Symptom Checker
 * script.js  |  Vanilla ES6+  |  No external dependencies
 *
 * Architecture:
 *   1. DATA MODEL  – symptom groups + medical conditions database
 *   2. ENGINE      – symptom parsing, matching, scoring
 *   3. UI LAYER    – rendering helpers
 *   4. CHAT MODULE – chat interface logic
 *   5. CHECKBOX MODULE – checkbox interface logic
 *   6. RESULTS MODULE  – results display
 *   7. MODALS          – disclaimer, about, all-symptoms
 *   8. CONTROLS        – theme, mode, SOS, location
 *   9. INIT            – bootstrap
 */

'use strict';

/* ═══════════════════════════════════════════════════════════
   1. DATA MODEL
   ═══════════════════════════════════════════════════════════ */

/**
 * Symptom groups organised by body region.
 * Each group: { id, label, icon, symptoms: [string, …] }
 */
const SYMPTOM_GROUPS = [
  {
    id: 'head',
    label: 'Head & Neurological',
    icon: '🧠',
    symptoms: [
      'headache', 'migraine', 'dizziness', 'fainting', 'confusion',
      'memory loss', 'seizures', 'head pressure', 'scalp tenderness',
      'slurred speech', 'facial droop', 'arm weakness', 'numbness',
      'tingling', 'tremor'
    ]
  },
  {
    id: 'eyes',
    label: 'Eyes & Vision',
    icon: '👁️',
    symptoms: [
      'blurred vision', 'eye pain', 'red eyes', 'itchy eyes',
      'double vision', 'light sensitivity', 'eye discharge', 'vision loss',
      'watery eyes', 'dry eyes'
    ]
  },
  {
    id: 'ent',
    label: 'Ear, Nose & Throat',
    icon: '👃',
    symptoms: [
      'sore throat', 'runny nose', 'nasal congestion', 'ear pain',
      'earache', 'hearing loss', 'ringing in ears', 'sneezing',
      'loss of smell', 'loss of taste', 'swollen lymph nodes', 'hoarse voice',
      'sinus pressure', 'postnasal drip', 'nosebleed', 'difficulty swallowing',
      'tonsil swelling', 'ear discharge'
    ]
  },
  {
    id: 'respiratory',
    label: 'Chest & Respiratory',
    icon: '🫁',
    symptoms: [
      'cough', 'dry cough', 'wet cough', 'shortness of breath',
      'chest pain', 'chest tightness', 'wheezing', 'rapid breathing',
      'coughing blood', 'chest pressure', 'palpitations', 'blue lips',
      'shallow breathing'
    ]
  },
  {
    id: 'gastrointestinal',
    label: 'Abdomen & Digestive',
    icon: '🫃',
    symptoms: [
      'nausea', 'vomiting', 'diarrhea', 'constipation', 'abdominal pain',
      'bloating', 'heartburn', 'loss of appetite', 'blood in stool',
      'dark stools', 'stomach cramps', 'jaundice', 'acid reflux',
      'watery diarrhea', 'rectal pain'
    ]
  },
  {
    id: 'musculoskeletal',
    label: 'Muscles & Joints',
    icon: '🦴',
    symptoms: [
      'muscle pain', 'joint pain', 'back pain', 'neck pain',
      'stiffness', 'swollen joints', 'muscle weakness', 'leg cramps',
      'bone pain', 'limited range of motion', 'joint stiffness',
      'joint warmth', 'joint redness', 'body aches'
    ]
  },
  {
    id: 'skin',
    label: 'Skin',
    icon: '🩹',
    symptoms: [
      'rash', 'hives', 'itching', 'skin redness', 'blisters',
      'dry skin', 'peeling skin', 'bruising', 'yellowing skin', 'swelling',
      'skin warmth', 'wound drainage', 'slow healing wounds',
      'skin tenderness'
    ]
  },
  {
    id: 'systemic',
    label: 'General / Systemic',
    icon: '🌡️',
    symptoms: [
      'fever', 'chills', 'fatigue', 'night sweats', 'weight loss',
      'weight gain', 'excessive thirst', 'excessive urination',
      'swollen glands', 'pale skin', 'rapid heartbeat', 'weakness',
      'mild fever', 'high fever', 'cold sweat', 'dehydration',
      'cold intolerance', 'swollen ankles'
    ]
  },
  {
    id: 'urological',
    label: 'Urinary & Reproductive',
    icon: '🫘',
    symptoms: [
      'painful urination', 'frequent urination', 'blood in urine',
      'pelvic pain', 'groin pain', 'lower back pain', 'urgent urination',
      'flank pain', 'vaginal discharge', 'testicular pain'
    ]
  },
  {
    id: 'mental',
    label: 'Mental Health',
    icon: '💭',
    symptoms: [
      'anxiety', 'depression', 'insomnia', 'irritability',
      'mood swings', 'panic attacks', 'hallucinations', 'disorientation',
      'loss of interest', 'poor concentration'
    ]
  }
];

/**
 * Medical conditions database.
 * Each condition:
 *   name        – display name
 *   description – brief lay description
 *   symptoms    – all associated symptoms (used for matching)
 *   keySymptoms – high-weight symptoms (matched = 2× score)
 *   risk        – 'low' | 'medium' | 'high'
 *   firstAid    – tips shown for high-risk or when condition is top match
 */
const CONDITIONS = [
  {
    name: 'Common Cold',
    description: 'A viral respiratory infection causing mild upper respiratory symptoms.',
    symptoms: ['runny nose', 'nasal congestion', 'sore throat', 'sneezing', 'cough', 'mild fever', 'fatigue', 'headache', 'loss of smell', 'loss of taste'],
    keySymptoms: ['runny nose', 'sore throat', 'sneezing'],
    risk: 'low',
    firstAid: ['Rest and stay hydrated.', 'Use saline nasal spray for congestion.', 'Throat lozenges may relieve soreness.']
  },
  {
    name: 'Influenza (Flu)',
    description: 'A contagious respiratory illness caused by influenza viruses.',
    symptoms: ['fever', 'chills', 'muscle pain', 'fatigue', 'headache', 'cough', 'sore throat', 'runny nose', 'body aches', 'weakness'],
    keySymptoms: ['fever', 'muscle pain', 'chills', 'fatigue'],
    risk: 'medium',
    firstAid: ['Rest and drink plenty of fluids.', 'Use fever-reducing medication (e.g., paracetamol).', 'Consult a doctor if symptoms worsen rapidly.']
  },
  {
    name: 'COVID-19',
    description: 'Respiratory illness caused by SARS-CoV-2 with a broad symptom spectrum.',
    symptoms: ['fever', 'cough', 'shortness of breath', 'fatigue', 'loss of taste', 'loss of smell', 'sore throat', 'headache', 'muscle pain', 'chills', 'diarrhea', 'chest pain'],
    keySymptoms: ['loss of taste', 'loss of smell', 'fever', 'shortness of breath'],
    risk: 'high',
    firstAid: ['Isolate yourself immediately.', 'Monitor oxygen levels if a pulse oximeter is available.', 'Seek emergency care if oxygen falls below 94% or breathing is severely impaired.', 'Stay well-hydrated and rest.']
  },
  {
    name: 'Migraine',
    description: 'Recurring, intense headaches often with nausea and sensitivity to light/sound.',
    symptoms: ['migraine', 'headache', 'nausea', 'vomiting', 'light sensitivity', 'blurred vision', 'dizziness', 'fatigue'],
    keySymptoms: ['migraine', 'light sensitivity', 'nausea'],
    risk: 'low',
    firstAid: ['Rest in a quiet, dark room.', 'Apply a cold or warm compress to the forehead.', 'Stay hydrated; avoid screens and bright light.']
  },
  {
    name: 'Hypertensive Crisis',
    description: 'Severely elevated blood pressure that may cause organ damage.',
    symptoms: ['headache', 'head pressure', 'blurred vision', 'chest pain', 'shortness of breath', 'nausea', 'confusion', 'rapid heartbeat', 'nosebleed'],
    keySymptoms: ['head pressure', 'blurred vision', 'chest pain', 'confusion'],
    risk: 'high',
    firstAid: ['Call emergency services (112/911) immediately.', 'Sit upright and remain calm.', 'Do NOT take extra medication without medical guidance.', 'Avoid physical exertion.']
  },
  {
    name: 'Pneumonia',
    description: 'An infection that inflames the air sacs in one or both lungs.',
    symptoms: ['cough', 'wet cough', 'fever', 'chills', 'shortness of breath', 'chest pain', 'fatigue', 'rapid breathing', 'nausea', 'vomiting'],
    keySymptoms: ['wet cough', 'rapid breathing', 'chest pain', 'fever'],
    risk: 'high',
    firstAid: ['Seek medical attention promptly.', 'Rest and drink fluids.', 'Use prescribed antibiotics if bacterial.', 'Monitor breathing rate; call emergency if difficulty worsens.']
  },
  {
    name: 'Asthma',
    description: 'A chronic condition causing airway inflammation and recurrent breathing difficulties.',
    symptoms: ['wheezing', 'shortness of breath', 'chest tightness', 'cough', 'dry cough', 'rapid breathing'],
    keySymptoms: ['wheezing', 'chest tightness', 'shortness of breath'],
    risk: 'medium',
    firstAid: ['Use your prescribed rescue inhaler (e.g., salbutamol) immediately.', 'Sit upright and breathe slowly.', 'Call emergency services if inhaler provides no relief within 15 minutes.']
  },
  {
    name: 'Gastroenteritis',
    description: 'Inflammation of the stomach and intestines, commonly caused by viral or bacterial infection.',
    symptoms: ['nausea', 'vomiting', 'diarrhea', 'stomach cramps', 'abdominal pain', 'fever', 'chills', 'bloating', 'weakness'],
    keySymptoms: ['nausea', 'vomiting', 'diarrhea', 'stomach cramps'],
    risk: 'low',
    firstAid: ['Stay hydrated with water, broth, or oral rehydration salts.', 'Follow the BRAT diet (bananas, rice, applesauce, toast).', 'Avoid dairy and fatty foods until recovered.', 'Seek care if symptoms persist beyond 48 hours.']
  },
  {
    name: 'Appendicitis',
    description: 'Inflammation of the appendix; a surgical emergency if the appendix ruptures.',
    symptoms: ['abdominal pain', 'nausea', 'vomiting', 'fever', 'loss of appetite', 'stomach cramps', 'bloating'],
    keySymptoms: ['abdominal pain', 'loss of appetite', 'nausea'],
    risk: 'high',
    firstAid: ['Seek emergency medical care immediately.', 'Do NOT take pain medication, eat, or drink until evaluated.', 'Apply gentle pressure and note the location of pain.']
  },
  {
    name: 'Allergic Reaction',
    description: 'An immune response to an allergen causing skin and respiratory symptoms.',
    symptoms: ['hives', 'itching', 'skin redness', 'swelling', 'sneezing', 'runny nose', 'itchy eyes', 'rash', 'shortness of breath', 'wheezing'],
    keySymptoms: ['hives', 'swelling', 'itching'],
    risk: 'medium',
    firstAid: ['Remove or avoid the allergen.', 'Take an antihistamine if available.', 'Apply a cold compress to rashes.', 'Seek emergency care immediately if throat swells or breathing is impaired (anaphylaxis).']
  },
  {
    name: 'Anaphylaxis',
    description: 'A severe, life-threatening allergic reaction requiring immediate intervention.',
    symptoms: ['hives', 'swelling', 'shortness of breath', 'wheezing', 'chest tightness', 'rapid heartbeat', 'dizziness', 'fainting', 'nausea', 'vomiting'],
    keySymptoms: ['swelling', 'shortness of breath', 'rapid heartbeat', 'fainting'],
    risk: 'high',
    firstAid: ['Administer epinephrine (EpiPen) if available.', 'Call emergency services (112/911) immediately.', 'Lay the person flat with legs elevated (unless breathing is difficult).', 'Be prepared to perform CPR if needed.']
  },
  {
    name: 'Urinary Tract Infection (UTI)',
    description: 'A bacterial infection affecting any part of the urinary system.',
    symptoms: ['painful urination', 'frequent urination', 'blood in urine', 'pelvic pain', 'lower back pain', 'fever', 'chills', 'nausea'],
    keySymptoms: ['painful urination', 'frequent urination', 'blood in urine'],
    risk: 'low',
    firstAid: ['Drink plenty of water to flush bacteria.', 'Use a heating pad for pelvic or back pain.', 'Avoid caffeine and alcohol.', 'Consult a doctor for antibiotic treatment.']
  },
  {
    name: 'Anxiety Disorder',
    description: 'Persistent excessive worry or fear that interferes with daily activities.',
    symptoms: ['anxiety', 'panic attacks', 'palpitations', 'rapid heartbeat', 'shortness of breath', 'insomnia', 'fatigue', 'dizziness', 'irritability', 'muscle tension'],
    keySymptoms: ['anxiety', 'panic attacks', 'palpitations'],
    risk: 'low',
    firstAid: ['Practice slow, deep breathing (4-7-8 technique).', 'Ground yourself: name 5 things you can see, 4 you can touch, 3 you can hear.', 'Speak to a mental health professional.']
  },
  {
    name: 'Type 2 Diabetes',
    description: 'A metabolic disorder causing chronically high blood glucose levels.',
    symptoms: ['excessive thirst', 'frequent urination', 'fatigue', 'blurred vision', 'weight loss', 'slow healing wounds', 'tingling', 'weakness', 'excessive urination'],
    keySymptoms: ['excessive thirst', 'excessive urination', 'blurred vision'],
    risk: 'medium',
    firstAid: ['Monitor blood glucose regularly.', 'Follow a low-sugar, balanced diet.', 'Stay physically active.', 'Consult a doctor for medication review.']
  },
  {
    name: 'Heart Attack (Myocardial Infarction)',
    description: 'Blockage of blood flow to the heart; a life-threatening emergency.',
    symptoms: ['chest pain', 'chest pressure', 'shortness of breath', 'rapid heartbeat', 'palpitations', 'nausea', 'cold sweat', 'dizziness', 'fainting', 'arm pain', 'jaw pain', 'fatigue'],
    keySymptoms: ['chest pain', 'chest pressure', 'shortness of breath', 'palpitations'],
    risk: 'high',
    firstAid: ['Call emergency services (112/911) immediately.', 'Chew one 325mg aspirin if not allergic.', 'Loosen tight clothing and sit or lie down.', 'Begin CPR if the person is unresponsive and not breathing.', 'Do NOT drive yourself to hospital.']
  },
  {
    name: 'Stroke',
    description: 'Disruption of blood supply to the brain; every minute counts.',
    symptoms: ['confusion', 'blurred vision', 'vision loss', 'double vision', 'headache', 'dizziness', 'weakness', 'fainting', 'slurred speech', 'facial droop', 'arm weakness'],
    keySymptoms: ['confusion', 'blurred vision', 'weakness', 'headache', 'fainting'],
    risk: 'high',
    firstAid: ['Apply FAST: Face drooping? Arm weakness? Speech difficulty? Time to call 112/911.', 'Note the exact time symptoms began.', 'Keep the person calm and still.', 'Do NOT give food or water.']
  },
  {
    name: 'Chickenpox (Varicella)',
    description: 'A highly contagious viral infection causing an itchy, blister-like rash.',
    symptoms: ['rash', 'blisters', 'itching', 'fever', 'fatigue', 'loss of appetite', 'headache'],
    keySymptoms: ['rash', 'blisters', 'itching'],
    risk: 'low',
    firstAid: ['Apply calamine lotion to relieve itching.', 'Take cool baths.', 'Avoid scratching to prevent infection.', 'Isolate to prevent spreading.']
  },
  {
    name: 'Conjunctivitis (Pink Eye)',
    description: 'Inflammation of the conjunctiva causing red, watery, or sticky eyes.',
    symptoms: ['red eyes', 'itchy eyes', 'eye discharge', 'eye pain', 'light sensitivity', 'blurred vision'],
    keySymptoms: ['red eyes', 'eye discharge', 'itchy eyes'],
    risk: 'low',
    firstAid: ['Wash hands frequently to avoid spreading.', 'Apply a warm compress to reduce crusting.', 'Avoid touching or rubbing the eyes.', 'Consult a doctor for antibiotic drops if bacterial.']
  },
  {
    name: 'Kidney Stones',
    description: 'Hard mineral deposits in the kidney causing severe pain when they pass.',
    symptoms: ['lower back pain', 'groin pain', 'pelvic pain', 'blood in urine', 'painful urination', 'nausea', 'vomiting', 'fever', 'chills'],
    keySymptoms: ['lower back pain', 'blood in urine', 'groin pain'],
    risk: 'medium',
    firstAid: ['Drink lots of water (aim for 2–3 litres/day).', 'Take OTC pain relievers for comfort.', 'Apply heat to the painful area.', 'Seek care if fever appears or pain is unbearable.']
  },
  {
    name: 'Hypothyroidism',
    description: 'Underactive thyroid gland leading to reduced metabolism and systemic symptoms.',
    symptoms: ['fatigue', 'weight gain', 'dry skin', 'constipation', 'depression', 'insomnia', 'muscle weakness', 'stiffness', 'cold intolerance', 'memory loss'],
    keySymptoms: ['weight gain', 'dry skin', 'fatigue', 'constipation'],
    risk: 'low',
    firstAid: ['Consult a doctor for thyroid function tests.', 'Take prescribed thyroid hormone replacement medication.', 'Maintain a balanced diet and exercise routine.']
  },
  {
    name: 'Sinusitis',
    description: 'Inflammation or infection of the sinuses causing facial pressure and nasal symptoms.',
    symptoms: ['sinus pressure', 'nasal congestion', 'runny nose', 'postnasal drip', 'headache', 'mild fever', 'cough', 'loss of smell', 'fatigue'],
    keySymptoms: ['sinus pressure', 'nasal congestion', 'postnasal drip'],
    risk: 'low',
    firstAid: ['Use steam inhalation or saline spray for congestion.', 'Drink warm fluids and rest.', 'Seek care if symptoms last more than 10 days or fever becomes high.']
  },
  {
    name: 'Bronchitis',
    description: 'Inflammation of the bronchial tubes, often after a viral respiratory infection.',
    symptoms: ['cough', 'wet cough', 'chest tightness', 'wheezing', 'fatigue', 'mild fever', 'shortness of breath', 'sore throat'],
    keySymptoms: ['cough', 'wet cough', 'chest tightness'],
    risk: 'medium',
    firstAid: ['Rest and increase fluid intake.', 'Avoid smoke, dust, and strong fumes.', 'Seek medical care if breathing worsens, fever is high, or cough contains blood.']
  },
  {
    name: 'Acid Reflux (GERD)',
    description: 'Stomach acid flowing back into the food pipe, causing burning and throat irritation.',
    symptoms: ['heartburn', 'acid reflux', 'chest pain', 'nausea', 'bloating', 'hoarse voice', 'difficulty swallowing', 'dry cough'],
    keySymptoms: ['heartburn', 'acid reflux', 'difficulty swallowing'],
    risk: 'low',
    firstAid: ['Avoid lying down soon after meals.', 'Eat smaller meals and avoid spicy or fatty foods.', 'Seek urgent care if chest pain is severe or feels like pressure.']
  },
  {
    name: 'Food Poisoning',
    description: 'Illness from contaminated food or water causing sudden digestive symptoms.',
    symptoms: ['nausea', 'vomiting', 'diarrhea', 'watery diarrhea', 'stomach cramps', 'abdominal pain', 'fever', 'chills', 'dehydration', 'weakness'],
    keySymptoms: ['vomiting', 'diarrhea', 'watery diarrhea', 'stomach cramps'],
    risk: 'medium',
    firstAid: ['Sip oral rehydration solution or water frequently.', 'Avoid solid foods until vomiting settles.', 'Seek care for blood in stool, dehydration, high fever, or symptoms lasting more than 48 hours.']
  },
  {
    name: 'Dehydration',
    description: 'Low body fluid levels, commonly from heat, fever, vomiting, or diarrhea.',
    symptoms: ['dehydration', 'excessive thirst', 'dizziness', 'weakness', 'fatigue', 'rapid heartbeat', 'dry skin', 'confusion'],
    keySymptoms: ['dehydration', 'excessive thirst', 'dizziness', 'rapid heartbeat'],
    risk: 'medium',
    firstAid: ['Sip water or oral rehydration solution slowly and often.', 'Rest in a cool place.', 'Seek urgent care for confusion, fainting, or inability to keep fluids down.']
  },
  {
    name: 'Ear Infection',
    description: 'Infection or inflammation in the middle or outer ear causing pain and hearing changes.',
    symptoms: ['ear pain', 'earache', 'hearing loss', 'fever', 'dizziness', 'ear discharge', 'ringing in ears', 'headache'],
    keySymptoms: ['ear pain', 'earache', 'hearing loss'],
    risk: 'low',
    firstAid: ['Apply a warm compress to the affected ear.', 'Avoid inserting cotton swabs or drops unless prescribed.', 'Consult a clinician if pain is severe, discharge appears, or fever develops.']
  },
  {
    name: 'Tonsillitis',
    description: 'Inflammation of the tonsils causing throat pain, swelling, and trouble swallowing.',
    symptoms: ['sore throat', 'tonsil swelling', 'difficulty swallowing', 'fever', 'swollen lymph nodes', 'hoarse voice', 'headache', 'fatigue'],
    keySymptoms: ['sore throat', 'tonsil swelling', 'difficulty swallowing'],
    risk: 'low',
    firstAid: ['Gargle with warm salt water.', 'Drink warm fluids and rest the voice.', 'Seek care if breathing is difficult, swallowing saliva is hard, or fever is high.']
  },
  {
    name: 'Arthritis Flare',
    description: 'Inflammation in one or more joints causing pain, stiffness, and reduced movement.',
    symptoms: ['joint pain', 'joint stiffness', 'swollen joints', 'joint warmth', 'joint redness', 'limited range of motion', 'fatigue'],
    keySymptoms: ['joint pain', 'joint stiffness', 'swollen joints'],
    risk: 'low',
    firstAid: ['Rest the painful joint and avoid heavy strain.', 'Use warm or cold packs for comfort.', 'Seek care if the joint is very hot, red, or accompanied by fever.']
  },
  {
    name: 'Skin Infection (Cellulitis)',
    description: 'A bacterial skin infection that can spread if untreated.',
    symptoms: ['skin redness', 'skin warmth', 'swelling', 'skin tenderness', 'fever', 'chills', 'wound drainage', 'fatigue'],
    keySymptoms: ['skin redness', 'skin warmth', 'swelling', 'skin tenderness'],
    risk: 'medium',
    firstAid: ['Keep the area clean and elevated if possible.', 'Do not squeeze or scratch the affected skin.', 'Seek medical care promptly, especially if redness spreads or fever appears.']
  },
  {
    name: 'Anemia',
    description: 'Low red blood cells or hemoglobin reducing oxygen delivery to the body.',
    symptoms: ['fatigue', 'weakness', 'pale skin', 'shortness of breath', 'dizziness', 'rapid heartbeat', 'headache', 'cold intolerance'],
    keySymptoms: ['fatigue', 'pale skin', 'shortness of breath', 'dizziness'],
    risk: 'medium',
    firstAid: ['Schedule a medical evaluation and blood test.', 'Eat iron-rich foods if appropriate.', 'Seek urgent care for chest pain, fainting, or severe breathlessness.']
  },
  {
    name: 'Depression',
    description: 'A mood disorder involving persistent low mood and loss of interest.',
    symptoms: ['depression', 'fatigue', 'insomnia', 'irritability', 'mood swings', 'loss of interest', 'poor concentration', 'weight loss', 'weight gain'],
    keySymptoms: ['depression', 'loss of interest', 'poor concentration'],
    risk: 'medium',
    firstAid: ['Talk to a trusted person or mental health professional.', 'Keep a simple sleep, meal, and activity routine.', 'Seek urgent help immediately if there are thoughts of self-harm.']
  }
];

/** Flat list of all unique symptoms (for "All Symptoms" view + typo matching) */
const ALL_SYMPTOMS = [...new Set(
  SYMPTOM_GROUPS.flatMap(g => g.symptoms)
)].sort();

/* ═══════════════════════════════════════════════════════════
   2. SYMPTOM MATCHING ENGINE
   ═══════════════════════════════════════════════════════════ */

/**
 * Normalise a raw symptom string:
 * lowercase, trim, collapse multiple spaces.
 */
function normalise(str) {
  return str.toLowerCase().trim().replace(/\s+/g, ' ');
}

/**
 * Simple Levenshtein distance for typo tolerance.
 */
function levenshtein(a, b) {
  const dp = Array.from({ length: a.length + 1 }, (_, i) =>
    Array.from({ length: b.length + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0))
  );
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      dp[i][j] = a[i-1] === b[j-1]
        ? dp[i-1][j-1]
        : 1 + Math.min(dp[i-1][j], dp[i][j-1], dp[i-1][j-1]);
    }
  }
  return dp[a.length][b.length];
}

/**
 * Try to find the closest known symptom for a given input.
 * Returns { matched: string|null, exact: boolean, suggestion: string|null }
 */
function findClosestSymptom(input) {
  const norm = normalise(input);

  // 1. Exact match
  if (ALL_SYMPTOMS.includes(norm)) return { matched: norm, exact: true, suggestion: null };

  // 2. Substring match (e.g. "headaches" → "headache")
  const sub = ALL_SYMPTOMS.find(s => s.includes(norm) || norm.includes(s));
  if (sub) return { matched: sub, exact: false, suggestion: null };

  // 3. Levenshtein within threshold
  let best = null, bestDist = Infinity;
  for (const sym of ALL_SYMPTOMS) {
    const d = levenshtein(norm, sym);
    if (d < bestDist) { bestDist = d; best = sym; }
  }
  const threshold = Math.max(2, Math.floor(norm.length * 0.35));
  if (bestDist <= threshold) return { matched: best, exact: false, suggestion: best };

  return { matched: null, exact: false, suggestion: best };
}

/**
 * Parse a comma-separated input string into resolved/unresolved symptoms.
 * Returns { resolved: [string], unresolved: [{raw, suggestion}] }
 */
function parseInput(rawInput) {
  const parts = rawInput.split(',').map(s => s.trim()).filter(Boolean);
  const resolved = [];
  const unresolved = [];

  for (const part of parts) {
    const { matched, suggestion } = findClosestSymptom(part);
    if (matched) {
      if (!resolved.includes(matched)) resolved.push(matched);
    } else {
      unresolved.push({ raw: part, suggestion });
    }
  }
  return { resolved, unresolved };
}

/**
 * Score each condition against a list of symptoms.
 * Scoring:
 *   – Each matched symptom   = 1 point
 *   – Key symptom match      = 2 points (bonus)
 *   – Confidence normalised to 100 based on the condition's total possible points
 */
function scoreConditions(symptoms) {
  if (!symptoms.length) return [];

  const results = CONDITIONS.map(cond => {
    let score = 0;
    let maxScore = 0;
    const matchedSymptoms = [];

    for (const sym of cond.symptoms) {
      const isKey = cond.keySymptoms.includes(sym);
      const weight = isKey ? 2 : 1;
      maxScore += weight;

      if (symptoms.includes(sym)) {
        score += weight;
        matchedSymptoms.push(sym);
      }
    }

    const rawConfidence = maxScore > 0 ? (score / maxScore) * 100 : 0;
    return { condition: cond, score, matchedSymptoms, rawConfidence };
  });

  // Filter out zero-match results
  const nonZero = results.filter(r => r.score > 0);
  if (!nonZero.length) return [];

  // Sort by score descending before confidence normalisation.
  nonZero.sort((a, b) => b.score - a.score || b.rawConfidence - a.rawConfidence);

  // Normalise confidence: top result = max confidence displayed
  const topRaw = nonZero[0].rawConfidence;
  const riskOrder = { low: 0, medium: 1, high: 2 };

  return nonZero.slice(0, 5).map(r => ({
    ...r,
    confidence: Math.round((r.rawConfidence / topRaw) * Math.min(topRaw * 1.05, 95))
  })).sort((a, b) =>
    riskOrder[a.condition.risk] - riskOrder[b.condition.risk] ||
    b.confidence - a.confidence ||
    b.score - a.score
  );
}

/* ═══════════════════════════════════════════════════════════
   3. UI HELPERS
   ═══════════════════════════════════════════════════════════ */

function showToast(msg, duration = 3000) {
  let toast = document.getElementById('globalToast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'globalToast';
    toast.className = 'toast';
    document.body.appendChild(toast);
  }
  toast.textContent = msg;
  toast.classList.add('show');
  clearTimeout(toast._timer);
  toast._timer = setTimeout(() => toast.classList.remove('show'), duration);
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function formatTime() {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

/* ═══════════════════════════════════════════════════════════
   4. CHAT MODULE
   ═══════════════════════════════════════════════════════════ */

const chatWindow = document.getElementById('chatWindow');
const chatInput  = document.getElementById('chatInput');
const sendBtn    = document.getElementById('sendBtn');
const clearChatBtn = document.getElementById('clearChatBtn');

const BOT_GREETINGS = [
  "Hi! I'm MedAssist 👋 Tell me your symptoms separated by commas and I'll help identify possible conditions.",
  "Hello! Describe your symptoms (e.g. \"fever, headache, sore throat\") and I'll analyse them for you.",
  "Welcome to MedAssist. Please list your symptoms separated by commas — I'll do my best to assist!",
];

const BOT_RESPONSES = [
  "Got it. Let me analyse those symptoms for you…",
  "Understood. Running the symptom check now…",
  "Thanks for sharing. Matching your symptoms against our database…",
  "Processing your symptoms — this'll just take a moment…",
];

function addMessage(text, type = 'bot') {
  const msg = document.createElement('div');
  msg.className = `message ${type}`;

  const avatar = document.createElement('div');
  avatar.className = 'msg-avatar';
  avatar.textContent = type === 'bot' ? '⚕' : '👤';

  const bubble = document.createElement('div');
  bubble.className = 'msg-bubble';
  bubble.innerHTML = text; // Allow inner HTML for formatted bot messages

  msg.appendChild(avatar);
  msg.appendChild(bubble);
  chatWindow.appendChild(msg);
  chatWindow.scrollTop = chatWindow.scrollHeight;
  return bubble;
}

function initChat() {
  chatWindow.innerHTML = '';
  const greeting = BOT_GREETINGS[Math.floor(Math.random() * BOT_GREETINGS.length)];
  addMessage(greeting, 'bot');
}

function handleChatSend() {
  const raw = chatInput.value.trim();
  if (!raw) { showToast('⚠️ Please type at least one symptom.'); return; }

  // Show user message
  addMessage(escapeHtml(raw), 'user');
  chatInput.value = '';
  sendBtn.disabled = true;

  // Acknowledge
  const ack = BOT_RESPONSES[Math.floor(Math.random() * BOT_RESPONSES.length)];
  addMessage(ack, 'bot');

  // Parse & analyse with a brief delay for UX
  setTimeout(() => {
    const { resolved, unresolved } = parseInput(raw);

    if (unresolved.length) {
      const suggestions = unresolved.map(u =>
        `<span style="color:var(--accent-red)"><strong>"${escapeHtml(u.raw)}"</strong></span>` +
        (u.suggestion ? ` (did you mean <em>${escapeHtml(u.suggestion)}</em>?)` : ' (not recognised)')
      ).join(', ');
      addMessage(`I couldn't fully understand: ${suggestions}. Please check the spelling or browse <strong>All Symptoms</strong>.`, 'bot');
    }

    if (!resolved.length) {
      addMessage("I wasn't able to recognise any symptoms. Try listing them separated by commas (e.g. \"fever, cough\").", 'bot');
      sendBtn.disabled = false;
      return;
    }

    const matched = `Recognised symptoms: <strong>${resolved.map(escapeHtml).join(', ')}</strong>. Analysing…`;
    addMessage(matched, 'bot');

    setTimeout(() => {
      const results = scoreConditions(resolved);
      displayResults(resolved, results, 'chat');
      sendBtn.disabled = false;
    }, 800);

  }, 700);
}

// Event listeners – chat
sendBtn.addEventListener('click', handleChatSend);
chatInput.addEventListener('keydown', e => { if (e.key === 'Enter') handleChatSend(); });
clearChatBtn.addEventListener('click', () => {
  initChat();
  document.getElementById('resultsSection').classList.add('hidden');
  document.getElementById('resultsContent').classList.add('hidden');
  document.getElementById('loadingIndicator').classList.add('hidden');
});

/* ═══════════════════════════════════════════════════════════
   5. CHECKBOX MODULE
   ═══════════════════════════════════════════════════════════ */

const symptomGroups  = document.getElementById('symptomGroups');
const selectedPills  = document.getElementById('selectedPills');
const analyzeCheckboxBtn = document.getElementById('analyzeCheckboxBtn');
const clearCheckboxBtn   = document.getElementById('clearCheckboxBtn');

let checkedSymptoms = new Set();

/** Render all symptom groups */
function renderCheckboxGroups() {
  symptomGroups.innerHTML = '';

  SYMPTOM_GROUPS.forEach((group, gIdx) => {
    const isOpenByDefault = true;
    const groupEl = document.createElement('div');
    groupEl.className = 'symptom-group';

    const header = document.createElement('div');
    header.className = 'group-header';
    header.setAttribute('role', 'button');
    header.setAttribute('tabindex', '0');
    header.setAttribute('aria-expanded', String(isOpenByDefault));
    header.classList.toggle('open', isOpenByDefault);
    header.innerHTML = `
      <span class="group-icon">${group.icon}</span>
      <span class="group-title">${group.label}</span>
      <span class="group-count">${group.symptoms.length}</span>
      <em class="group-arrow">▼</em>
    `;

    const body = document.createElement('div');
    body.className = 'group-body';
    body.classList.toggle('open', isOpenByDefault);
    body.id = `group-body-${gIdx}`;

    group.symptoms.forEach(sym => {
      const id = getSymptomCheckboxId(sym);
      const input = document.createElement('input');
      input.type = 'checkbox';
      input.id = id;
      input.value = sym;
      input.className = 'symptom-checkbox-item';
      input.checked = checkedSymptoms.has(sym);

      const label = document.createElement('label');
      label.htmlFor = id;
      label.className = 'symptom-checkbox-label';
      label.textContent = sym;

      input.addEventListener('change', () => toggleSymptom(sym, input.checked));

      body.appendChild(input);
      body.appendChild(label);
    });

    // Toggle body on header click
    header.addEventListener('click', () => {
      const isOpen = body.classList.toggle('open');
      header.classList.toggle('open', isOpen);
      header.setAttribute('aria-expanded', isOpen);
    });
    header.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); header.click(); }
    });

    groupEl.appendChild(header);
    groupEl.appendChild(body);
    symptomGroups.appendChild(groupEl);
  });
}

function toggleSymptom(sym, checked) {
  if (checked) {
    checkedSymptoms.add(sym);
  } else {
    checkedSymptoms.delete(sym);
  }
  renderPills();
}

function renderPills() {
  selectedPills.innerHTML = '';
  checkedSymptoms.forEach(sym => {
    const pill = document.createElement('div');
    pill.className = 'pill';
    pill.innerHTML = `${escapeHtml(sym)} <button class="pill-remove" aria-label="Remove ${escapeHtml(sym)}">✕</button>`;
    pill.querySelector('.pill-remove').addEventListener('click', () => {
      checkedSymptoms.delete(sym);
      // Uncheck the corresponding checkbox
      const chk = document.getElementById(getSymptomCheckboxId(sym));
      if (chk) chk.checked = false;
      renderPills();
    });
    selectedPills.appendChild(pill);
  });
}

function getSymptomCheckboxId(sym) {
  return `chk-${sym.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`;
}

analyzeCheckboxBtn.addEventListener('click', () => {
  if (!checkedSymptoms.size) { showToast('⚠️ Please select at least one symptom.'); return; }
  const results = scoreConditions([...checkedSymptoms]);
  displayResults([...checkedSymptoms], results, 'checkbox');
});

clearCheckboxBtn.addEventListener('click', () => {
  checkedSymptoms.clear();
  document.querySelectorAll('.symptom-checkbox-item').forEach(c => c.checked = false);
  renderPills();
  document.getElementById('resultsSection').classList.add('hidden');
});

/* ═══════════════════════════════════════════════════════════
   6. RESULTS MODULE
   ═══════════════════════════════════════════════════════════ */

const resultsSection = document.getElementById('resultsSection');
const loadingIndicator = document.getElementById('loadingIndicator');
const resultsContent   = document.getElementById('resultsContent');

function displayResults(symptoms, results, sourceMode) {
  // Show section & loading
  resultsSection.classList.remove('hidden');
  loadingIndicator.classList.remove('hidden');
  resultsContent.classList.add('hidden');

  // Scroll to results
  setTimeout(() => resultsSection.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100);

  // Simulate processing time
  setTimeout(() => {
    loadingIndicator.classList.add('hidden');
    resultsContent.classList.remove('hidden');
    renderResults(symptoms, results);
  }, 1200);
}

function renderResults(symptoms, results) {
  // Timestamp & matched symptoms banner
  document.getElementById('resultsTimestamp').textContent = formatTime();
  const matchedRow = document.getElementById('matchedSymptomsRow');
  matchedRow.innerHTML = symptoms.map(s =>
    `<span class="matched-pill">${escapeHtml(s)}</span>`
  ).join('');

  // Conditions grid
  const grid = document.getElementById('conditionsGrid');
  grid.innerHTML = '';

  if (!results.length) {
    grid.innerHTML = `
      <div class="no-results card">
        <div class="nr-icon">🔍</div>
        <p>No matching conditions found for <strong>${symptoms.map(escapeHtml).join(', ')}</strong>.</p>
        <p>Try adding more symptoms or use the <strong>All Symptoms</strong> browser to explore.</p>
      </div>`;
    document.getElementById('firstAidSection').classList.add('hidden');
    document.getElementById('mapSection').classList.add('hidden');
    return;
  }

  let hasHighRisk = false;
  let firstAidItems = [];
  const topResult = [...results].sort((a, b) => b.confidence - a.confidence || b.score - a.score)[0];

  results.forEach((r, idx) => {
    const { condition, confidence, matchedSymptoms } = r;
    if (condition.risk === 'high') { hasHighRisk = true; firstAidItems = condition.firstAid; }

    const card = document.createElement('div');
    card.className = 'condition-card';
    card.style.animationDelay = `${idx * 0.08}s`;

    const riskClass  = { low: 'risk-low', medium: 'risk-med', high: 'risk-high' }[condition.risk];
    const riskLabel  = { low: '🟢 Low Risk', medium: '🟡 Medium Risk', high: '🔴 High Risk' }[condition.risk];
    const fillClass  = { low: 'fill-low', medium: 'fill-med', high: 'fill-high' }[condition.risk];

    // Build symptom tag list (matched highlighted)
    const allSymTags = condition.symptoms.map(s =>
      `<span class="cond-tag ${matchedSymptoms.includes(s) ? 'matched' : ''}">${escapeHtml(s)}</span>`
    ).join('');

    card.innerHTML = `
      <span class="condition-rank">#${idx + 1}</span>
      <div class="condition-top">
        <div>
          <div class="condition-name">${escapeHtml(condition.name)}</div>
          <div class="condition-desc">${escapeHtml(condition.description)}</div>
        </div>
      </div>
      <div class="condition-meta">
        <div class="confidence-bar-wrap">
          <div class="confidence-label">
            <span>Confidence</span>
            <span>${confidence}%</span>
          </div>
          <div class="confidence-bar">
            <div class="confidence-fill ${fillClass}" data-width="${confidence}"></div>
          </div>
        </div>
        <span class="risk-badge ${riskClass}">${riskLabel}</span>
      </div>
      <div class="condition-tags">${allSymTags}</div>
    `;

    grid.appendChild(card);

    // Animate confidence bar after paint
    requestAnimationFrame(() => {
      setTimeout(() => {
        const fill = card.querySelector('.confidence-fill');
        if (fill) fill.style.width = fill.dataset.width + '%';
      }, 100 + idx * 80);
    });
  });

  // First aid (shown for high-risk or top match)
  const firstAidSection = document.getElementById('firstAidSection');
  const firstAidList    = document.getElementById('firstAidList');
  const topCond = topResult.condition;

  const displayFirstAid = hasHighRisk ? firstAidItems : topCond.firstAid;
  firstAidList.innerHTML = displayFirstAid.map(tip =>
    `<li>${escapeHtml(tip)}</li>`
  ).join('');
  firstAidSection.classList.remove('hidden');

  // Map section – auto-show for high risk
  const mapSection = document.getElementById('mapSection');
  if (hasHighRisk) {
    mapSection.classList.remove('hidden');
    setTimeout(tryAutoLocate, 800);
  } else {
    mapSection.classList.remove('hidden'); // Always show, user can choose to locate
  }

  // If in chat mode, post a bot summary message
  if (document.getElementById('chatSection') && !document.getElementById('chatSection').classList.contains('hidden')) {
    const topName = topCond.name;
    const topConf = topResult.confidence;
    const summary = `Analysis complete! The top match is <strong>${escapeHtml(topName)}</strong> (${topConf}% confidence, ${topCond.risk} risk). See the results panel below for details.`;
    addMessage(summary, 'bot');
    if (hasHighRisk) addMessage('⚠️ <strong>High-risk condition detected.</strong> Please seek professional medical attention promptly.', 'bot');
  }
}

/* ═══════════════════════════════════════════════════════════
   7. LOCATION & MAP
   ═══════════════════════════════════════════════════════════ */

let locationGranted = false;
let userLat = null, userLng = null;
const HOSPITAL_SEARCH_RADIUS_METERS = 7000;

function tryAutoLocate() {
  if (!navigator.geolocation) {
    document.getElementById('mapStatus').textContent = 'Geolocation is not supported by your browser.';
    showStaticMapPlaceholder();
    return;
  }
  document.getElementById('mapStatus').textContent = 'Requesting location access…';
  navigator.geolocation.getCurrentPosition(onLocationSuccess, onLocationError, { timeout: 8000 });
}

function onLocationSuccess(pos) {
  userLat = pos.coords.latitude;
  userLng = pos.coords.longitude;
  locationGranted = true;
  document.getElementById('mapStatus').textContent = `Location detected (${userLat.toFixed(4)}, ${userLng.toFixed(4)}). Showing nearby hospitals.`;
  renderMap(userLat, userLng);
  findNearbyHospitals(userLat, userLng);
}

function onLocationError(err) {
  console.warn('Geolocation error:', err.message);
  document.getElementById('mapStatus').textContent = 'Could not determine your location. Showing a placeholder map.';
  showStaticMapPlaceholder();
}

function renderMap(lat, lng) {
  const mapFrame = document.getElementById('mapFrame');
  // OpenStreetMap + Nominatim query via iframe (no API key needed)
  const src = `https://www.openstreetmap.org/export/embed.html?bbox=${lng-0.05},${lat-0.05},${lng+0.05},${lat+0.05}&layer=mapnik&marker=${lat},${lng}`;
  mapFrame.innerHTML = `<iframe src="${src}" title="Map of nearby area" loading="lazy" allowfullscreen></iframe>`;
}

async function findNearbyHospitals(lat, lng) {
  const nearbyHospitals = document.getElementById('nearbyHospitals');
  nearbyHospitals.innerHTML = `
    <div class="hospital-loading">
      Finding hospitals within ${formatDistance(HOSPITAL_SEARCH_RADIUS_METERS / 1000)}...
    </div>`;

  try {
    const hospitals = await fetchHospitalsFromOpenStreetMap(lat, lng);

    if (!hospitals.length) {
      nearbyHospitals.innerHTML = `
        <div class="hospital-empty">
          No mapped hospitals found within ${formatDistance(HOSPITAL_SEARCH_RADIUS_METERS / 1000)}.
          <a href="${buildDirectionsUrl(lat, lng)}" target="_blank" rel="noopener">Search in Google Maps</a>.
        </div>`;
      return;
    }

    renderNearbyHospitals(hospitals, lat, lng);
  } catch (error) {
    console.warn('Hospital lookup failed:', error);
    nearbyHospitals.innerHTML = `
      <div class="hospital-empty">
        Hospital lookup is temporarily unavailable.
        <a href="${buildDirectionsUrl(lat, lng)}" target="_blank" rel="noopener">Search hospitals near you</a>.
      </div>`;
  }
}

async function fetchHospitalsFromOpenStreetMap(lat, lng) {
  const query = `
    [out:json][timeout:12];
    (
      node["amenity"="hospital"](around:${HOSPITAL_SEARCH_RADIUS_METERS},${lat},${lng});
      way["amenity"="hospital"](around:${HOSPITAL_SEARCH_RADIUS_METERS},${lat},${lng});
      relation["amenity"="hospital"](around:${HOSPITAL_SEARCH_RADIUS_METERS},${lat},${lng});
      node["healthcare"="hospital"](around:${HOSPITAL_SEARCH_RADIUS_METERS},${lat},${lng});
      way["healthcare"="hospital"](around:${HOSPITAL_SEARCH_RADIUS_METERS},${lat},${lng});
      relation["healthcare"="hospital"](around:${HOSPITAL_SEARCH_RADIUS_METERS},${lat},${lng});
    );
    out center tags 20;
  `;

  const response = await fetch('https://overpass-api.de/api/interpreter', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
    body: `data=${encodeURIComponent(query)}`
  });

  if (!response.ok) {
    throw new Error(`OpenStreetMap lookup failed: ${response.status}`);
  }

  const data = await response.json();
  return (data.elements || [])
    .map(place => normalizeHospital(place, lat, lng))
    .filter(Boolean)
    .sort((a, b) => a.distanceKm - b.distanceKm)
    .slice(0, 5);
}

function normalizeHospital(place, lat, lng) {
  const hospitalLat = place.lat ?? place.center?.lat;
  const hospitalLng = place.lon ?? place.center?.lon;

  if (typeof hospitalLat !== 'number' || typeof hospitalLng !== 'number') {
    return null;
  }

  const tags = place.tags || {};

  return {
    id: place.id,
    name: tags.name || tags['name:en'] || 'Unnamed hospital',
    address: formatHospitalAddress(tags),
    phone: tags.phone || tags['contact:phone'] || '',
    lat: hospitalLat,
    lng: hospitalLng,
    distanceKm: calculateDistanceKm(lat, lng, hospitalLat, hospitalLng)
  };
}

function renderNearbyHospitals(hospitals, lat, lng) {
  const nearbyHospitals = document.getElementById('nearbyHospitals');
  const nearest = hospitals[0];

  document.getElementById('mapStatus').textContent =
    `Nearest mapped hospital: ${nearest.name} is about ${formatDistance(nearest.distanceKm)} away.`;

  nearbyHospitals.innerHTML = `
    <div class="hospital-list-header">
      <span>Closest hospitals</span>
      <small>Distance is estimated in a straight line.</small>
    </div>
    <div class="hospital-list">
      ${hospitals.map((hospital, index) => `
        <article class="hospital-item">
          <div class="hospital-rank">${index + 1}</div>
          <div class="hospital-details">
            <h4>${escapeHtml(hospital.name)}</h4>
            <p>${escapeHtml(hospital.address || 'Address not listed')}</p>
            <div class="hospital-meta">
              <span>${formatDistance(hospital.distanceKm)} away</span>
              ${hospital.phone ? `<a href="tel:${escapeHtml(hospital.phone)}">${escapeHtml(hospital.phone)}</a>` : ''}
              <a href="${buildDirectionsUrl(lat, lng, hospital.lat, hospital.lng)}" target="_blank" rel="noopener">Directions</a>
            </div>
          </div>
        </article>
      `).join('')}
    </div>`;
}

function formatHospitalAddress(tags) {
  const parts = [
    tags['addr:housenumber'],
    tags['addr:street'],
    tags['addr:suburb'],
    tags['addr:city'],
    tags['addr:postcode']
  ].filter(Boolean);

  return parts.join(', ');
}

function calculateDistanceKm(fromLat, fromLng, toLat, toLng) {
  const earthRadiusKm = 6371;
  const dLat = toRadians(toLat - fromLat);
  const dLng = toRadians(toLng - fromLng);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(fromLat)) * Math.cos(toRadians(toLat)) *
    Math.sin(dLng / 2) ** 2;

  return earthRadiusKm * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function toRadians(degrees) {
  return degrees * Math.PI / 180;
}

function formatDistance(distanceKm) {
  if (distanceKm < 1) {
    return `${Math.round(distanceKm * 1000)} m`;
  }

  return `${distanceKm.toFixed(1)} km`;
}

function buildDirectionsUrl(fromLat, fromLng, toLat, toLng) {
  if (typeof toLat === 'number' && typeof toLng === 'number') {
    return `https://www.google.com/maps/dir/?api=1&origin=${fromLat},${fromLng}&destination=${toLat},${toLng}&travelmode=driving`;
  }

  return `https://www.google.com/maps/search/hospitals+near+me/@${fromLat},${fromLng},14z`;
}

function showStaticMapPlaceholder() {
  document.getElementById('nearbyHospitals').innerHTML = '';
  document.getElementById('mapFrame').innerHTML = `
    <div class="map-placeholder">
      <span class="map-icon">🗺️</span>
      <p>Map unavailable. Search for hospitals near you on <a href="https://www.google.com/maps/search/hospitals+near+me" target="_blank" rel="noopener">Google Maps</a>.</p>
    </div>`;
}

document.getElementById('locateBtn').addEventListener('click', tryAutoLocate);

/* ═══════════════════════════════════════════════════════════
   8. MODALS
   ═══════════════════════════════════════════════════════════ */

/** ── Disclaimer Modal ── */
const disclaimerModal   = document.getElementById('disclaimerModal');
const acceptCheckbox    = document.getElementById('acceptDisclaimer');
const disclaimerAccept  = document.getElementById('disclaimerAcceptBtn');

acceptCheckbox.addEventListener('change', () => {
  disclaimerAccept.disabled = !acceptCheckbox.checked;
});

disclaimerAccept.addEventListener('click', () => {
  disclaimerModal.style.opacity = '0';
  disclaimerModal.style.transition = 'opacity 0.3s';
  setTimeout(() => disclaimerModal.classList.add('hidden'), 300);
});

/** ── About Modal ── */
const aboutModal    = document.getElementById('aboutModal');
const aboutBtn      = document.getElementById('aboutBtn');
const aboutClose    = document.getElementById('aboutClose');
const aboutCloseBtn = document.getElementById('aboutCloseBtn');

aboutBtn.addEventListener('click', () => aboutModal.classList.remove('hidden'));
aboutClose.addEventListener('click', () => aboutModal.classList.add('hidden'));
aboutCloseBtn.addEventListener('click', () => aboutModal.classList.add('hidden'));
aboutModal.addEventListener('click', e => { if (e.target === aboutModal) aboutModal.classList.add('hidden'); });

/** ── All Symptoms Modal ── */
const allSymptomsModal    = document.getElementById('allSymptomsModal');
const showAllSymptomsBtn  = document.getElementById('showAllSymptomsBtn');
const allSymptomsClose    = document.getElementById('allSymptomsClose');
const allSymptomsCloseBtn = document.getElementById('allSymptomsCloseBtn');
const allSymptomsGrid     = document.getElementById('allSymptomsGrid');

function renderAllSymptomsGrid() {
  allSymptomsGrid.innerHTML = '';
  ALL_SYMPTOMS.forEach(sym => {
    const tag = document.createElement('button');
    tag.className = 'symptom-tag';
    tag.textContent = sym;
    tag.setAttribute('aria-label', `Add symptom: ${sym}`);
    tag.addEventListener('click', () => {
      // Add to active input mode
      if (!document.getElementById('chatSection').classList.contains('hidden')) {
        const cur = chatInput.value.trim();
        chatInput.value = cur ? `${cur}, ${sym}` : sym;
        chatInput.focus();
      } else {
        // Checkbox mode: check the box
        checkedSymptoms.add(sym);
        const chk = document.getElementById(getSymptomCheckboxId(sym));
        if (chk) chk.checked = true;
        renderPills();
      }
      showToast(`Added: "${sym}"`);
    });
    allSymptomsGrid.appendChild(tag);
  });
}

showAllSymptomsBtn.addEventListener('click', () => {
  renderAllSymptomsGrid();
  allSymptomsModal.classList.remove('hidden');
});
allSymptomsClose.addEventListener('click', () => allSymptomsModal.classList.add('hidden'));
allSymptomsCloseBtn.addEventListener('click', () => allSymptomsModal.classList.add('hidden'));
allSymptomsModal.addEventListener('click', e => {
  if (e.target === allSymptomsModal) allSymptomsModal.classList.add('hidden');
});

/* ═══════════════════════════════════════════════════════════
   9. CONTROLS
   ═══════════════════════════════════════════════════════════ */

/** ── Theme Toggle ── */
const themeToggle = document.getElementById('themeToggle');
const themeIcon   = document.getElementById('themeIcon');
const themeLabel  = document.getElementById('themeLabel');

function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  if (theme === 'dark') {
    themeIcon.textContent  = '☀️';
    themeLabel.textContent = 'Light Mode';
  } else {
    themeIcon.textContent  = '🌙';
    themeLabel.textContent = 'Dark Mode';
  }
  localStorage.setItem('medassist-theme', theme);
}

themeToggle.addEventListener('click', () => {
  const current = document.documentElement.getAttribute('data-theme');
  applyTheme(current === 'dark' ? 'light' : 'dark');
});

// Restore saved theme or match system preference
const savedTheme = localStorage.getItem('medassist-theme');
if (savedTheme) {
  applyTheme(savedTheme);
} else if (window.matchMedia('(prefers-color-scheme: dark)').matches) {
  applyTheme('dark');
}

/** ── Input Mode Toggle ── */
const modeToggle    = document.getElementById('modeToggle');
const modeLabel     = document.getElementById('modeLabel');
const chatSection   = document.getElementById('chatSection');
const checkboxSection = document.getElementById('checkboxSection');

let currentMode = 'chat';

modeToggle.addEventListener('click', () => {
  currentMode = currentMode === 'chat' ? 'checkbox' : 'chat';
  const isChat = currentMode === 'chat';
  chatSection.classList.toggle('hidden', !isChat);
  checkboxSection.classList.toggle('hidden', isChat);
  modeLabel.textContent = isChat ? 'Checkbox Mode' : 'Chat Mode';
  document.getElementById('resultsSection').classList.add('hidden');
});

/** ── New Analysis button ── */
document.getElementById('newAnalysisBtn').addEventListener('click', () => {
  document.getElementById('resultsSection').classList.add('hidden');
  document.getElementById('resultsContent').classList.add('hidden');
  document.getElementById('loadingIndicator').classList.add('hidden');
  if (currentMode === 'chat') {
    initChat();
    chatInput.focus();
  } else {
    checkedSymptoms.clear();
    document.querySelectorAll('.symptom-checkbox-item').forEach(c => c.checked = false);
    renderPills();
  }
  window.scrollTo({ top: 0, behavior: 'smooth' });
});

/** ── Emergency SOS ── */
document.getElementById('sosBtn').addEventListener('click', () => {
  const msg = `🚨 EMERGENCY SOS SIMULATED 🚨\n\nIn a real emergency, call:\n• India: 112 or 108 (ambulance)\n• US/Canada: 911\n• UK: 999\n• EU: 112\n\nThis is a demonstration only. MedAssist does not place real emergency calls.`;
  alert(msg);
});

/** ── Sidebar Toggle (Mobile) ── */
const sidebar         = document.getElementById('sidebar');
const sidebarToggle   = document.getElementById('sidebarToggle');
const sidebarBackdrop = document.getElementById('sidebarBackdrop');

sidebarToggle.addEventListener('click', () => {
  const isOpen = sidebar.classList.toggle('open');
  sidebarBackdrop.classList.toggle('hidden', !isOpen);
});

sidebarBackdrop.addEventListener('click', () => {
  sidebar.classList.remove('open');
  sidebarBackdrop.classList.add('hidden');
});

/* ═══════════════════════════════════════════════════════════
   10. INIT
   ═══════════════════════════════════════════════════════════ */

function init() {
  initChat();
  renderCheckboxGroups();
  // Ensure initial state
  checkboxSection.classList.add('hidden');
  resultsSection.classList.add('hidden');
  resultsContent.classList.add('hidden');
  loadingIndicator.classList.add('hidden');
  console.log('%cMedAssist initialised ✓', 'color:#2563eb;font-weight:bold;font-size:14px;');
}

init();



// ===== LOGIN SYSTEM =====
const loginPage = document.getElementById("loginPage");
const appWrapper = document.querySelector(".app-wrapper");
const USER_DB_NAME = 'MedAssistUserDB';
const USER_DB_VERSION = 1;
const USER_STORE = 'users';
const SESSION_STORE = 'session';

function openUserDatabase() {
  return new Promise((resolve, reject) => {
    if (!window.indexedDB) {
      reject(new Error('IndexedDB is not supported by this browser.'));
      return;
    }

    const request = indexedDB.open(USER_DB_NAME, USER_DB_VERSION);

    request.onupgradeneeded = event => {
      const db = event.target.result;

      if (!db.objectStoreNames.contains(USER_STORE)) {
        db.createObjectStore(USER_STORE, { keyPath: 'email' });
      }

      if (!db.objectStoreNames.contains(SESSION_STORE)) {
        db.createObjectStore(SESSION_STORE, { keyPath: 'id' });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function runUserDbTransaction(storeName, mode, action) {
  return openUserDatabase().then(db => new Promise((resolve, reject) => {
    const transaction = db.transaction(storeName, mode);
    const store = transaction.objectStore(storeName);
    const request = action(store);

    transaction.oncomplete = () => {
      db.close();
      resolve(request?.result);
    };
    transaction.onerror = () => {
      db.close();
      reject(transaction.error);
    };
  }));
}

async function saveUserToDatabase(user) {
  await runUserDbTransaction(USER_STORE, 'readwrite', store => store.put(user));
  await runUserDbTransaction(SESSION_STORE, 'readwrite', store => store.put({
    id: 'currentUser',
    email: user.email,
    savedAt: new Date().toISOString()
  }));
}

async function getCurrentUserFromDatabase() {
  const session = await runUserDbTransaction(SESSION_STORE, 'readonly', store => store.get('currentUser'));

  if (!session?.email) {
    return null;
  }

  return runUserDbTransaction(USER_STORE, 'readonly', store => store.get(session.email));
}

async function clearCurrentUserFromDatabase() {
  await runUserDbTransaction(SESSION_STORE, 'readwrite', store => store.delete('currentUser'));
}

async function hashPassword(password) {
  if (!window.crypto?.subtle) {
    return btoa(password);
  }

  const encoded = new TextEncoder().encode(password);
  const digest = await crypto.subtle.digest('SHA-256', encoded);
  return [...new Uint8Array(digest)]
    .map(byte => byte.toString(16).padStart(2, '0'))
    .join('');
}

async function handleLogin(event) {
  event?.preventDefault();

  const email = document.getElementById("email").value.trim();
  const password = document.getElementById("password").value;
  const userPhone = document.getElementById("userPhone").value.trim();
  const familyPhone = document.getElementById("familyPhone").value.trim();

  if(!email || !password || !userPhone || !familyPhone){
    alert("Please fill all fields");
    return;
  }

  try {
    const userData = {
      email,
      userPhone,
      familyPhone,
      passwordHash: await hashPassword(password),
      updatedAt: new Date().toISOString()
    };

    await saveUserToDatabase(userData);

    localStorage.setItem("userData", JSON.stringify({
      email,
      userPhone,
      familyPhone
    }));
  } catch (error) {
    console.error('Could not save user database record:', error);
    alert("Could not save your details in the browser database. Please try again.");
    return;
  }

  loginPage.style.display = "none";
  appWrapper.style.display = "flex";
}

document.getElementById("loginForm")?.addEventListener("submit", handleLogin);

// Auto login
window.addEventListener("load", async () => {
  let data = null;

  try {
    data = await getCurrentUserFromDatabase();
  } catch (error) {
    console.warn('Could not read user database record:', error);
  }

  if (!data) {
    data = localStorage.getItem("userData");
  }

  if(data){
    loginPage.style.display = "none";
    appWrapper.style.display = "flex";
  } else {
    appWrapper.style.display = "none";
  }
});

// ===== LOGOUT =====
document.getElementById("logoutBtn")?.addEventListener("click", async () => {
  try {
    await clearCurrentUserFromDatabase();
  } catch (error) {
    console.warn('Could not clear user database session:', error);
  }

  localStorage.removeItem("userData");
  location.reload();
});

// ===== SOS FEATURE =====
document.getElementById("sosBtn")?.addEventListener("click", () => {
  const data = JSON.parse(localStorage.getItem("userData") || "{}");

  if(!navigator.geolocation){
    alert("Geolocation not supported");
    return;
  }

  navigator.geolocation.getCurrentPosition(pos => {
    const lat = pos.coords.latitude;
    const lon = pos.coords.longitude;
    const locationLink = `https://www.google.com/maps?q=${lat},${lon}`;

    alert("SOS Triggered! Calling ambulance and notifying family.");

    // Simulate call (108 ambulance India)
    window.location.href = "tel:108";

    // Notify family (SMS link)
    if(data.familyPhone){
      window.open(`sms:${data.familyPhone}?body=EMERGENCY! My location: ${locationLink}`);
    }

  }, () => {
    alert("Location access denied");
  });
});


// ===== LOGIN THEME TOGGLE =====
document.getElementById("themeToggleLogin")?.addEventListener("click", () => {
  const current = document.documentElement.getAttribute("data-theme");
  const next = current === "dark" ? "light" : "dark";
  document.documentElement.setAttribute("data-theme", next);
});
