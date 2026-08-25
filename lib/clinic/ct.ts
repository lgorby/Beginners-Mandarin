// CT with contrast, start to finish — American (Mexican / neutral Latin
// American) Spanish, `usted` throughout. Data only; the types and the
// frame/filler rules live in lib/clinic/course.ts.
//
// Ordered the way the encounter happens, because that is how it will be
// reached for. Frames come back across units on purpose: "¿Tiene {}?"
// is introduced on symptoms in unit 2 and reused on medical history in
// unit 3, and "¿Siente {}?" in unit 5 shares its fillers with
// "Avíseme … si siente {}" — the same word learned twice in two jobs is
// worth more than two words learned once.
//
// Where a phrase could be worded to avoid a grammar trap, it is. The
// commonest is the patient's own gender: "¿Es alérgico a…?" has to
// agree with a patient whose gender you do not know when you author the
// phrase, so the course teaches "¿Tiene alergia a…?", which does not.

import type { Unit } from "./course";

const f = (es: string, en: string) => ({ es, en });

export const CT_UNITS: Unit[] = [
  {
    id: "saludo",
    title: "Greeting & identity",
    goal: "Introduce yourself, confirm who the patient is, and say what you are about to do.",
    icon: "👋",
    phrases: [
      {
        id: "buenos-dias",
        es: "{}",
        en: "{}",
        fills: [
          f("Buenos días.", "Good morning."),
          f("Buenas tardes.", "Good afternoon."),
          f("Buenas noches.", "Good evening."),
        ],
        note: "Buenos días until midday, buenas tardes until dark, buenas noches after. The switch from buenOS to buenAS is not a typo — días is masculine, tardes and noches are feminine.",
      },
      {
        id: "me-llamo",
        es: "Me llamo Ana.",
        en: "My name is Ana.",
        note: "Say your own name in place of Ana. Spanish is read exactly as spelled, so your name will come out however its letters sound in Spanish — that is fine, and patients expect it.",
      },
      {
        id: "soy-tecnico",
        es: "Soy {} de radiología.",
        en: "I am the radiology {}.",
        fills: [
          f("el técnico", "technician (m.)"),
          f("la técnica", "technician (f.)"),
          f("el enfermero", "nurse (m.)"),
          f("la enfermera", "nurse (f.)"),
        ],
        note: "This one DOES agree — with you, not the patient. Pick your own and learn only that.",
      },
      {
        id: "como-se-llama",
        es: "¿Cómo se llama?",
        en: "What is your name?",
        note: "Se llama, not te llamas — usted. Using tú with an adult patient is the single most common way to sound wrong.",
      },
      {
        id: "nombre-fecha",
        es: "¿Me puede decir su nombre completo y su fecha de nacimiento?",
        en: "Can you tell me your full name and date of birth?",
      },
      {
        id: "como-se-siente",
        es: "¿Cómo se siente hoy?",
        en: "How are you feeling today?",
      },
      {
        id: "habla",
        es: "¿Habla {}?",
        en: "Do you speak {}?",
        fills: [f("inglés", "English"), f("español", "Spanish")],
      },
      {
        id: "interprete",
        es: "Voy a llamar a un intérprete.",
        en: "I am going to call an interpreter.",
        note: "The most important phrase here. Anything to do with consent, medical history or a decision about care belongs to a qualified interpreter — reaching for this is the correct move, not a failure.",
      },
      {
        id: "poco-espanol",
        es: "Hablo poco español, pero voy a tratar.",
        en: "I speak a little Spanish, but I am going to try.",
        note: "Worth saying early. It sets expectations honestly and patients almost always warm to it.",
      },
    ],
  },
  {
    id: "sintomas",
    title: "What is wrong",
    goal: "Ask what hurts, where, how much, and for how long.",
    icon: "🩺",
    phrases: [
      {
        id: "tiene-sintoma",
        es: "¿Tiene {}?",
        en: "Do you have {}?",
        fills: [
          f("dolor", "pain"),
          f("náuseas", "nausea"),
          f("mareo", "dizziness"),
          f("fiebre", "a fever"),
          f("dificultad para respirar", "difficulty breathing"),
        ],
        note: "The workhorse frame of the whole course. It comes back in the next unit for medical history — same three words, a different job.",
      },
      {
        id: "donde-duele",
        es: "¿Dónde le duele?",
        en: "Where does it hurt?",
      },
      {
        id: "le-duele",
        es: "¿Le duele {}?",
        en: "Does your {} hurt?",
        fills: [
          f("aquí", "here"),
          f("el pecho", "chest"),
          f("el estómago", "stomach"),
          f("la espalda", "back"),
          f("la cabeza", "head"),
        ],
        note: "Literally 'does it hurt to you' — the body part is the subject. You never need to say 'your'.",
      },
      {
        id: "senale",
        es: "Señale dónde le duele, por favor.",
        en: "Point to where it hurts, please.",
        note: "When words run out, this one still works.",
      },
      {
        id: "escala",
        es: "Del uno al diez, ¿cuánto le duele?",
        en: "On a scale of one to ten, how much does it hurt?",
      },
      {
        id: "desde-cuando",
        es: "¿Desde cuándo tiene este dolor?",
        en: "How long have you had this pain?",
      },
    ],
  },
  {
    id: "seguridad",
    title: "Safety screening",
    goal: "Allergies, contrast reactions, kidneys, metformin, pregnancy and metal — before anything else happens.",
    icon: "⚠️",
    phrases: [
      {
        id: "alergia",
        es: "¿Tiene alergia {}?",
        en: "Do you have an allergy {}?",
        fills: [
          f("a algún medicamento", "to any medication"),
          f("al yodo", "to iodine"),
          f("al contraste", "to contrast"),
          f("a los mariscos", "to shellfish"),
          f("al látex", "to latex"),
        ],
        note: "Deliberately not '¿Es alérgico a…?', which has to agree with the patient's gender — alérgico for a man, alérgica for a woman. 'Tiene alergia' sidesteps that entirely and is just as natural.",
      },
      {
        id: "reaccion-antes",
        es: "¿Ha tenido alguna reacción al contraste antes?",
        en: "Have you had a reaction to contrast before?",
        note: "Ask this even when the allergy question came back no. A previous reaction is the single strongest predictor of the next one, and patients often do not file it under 'allergy'.",
      },
      {
        id: "tiene-condicion",
        es: "¿Tiene {}?",
        en: "Do you have {}?",
        fills: [
          f("problemas de los riñones", "kidney problems"),
          f("diabetes", "diabetes"),
          f("asma", "asthma"),
          f("presión alta", "high blood pressure"),
        ],
        note: "The same frame as the symptoms unit, doing a different job. Kidneys first: it is the one that decides whether contrast is safe at all.",
      },
      {
        id: "metformina",
        es: "¿Toma metformina?",
        en: "Do you take metformin?",
        note: "Recognisable to most patients by name. If they are unsure, 'para la diabetes' usually gets there.",
      },
      {
        id: "embarazada",
        es: "¿Hay alguna posibilidad de que esté embarazada?",
        en: "Is there any chance you could be pregnant?",
        note: "Ask it as a possibility, not a fact — that phrasing is why the question works. Never skip it because the answer seems obvious.",
      },
      {
        id: "dando-pecho",
        es: "¿Está dando pecho?",
        en: "Are you breastfeeding?",
      },
      {
        id: "metal",
        es: "¿Tiene algún {} en el cuerpo?",
        en: "Do you have any {} in your body?",
        fills: [
          f("metal", "metal"),
          f("implante", "implant"),
          f("marcapasos", "pacemaker"),
        ],
      },
      {
        id: "comido",
        es: "¿Ha comido o tomado algo hoy?",
        en: "Have you eaten or drunk anything today?",
        note: "Tomar, not beber, for drinking — beber is understood everywhere but sounds bookish in Mexico.",
      },
      {
        id: "espacios-cerrados",
        es: "¿Le da miedo estar en espacios cerrados?",
        en: "Are you afraid of enclosed spaces?",
      },
    ],
  },
  {
    id: "estudio",
    title: "Explaining the scan",
    goal: "Tell the patient what the machine does, how long it takes, and that you are right there.",
    icon: "🩻",
    phrases: [
      {
        id: "vamos-tomografia",
        es: "Le vamos a hacer una tomografía.",
        en: "We are going to do a CT scan.",
        note: "Tomografía is the everyday word. 'Tomografía computarizada' is the full name; nobody needs it at the bedside. 'CAT scan' is not understood.",
      },
      {
        id: "como-dona",
        es: "La máquina es como una dona grande. No es un túnel cerrado.",
        en: "The machine is like a big donut. It is not a closed tunnel.",
        note: "Worth saying unprompted — most patients are picturing an MRI.",
      },
      {
        id: "va-a-durar",
        es: "Va a durar {}.",
        en: "It will take {}.",
        fills: [
          f("cinco minutos", "five minutes"),
          f("diez minutos", "ten minutes"),
          f("unos quince minutos", "about fifteen minutes"),
        ],
      },
      {
        id: "mesa-se-mueve",
        es: "La mesa se va a mover despacio.",
        en: "The table is going to move slowly.",
      },
      {
        id: "no-le-va-doler",
        es: "El estudio no le va a doler.",
        en: "The scan will not hurt.",
      },
      {
        id: "otro-cuarto",
        es: "Voy a estar en el otro cuarto, pero lo puedo ver y oír todo el tiempo.",
        en: "I will be in the other room, but I can see and hear you the whole time.",
      },
      {
        id: "levante-la-mano",
        es: "Si necesita algo, levante la mano.",
        en: "If you need anything, raise your hand.",
      },
    ],
  },
  {
    id: "preparacion",
    title: "Getting ready",
    goal: "Metal off, clothes down, valuables somewhere safe — the part of the job that is all instructions.",
    icon: "👕",
    phrases: [
      {
        id: "quitese",
        es: "Por favor, quítese {}.",
        en: "Please take off {}.",
        fills: [
          f("las joyas", "your jewelry"),
          f("el collar", "your necklace"),
          f("los aretes", "your earrings"),
          f("el reloj", "your watch"),
          f("el cinturón", "your belt"),
        ],
        note: "Aretes is Mexico and most of Latin America; pendientes is Spain. Naming the item beats pointing at it — and the -se ending is what makes this 'take off YOUR OWN', which is why quítese and not quite.",
      },
      {
        id: "usa",
        es: "¿Usa {}?",
        en: "Do you wear {}?",
        fills: [
          f("lentes", "glasses"),
          f("aparatos auditivos", "hearing aids"),
          f("dentadura postiza", "dentures"),
          f("un brasier con varillas", "a bra with underwire"),
        ],
        note: "Not '¿Tiene puesto…?', which would have to agree with each item — puesto, puesta, puestos. `Usa` never changes. Lentes is Mexico; gafas in Spain, anteojos in the Southern Cone. Dentures matter for a head or neck scan, hearing aids for the noise.",
      },
      {
        id: "bajese",
        es: "Bájese el pantalón hasta las rodillas, por favor.",
        en: "Lower your pants to your knees, please.",
        note: "Say the next phrase immediately after this one. Patients almost always assume everything comes off, and a second of doubt here is worth avoiding.",
      },
      {
        id: "ropa-interior",
        es: "Déjese la ropa interior puesta.",
        en: "Leave your underwear on.",
      },
      {
        id: "bata",
        es: "Póngase esta bata. Se abre por atrás.",
        en: "Put on this gown. It opens at the back.",
      },
      {
        id: "vacie",
        es: "Vacíe sus bolsillos, por favor.",
        en: "Empty your pockets, please.",
      },
      {
        id: "cosas-aqui",
        es: "Puede dejar sus cosas aquí.",
        en: "You can leave your things here.",
      },
      {
        id: "bano",
        es: "¿Necesita ir al baño antes de empezar?",
        en: "Do you need the bathroom before we start?",
        note: "Ask before the IV, not after. A contrast study runs long enough that this is a real problem, and the answer is almost always yes if you offer.",
      },
    ],
  },
  {
    id: "contraste",
    title: "The IV and the contrast",
    goal: "Place the line, warn about the warmth, and make sure the patient knows what to report.",
    icon: "💉",
    phrases: [
      {
        id: "poner-via",
        es: "Le voy a poner una vía en el brazo.",
        en: "I am going to put an IV in your arm.",
        note: "In Mexico you will also hear 'le voy a canalizar'. Vía is understood everywhere; canalizar may not be outside Mexico.",
      },
      {
        id: "piquete",
        es: "Va a sentir un piquete.",
        en: "You are going to feel a pinch.",
        note: "Piquete is the ordinary word for the stick of a needle. 'Un pequeño piquete' softens it further.",
      },
      {
        id: "probar-suero",
        es: "Voy a probar la vía con un poco de suero.",
        en: "I am going to test the IV with a little saline.",
        note: "Suero is what patients call IV fluid. 'Solución salina' is the technical term and is also understood.",
      },
      {
        id: "duele-via",
        es: "Avíseme si le duele mientras pruebo la vía.",
        en: "Tell me if it hurts while I test the IV.",
        note: "The saline flush is the rehearsal for the contrast: if it hurts or swells now, the line is not in the vein and the contrast must not go through it. This is the phrase that finds that out.",
      },
      {
        id: "siente",
        es: "¿Siente {}?",
        en: "Do you feel {}?",
        fills: [
          f("dolor", "pain"),
          f("ardor", "burning"),
          f("presión", "pressure"),
          f("frío", "cold"),
        ],
        note: "Learn these four here — the next phrase reuses every one of them, which is the whole reason they are taught as a frame.",
      },
      {
        id: "sensacion-calor",
        es: "El contraste le va a dar una sensación de calor en todo el cuerpo.",
        en: "The contrast is going to give you a warm feeling all over your body.",
      },
      {
        id: "no-se-asuste",
        es: "Es normal. No se asuste.",
        en: "It is normal. Do not be alarmed.",
      },
      {
        id: "como-orinando",
        es: "Puede sentir como si estuviera orinando, pero no es así. Es por el contraste.",
        en: "You may feel like you are urinating, but you are not. It is from the contrast.",
        note: "Say it BEFORE the injection, never after. A patient who is not warned assumes the worst and moves — and a patient who moves is a repeat scan.",
      },
      {
        id: "sabor-metalico",
        es: "Puede sentir un sabor metálico en la boca.",
        en: "You may taste metal in your mouth.",
      },
      {
        id: "avíseme",
        es: "Avíseme inmediatamente si siente {}.",
        en: "Tell me immediately if you feel {}.",
        fills: [
          f("dolor o ardor en el brazo", "pain or burning in your arm"),
          f("picazón", "itching"),
          f("falta de aire", "shortness of breath"),
          f("que se le cierra la garganta", "your throat closing"),
        ],
        note: "The most time-critical phrase in the course. Pain or burning at the site is extravasation; the other three are the start of a reaction. The patient can only tell you if they know to.",
      },
      {
        id: "pasa-en-segundos",
        es: "Todo esto pasa en unos segundos.",
        en: "All of this passes in a few seconds.",
      },
    ],
  },
  {
    id: "durante",
    title: "During the scan",
    goal: "Position the patient and run the breath-holds.",
    icon: "🫁",
    phrases: [
      {
        id: "acuestese",
        es: "Acuéstese {}, por favor.",
        en: "Lie {}, please.",
        fills: [f("boca arriba", "on your back"), f("boca abajo", "face down")],
        note: "Literally 'mouth up' and 'mouth down'.",
      },
      {
        id: "suba-brazos",
        es: "Suba los brazos por encima de la cabeza.",
        en: "Raise your arms above your head.",
      },
      {
        id: "muevase",
        es: "Muévase un poco {}.",
        en: "Move a little {}.",
        fills: [
          f("hacia arriba", "up"),
          f("hacia abajo", "down"),
          f("hacia mí", "toward me"),
        ],
        note: "In Mexico you will also hear 'recórrase'. Muévase is understood everywhere.",
      },
      {
        id: "brazos-lados",
        es: "Ponga los brazos a los lados.",
        en: "Put your arms at your sides.",
      },
      {
        id: "no-cruce",
        es: "No cruce las piernas.",
        en: "Do not cross your legs.",
      },
      {
        id: "no-se-mueva",
        es: "No se mueva, por favor.",
        en: "Do not move, please.",
      },
      {
        id: "respire-hondo",
        es: "Respire hondo.",
        en: "Take a deep breath.",
      },
      {
        id: "sostenga",
        es: "Sostenga la respiración.",
        en: "Hold your breath.",
        note: "In Mexico 'aguante la respiración' is at least as common. Either is understood; say whichever comes out faster, because this one has to be instant.",
      },
      {
        id: "respire-normal",
        es: "Respire normalmente.",
        en: "Breathe normally.",
      },
      {
        id: "ya-casi",
        es: "Ya casi terminamos.",
        en: "We are almost done.",
      },
      {
        id: "muy-bien",
        es: "Lo está haciendo muy bien.",
        en: "You are doing very well.",
      },
    ],
  },
  {
    id: "despues",
    title: "Afterwards",
    goal: "Send the patient away knowing what to drink, what to watch for, and who has the results.",
    icon: "💧",
    phrases: [
      {
        id: "ya-terminamos",
        es: "Ya terminamos.",
        en: "We are done.",
      },
      {
        id: "tome-agua",
        es: "Tome mucha agua hoy.",
        en: "Drink plenty of water today.",
      },
      {
        id: "contraste-sale",
        es: "El contraste sale del cuerpo en veinticuatro horas.",
        en: "The contrast leaves your body in twenty-four hours.",
      },
      {
        id: "llame-si",
        es: "Llame al doctor si tiene {}.",
        en: "Call the doctor if you have {}.",
        fills: [
          f("ronchas", "hives"),
          f("picazón", "itching"),
          f("hinchazón", "swelling"),
          f("dificultad para respirar", "difficulty breathing"),
        ],
        note: "A delayed reaction can arrive hours later, once the patient is home. Picazón and dificultad para respirar are both back from the contrast unit.",
      },
      {
        id: "resultados",
        es: "El doctor le va a dar los resultados.",
        en: "The doctor will give you the results.",
        note: "Say this rather than anything about what you saw. It is also the honest answer.",
      },
      {
        id: "ya-se-puede-vestir",
        es: "Ya se puede vestir.",
        en: "You can get dressed now.",
      },
      {
        id: "gracias-paciencia",
        es: "Gracias por su paciencia.",
        en: "Thank you for your patience.",
      },
    ],
  },
  {
    id: "paciente",
    title: "What the patient says",
    goal: "Understand the replies you will actually get — this half is comprehension, not production.",
    icon: "💬",
    phrases: [
      {
        id: "si-no",
        es: "{}",
        en: "{}",
        fills: [
          f("Sí.", "Yes."),
          f("No.", "No."),
          f("No sé.", "I do not know."),
          f("Creo que sí.", "I think so."),
        ],
        fromPatient: true,
      },
      {
        id: "no-entiendo",
        es: "No entiendo.",
        en: "I do not understand.",
        fromPatient: true,
        note: "When you hear this, stop and get the interpreter. Repeating yourself louder is the reflex and it does not work.",
      },
      {
        id: "mas-despacio",
        es: "¿Puede hablar más despacio?",
        en: "Can you speak more slowly?",
        fromPatient: true,
      },
      {
        id: "me-duele-aqui",
        es: "Me duele aquí.",
        en: "It hurts here.",
        fromPatient: true,
      },
      {
        id: "soy-alergico",
        es: "{} a…",
        en: "{} to…",
        fills: [
          f("Soy alérgico", "I am allergic (said by a man)"),
          f("Soy alérgica", "I am allergic (said by a woman)"),
        ],
        fromPatient: true,
        note: "Here the gender ending is the patient's, which is why you only have to recognise these two — not choose between them.",
      },
      {
        id: "estoy-embarazada",
        es: "Estoy embarazada.",
        en: "I am pregnant.",
        fromPatient: true,
        note: "Stop. Do not scan.",
      },
      {
        id: "tengo-miedo",
        es: "Tengo miedo.",
        en: "I am scared.",
        fromPatient: true,
      },
      {
        id: "no-me-siento-bien",
        es: "No me siento bien.",
        en: "I do not feel well.",
        fromPatient: true,
      },
      {
        id: "comezon",
        es: "Me está dando comezón.",
        en: "I am itching.",
        fromPatient: true,
        note: "Comezón is the everyday word for itching in Mexico; picazón, which you say, is the one you will more often hear elsewhere. Learn both — this one arrives mid-injection.",
      },
      {
        id: "tengo-frio",
        es: "Tengo frío.",
        en: "I am cold.",
        fromPatient: true,
      },
      {
        id: "cuanto-falta",
        es: "¿Cuánto falta?",
        en: "How much longer?",
        fromPatient: true,
      },
      {
        id: "me-puede-ayudar",
        es: "¿Me puede ayudar?",
        en: "Can you help me?",
        fromPatient: true,
      },
    ],
  },
];
