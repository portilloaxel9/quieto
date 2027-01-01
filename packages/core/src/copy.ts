/** Identidad verbal de quieto: frases cortas, verbos suaves, voseo, sin urgencia. */

export const TAGLINE = "No tenés que hacer nada.";

export const ANCHORS: readonly string[] = [
  "Mirá a tu alrededor, aunque esté oscuro. Encontrá tres cosas que puedas ver.",
  "Escuchá. ¿Qué sonidos hay además de este?",
  "Sentí el apoyo de tu cuerpo: la cama, la silla, el piso.",
  "Notá la temperatura del aire sobre tu piel.",
  "Mové despacio los dedos de las manos y de los pies.",
  "Si tenés un mate o algo calentito cerca, sentí el calor en las manos.",
  "Estás acá. Este momento, nada más.",
];
export const ANCHOR_INTERVAL_MS = 14000;

/**
 * Dormir: pocas frases, lentas, y después solo el sonido. No hace falta leerlas: la pantalla se apaga casi entera.
 * Nada de "dormite": alcanza con descansar.
 */
export const SLEEP_LINES: readonly string[] = [
  "Dejá el celu cerca. El sonido sigue.",
  "Aflojá la mandíbula. Y los hombros.",
  "Sentí cómo la cama te sostiene.",
  "No hace falta dormirse. Alcanza con descansar.",
  "Si aparece un pensamiento, dejalo pasar, como una ola.",
  "Soltá el aire más largo de lo que lo tomás.",
  "Acá no hay nada que hacer.",
];
export const SLEEP_INTERVAL_MS = 30000;

export const LOOK_QUESTIONS: readonly string[] = [
  "¿Qué es lo que más te pesa, tal como aparece en tu cabeza?",
  "¿Qué sabés de verdad, y qué estás imaginando?",
  "¿Qué le dirías a alguien que querés, si le pasara esto?",
];

/** Después de soltar: lo que se soltó no se guarda, pero no prometemos que el peso se haya ido. */
export const AFTER_RELEASE: readonly string[] = [
  "Ya no está en la pantalla. Respirá.",
  "Lo dejaste salir un rato.",
  "Podés quedarte un rato.",
  "No hace falta que se vaya todo de una vez.",
  "Listo. Ya lo largaste.",
];
/** Tenue, después de soltar: por si lo que se soltó era muy pesado. */
export const AFTER_RELEASE_HELP = "Si todavía pesa mucho, la Ayuda está acá.";

export const SESSION_END = "Pausa completa. Tomate un momento para notar cómo estás.";

/** Notas iniciales firmadas por la app ("De quieto"), nunca presentadas como de personas reales.
 *  Cercanas, sin frases de póster, y siempre con mayúsculas, puntos y ortografía completa. */
export const HOUSE_NOTES: readonly string[] = [
  "No hace falta estar bien todo el tiempo. En serio.",
  "Si no podés dormir, quedate un rato acá. No hay apuro.",
  "Respirar ya es hacer algo, aunque no lo parezca.",
  "Lo de hoy pesa mucho, ya sé. No siempre va a pesar igual.",
  "Si hoy fue un día de esos, ya está. Mañana se arranca de nuevo, con calma.",
  "Tomate un mate, un té, lo que tengas a mano. Acá nadie te apura.",
  "Aunque el día venga cargado, este rato es tuyo.",
];

export const NOTE_MAX_LENGTH = 160;

/** Una línea según la hora, abajo del tagline: acompaña el momento del día sin pedir nada. */
export function momentLine(hour: number): string {
  if (hour < 6) return "Es tarde. No hace falta dormirse ya.";
  if (hour < 12) return "Arrancá despacio. El día puede esperar un rato.";
  if (hour < 19) return "Un recreo en el medio del día.";
  return "Ya está el día. Podés bajar un cambio.";
}
/** Solo cuando hay personas de verdad en Compañía (nunca por las luces de quieto). */
export const OTHERS_NOW = "Hay otras luces en Compañía ahora.";
/** En Inicio, chico: alguien respondió una nota tuya y todavía no lo viste. Sin avisos: lo ves cuando volvés. */
export const REPLIED_NOW = "Alguien respondió una nota tuya.";
/** Compartir quieto: lo que se manda es solo esto y el link. */
export const SHARE = { button: "Compartir quieto", title: "quieto", text: "Te paso esto: un lugar para bajar un cambio cuando todo pesa. No tenés que hacer nada.", copied: "Copiamos el link." } as const;

/** El acceso a la Ayuda: siempre está, pero discreto (sin botón, sin ícono). */
export const HELP_LINK = "Pedir ayuda profesional";

/** AGPL: quien usa quieto puede ver y llevarse el código. */
export const SOURCE = { label: "El código de quieto es abierto", short: "Código abierto", url: "https://github.com/portilloaxel9/quieto" } as const;

export const LEGAL_LINKS = { consent: "Al entrar aceptás los", and: "y la", terms: "Términos", privacy: "Privacidad", readTerms: "Leer los Términos", readPrivacy: "Leer la Privacidad" } as const;

/** Primera vez: invita a quedarse, muestra que hay otras almas y pregunta sin apurar. */
/** Bienvenida: casi sin palabras. Lo que calma son las almas, no el texto. */
export const WELCOME = {
  /** Mientras la marca se arma. */
  what: "Esto es quieto, un lugar para bajar el volumen del mundo.",
  /** Neutro y siempre cierto: las almas de verdad (o ninguna) las cuenta welcomeCompanyLabel. */
  notAlone: "Este lugar es para vos.",
  /** Lo que hay adentro, en una línea cada uno. */
  spaces: [
    { id: "apagar", name: "Descansar", line: "Bajar la ansiedad o dormirte" },
    { id: "soltar", name: "Soltar", line: "Sacarte algo de encima, sin que nadie lo lea" },
    { id: "salas", name: "Salas", line: "Leer y escribir a quien pasa por lo mismo" },
    { id: "compania", name: "Compañía", line: "Sentir que no estás solo, sin hablar" },
  ],
  google: "Continuar con Google",
  googleFailed: "No se pudo ahora. Probá de nuevo en un ratito.",
  /** solo en desarrollo, sin backend */
  enterDev: "Entrar sin cuenta",
  skip: "Saltear",
  sea: "Mar de fondo",
  help: HELP_LINK,
  /** Siempre visible, chico: para quien llega mal y no puede esperar el recorrido. */
  now: "Necesito bajar ahora",
} as const;

export function welcomeCompanyLabel(others: number): string {
  if (others <= 0) return "Otras personas también vienen acá cuando todo pesa.";
  if (others === 1) return "Hay otra alma acá, bajando con vos.";
  return `Hay ${others} almas acá, bajando con vos.`;
}

export function presenceLabel(count: number): string {
  if (count <= 1) return "Por ahora sos la única luz. Cuando alguien más entre, la vas a ver.";
  return `${count} personas bajando ahora, con vos.`;
}

export function breathingWithLabel(count: number): string {
  const others = count - 1;
  if (others <= 0) return "";
  return `Respirando junto a ${others} ${others === 1 ? "persona" : "personas"} más`;
}

/**
 * Textos de las pantallas. La marca no explica: acompaña.
 * Una idea por línea, y solo las líneas que hacen falta.
 */
export const UI = {
  apagar: {
    title: "Descansar", sub: "Bajar la ansiedad o dormirte.", nowSub: "Estoy acá. Respirá conmigo.",
    bajar: "Bajar la ansiedad", bajarLine: "3 minutos respirando con la luz. Termina solo.", bajarAnclar: "3 minutos con frases para volver al presente. Termina solo.",
    dormir: "Para dormir", dormirLine: "Sonido suave y frases lentas. La pantalla se apaga.",
    again: "Otros 3 minutos", againSleep: "Seguir un rato más", other: "Volver a elegir",
    adjust: "Ajustar", hideAdjust: "Listo", stop: "Terminar",
    sound: "Tu lugar", volume: "Volumen", sleepLength: "Para dormir, apagar a los", noEnd: "Sin fin",
    anclarToggle: "Frases en vez de respirar", vibe: "Vibración", voice: "Voz",
    hint: "Si contar la respiración te incomoda, probá con frases.",
    sleepSub: "Podés bloquear el celu. El sonido sigue.", sleepHint: "Tocá la pantalla para ver los controles.",
    /** Respirar con los ojos cerrados: la pantalla se apaga y te guían un tono que respira y, en Android, la vibración. */
    closed: "Con los ojos cerrados",
    closedSub: "Cerrá los ojos. Seguí el sonido.",
    closedCueVibe: "Seguí el sonido y la vibración. Cuando termine, te aviso.",
    closedCue: "Seguí el sonido. Cuando termine, te aviso.",
    /** Al terminar Bajar la ansiedad: un toque opcional que queda solo en este dispositivo. */
    howLeave: "¿Cómo te vas?", leaveLighter: "Más liviano", leaveSame: "Igual",
    leavePrivacy: "Queda solo en este celu.",
    leaveThanksLighter: "Qué bien. Bancate un rato más acá, si querés.", leaveThanksSame: "Está bien. No siempre baja de una.",
    /** Observaciones, sin premio: solo lo que pasó, y solo con varias respuestas. */
    noticeLighter: "Las últimas veces, después de respirar, te fuiste un poco más liviano.",
    noticeSame: "Si respirar no te está ayudando, probá con frases (en Ajustar) o con Soltar.",
  },
  /** Inicio según el momento: una sola sugerencia, tranquila, que nunca insiste. */
  sugerencia: {
    lateLine: "Es tarde. Si querés, te acompaño a dormir.",
    /** De noche, si ya tenés un lugar para dormir, Inicio lo nombra. */
    lateLinePlace: { mar: "Es tarde. Si querés, vamos a dormir con el mar.", campo: "Es tarde. Si querés, vamos al campo a dormir.", chapa: "Es tarde. Si querés, dormimos con la lluvia en la chapa." } as Record<string, string>,
    late: "Para dormir",
    againLine: "Lo último que hiciste fue respirar.",
    again: "Volver a respirar",
    /** Si pasaron unos días: una sola vez, sin contar cuántos ni preguntar por qué. */
    welcomeBack: "Qué bueno que volviste.",
    /** Una nota de Salas en Inicio. */
    noteLabel: "Una nota de Salas",
  },
  ahora: { button: "Necesito bajar ahora" },
  soltar: {
    title: "Soltar", sub: "Sacarte de encima lo que te da vueltas.", placeholder: "Largalo acá…",
    privacy: "No se guarda ni se envía. Nadie lo lee, ni nosotros.", hold: "Mantené apretado y soltá el aire despacio, mientras se va.", label: "Lo que te pesa",
    look: "Mirarlo antes de soltarlo", lookHide: "Ocultar preguntas",
    felt: "¿Pesa un poco menos?", feltYes: "Un poco", feltNo: "Todavía no",
    feltYesLine: "Bien. Podés quedarte un rato, o largar otra cosa.",
    feltNoLine: "Está bien. A veces hace falta más de una vez. Podés escribir otra cosa, o respirar un momento.",
    breathe: "Respirar 3 minutos",
  },
  compania: {
    title: "Compañía",
    /** Siempre cierto, haya personas o solo luces de quieto (nunca decimos que hay alguien si no lo hay). */
    sub: "Sentir que no estás solo, sin hablar.",
    tap: "Tocá una luz para mandarle compañía. Le llega como una luz que se enciende, nada más.",
    accompanied: "Alguien te está acompañando.",
    giveBack: "Devolver la luz",
    givenBack: "Le devolviste la luz",
    returned: "Te devolvieron la luz",
    offline: "Las luces en vivo no están disponibles ahora.",
    notePlaceholder: "Una nota anónima para alguien…",
    noteInfo: "Anónima. La leemos antes de que llegue a alguien.",
    noteLabel: "Nota anónima",
    noteArrived: "Te llegó una nota de alguien.",
    readNote: "Leerla",
    same: "Alguien que pasa por lo mismo te acompaña.",
    house: "Algunas luces son de quieto, para que nunca esté vacío.",
    houseLabel: "Una luz de quieto",
    onlyHouse: "Por ahora no hay otras personas. Te acompañan las luces de quieto.",
    houseCame: "Una luz de quieto te acompaña.",
    houseBack: "Una luz de quieto te devolvió la luz.",
    fromSomeone: "De alguien que también estuvo acá",
    fromHouse: "De quieto",
    sent: "Le mandaste compañía",
    /** La primera vez en Compañía: una luz de quieto se enciende y espera. Siempre devuelve la luz, así que esto es cierto. */
    firstTry: "Probá tocar la luz encendida. Te va a volver.",
  },
  /** Chats (antes cartas): un chat tranquilo entre dos luces que aceptaron. Sin nombres, sin "escribiendo", sin visto, sin "en línea". */
  cartas: {
    title: "Chat",
    sub: "Sin nombres, sin apuro, sin visto.",
    section: "Tus chats",
    sectionAlone: "Ahora no hay otras personas conectadas, solo luces de quieto. Cuando llegue alguien y la acompañes, vas a poder invitarla a hablar.",
    sectionNote: "Cuando acompañes a una luz que también entró con Google, vas a poder invitarla a hablar. Sin nombres y sin apuro.",
    write: "Escribirle",
    writeHint: "Podés invitar a esta luz a hablar.",
    invited: "Le llegó tu invitación. Si acepta, aparece acá.",
    incoming: "Una luz quiere hablar con vos.",
    accept: "Aceptar",
    decline: "Ahora no",
    declined: "Está bien. No le avisamos nada más.",
    waitingInvite: "Esperando que acepte",
    yourTurn: "Te escribió",
    theirTurn: "Le escribiste",
    noneYet: "Todavía nadie escribió",
    closed: "Terminó",
    placeholder: "Escribile algo…",
    label: "Tu mensaje",
    send: "Enviar",
    sentNote: "",
    waitNote: "Ya le escribiste. Cuando conteste, aparece acá.",
    empty: "Todavía no escribió nadie. Cualquiera de las dos puede empezar.",
    quiet: "Sin “escribiendo”, sin “visto” y sin “en línea”. Nadie te está esperando.",
    tapToReport: "Tocá un mensaje para reportarlo.",
    mine: "Vos",
    theirs: "La otra luz",
    end: "Terminar el chat",
    endConfirm: "¿Terminar? Ninguna de las dos va a poder escribir más acá.",
    ended: "Este chat terminó. Gracias por estar.",
    block: "Bloquear",
    blockConfirm: "¿Bloquear? El chat termina y esa luz no va a poder volver a escribirte.",
    blocked: "Listo. Esa luz ya no puede escribirte.",
    report: "Reportar",
    reported: "Gracias. Lo revisamos.",
    rules: "Sin datos personales, sin insultos ni nada que lastime. Si algo no está bien, podés bloquear o reportar.",
    unavailable: "Los chats no están disponibles ahora.",
    cancel: "Mejor no",
    someone: "Una luz",
    pactTitle: "Antes de escribirse",
    pactLines: [
      "Los chats son para acompañarse, sin apuro. Acompañan, pero no reemplazan a un profesional.",
      "Nada de datos personales: ni nombres, ni teléfonos, ni redes.",
      "Nada que lastime: ni insultos, ni presión, ni nada sexual.",
      "Si algo no está bien, podés terminar, bloquear o reportar cuando quieras.",
      "Nadie de quieto lee los chats, salvo los mensajes que alguien reporta.",
    ],
    pactAge: "Tengo 18 años o más y acepto estas reglas.",
    pactOk: "Aceptar",
    reportWhy: "¿Qué pasa con este mensaje?",
    reasons: {
      hurts: "Me hace mal o me presiona",
      self_harm: "Habla de hacerse daño",
      minor: "Parece de alguien menor de edad",
      other: "Otra cosa",
    },
    reportedMinor: "Gracias. El chat terminó y lo revisamos.",
    reportedSelfHarm: "Gracias. Lo revisamos primero, pero no en el momento: si hay peligro ahora, llamá al 911. Abajo tenés cómo acompañar.",
    worry: "¿Te preocupa algo de lo que te escribieron?",
    worryLines: [
      "No tenés que resolverlo. Con estar alcanza.",
      "Si habla de hacerse daño, podés escribirle que hay ayuda, y pasarle el 0800 345 1435 o el 135.",
      "Nadie de quieto lee los chats en el momento: si sentís que corre peligro ahora, llamá vos al 911.",
      "Y cuidate: podés terminar el chat cuando quieras.",
    ],
    worryHelp: "Ver las líneas de ayuda",
    notify: "Avisarme cuando me escriben",
    notifyHint: "Un aviso cada tanto, sin el texto ni quién. Lo podés apagar cuando quieras.",
    notifyOn: "Listo. Te avisamos cuando te escriban.",
    notifyOff: "Listo. No te avisamos más.",
  },
  plan: {
    title: "Mi plan",
    sub: "Para cuando todo pesa.",
    entry: "Mi plan para cuando todo pesa",
    lead: "Armalo en un momento tranquilo. Cuando cueste pensar, va a estar acá.",
    empty: "Todavía no armaste tu plan.",
    privacy: "Queda solo en este dispositivo. No se envía a ningún lado.",
    edit: "Armar mi plan",
    change: "Cambiar",
    save: "Guardar",
    saved: "Guardado en este dispositivo.",
    clear: "Borrar mi plan",
    cleared: "Tu plan se borró.",
    lines: "Y si hace falta, estas líneas:",
    people: "A quién puedo pedirle ayuda",
    personName: "Nombre",
    personTel: "Teléfono",
    addPerson: "Sumar a alguien",
    removePerson: "Sacar",
    call: "Llamar a",
    review: "Este plan no reemplaza la ayuda de un profesional. Si podés, armalo con alguien de confianza.",
    sections: [
      { id: "senales", title: "Señales de que se viene", placeholder: "Por ejemplo: no duermo, me encierro, todo me cuesta un montón…" },
      { id: "ayuda", title: "Lo que me ayuda a bajar", placeholder: "Una ducha, un mate, salir a caminar, respirar en quieto…" },
      { id: "lugares", title: "Personas y lugares que me hacen bien", placeholder: "Una plaza, la casa de una amiga, el café de la esquina…" },
      { id: "seguro", title: "Lo que puedo alejar de mí por un rato", placeholder: "Por ejemplo: dejarle algo a alguien de confianza…" },
      { id: "razones", title: "Mis razones para seguir", placeholder: "Lo que quiero, lo que me espera, quién me quiere…" },
    ],
  },
  salas: {
    write: "Escribir una nota",
    writeClose: "Ahora no",
    title: "Salas",
    sub: "Leer y escribir a quien pasa por lo mismo. Sin nombres.",
    all: "Todas",
    house: "De quieto",
    mineTag: "Tu nota",
    replies: "Leer respuestas",
    reply: "Responder",
    noReplies: "Todavía nadie respondió. Podés ser la primera luz.",
    replyPlaceholder: "Algo que acompañe, sin apuro…",
    replyLabel: "Tu respuesta",
    replyInfo: "Anónima. Llega en unos minutos, y no van teléfonos, mails ni links.",
    send: "Mandar",
    sent: "Listo. Llega en unos minutos.",
    pending: "Llega en un rato",
    someone: "Alguien",
    you: "Vos",
    report: "Reportar",
    reportWhy: "¿Qué pasa con esta respuesta?",
    reported: "Gracias. La revisamos.",
    close: "Cerrar",
    empty: "Todavía no hay notas en esta sala. Podés dejar la primera.",
    leaveTitle: "Dejar una nota",
    leaveIn: "Se publica en",
    leaveAnywhere: "Todas las salas",
    needAccount: "Leer, podés siempre. Para escribir o responder, entrá con tu cuenta de Google.",
    needAccountReply: "Para responder, entrá con Google.",
    unavailable: "Las salas todavía no están disponibles. Mientras, están las notas de quieto.",
    yours: "Te respondieron",
    yoursNote: "Respuestas a tus notas que todavía no viste.",
    more: "Ver más",
    modTitle: "Respuestas reportadas",
    modRemove: "Borrar",
    modKeep: "Dejar",
    careTitle: "Si alguien escribe que la está pasando muy mal",
    care: "No tenés que resolverlo. Podés responderle que hay ayuda, y pasarle el 0800 345 1435 o el 135. Nadie de quieto lee en el momento: si hay peligro ahora, 911.",
  },
  /** Panel: cómo anda quieto, solo para quien modera. Números juntos, nunca quién ni qué. */
  panel: {
    title: "Panel",
    subtitle: "Cómo anda quieto. Solo números, nunca quién ni qué.",
    open: "Panel",
    loading: "Juntando los números…",
    denied: "Esto es solo para quienes cuidan quieto.",
    missing: "El panel todavía no está listo en la base. Falta aplicar la migración panel.",
    failed: "No se pudieron traer los números. Probá de nuevo en un ratito.",
    refresh: "Actualizar",
    updated: "Actualizado a las",
    people: "Personas",
    google: "Con Google",
    anon: "Sin cuenta",
    new7: "Nuevas en 7 días",
    active24: "Activas en 24 h",
    active7: "Activas en 7 días",
    now: "En Compañía ahora",
    byDay: "Entradas por día, últimos 30 días",
    byDayGoogle: "Con Google",
    byDayAnon: "Sin cuenta",
    notes: "Notas y Salas",
    notesPeople: "Notas de personas",
    notesHouse: "Notas de quieto",
    notesNew: "Notas nuevas en 7 días",
    pending: "Para moderar",
    hidden: "Ocultas por reportes",
    replies: "Respuestas",
    repliesNew: "Respuestas en 7 días",
    bySala: "Notas por sala",
    letters: "Chats",
    invited: "Invitaciones sin contestar",
    open_: "Chats abiertos",
    closed: "Chats terminados",
    letters7: "Mensajes en 7 días",
    pushes: "Con aviso de chat",
    reports: "Reportes",
    reportsNotes: "De notas",
    reportsReplies: "De respuestas",
    reportsHarm: "Hablan de hacerse daño",
    reportsLetters: "De chats",
    topics: "Eligieron qué les pasa",
    none: "Todavía nada.",
    privacy: "Lo que se escribe en Soltar no se guarda, así que no aparece acá.",
    mod: {
      title: "Moderar",
      pending: "Notas por revisar",
      noPending: "No hay notas por revisar.",
      approve: "Aprobar",
      discard: "Descartar",
      reports: "Notas reportadas",
      noReports: "No hay notas reportadas.",
      remove: "Quitar nota",
      ignore: "Ignorar",
      chats: "Mensajes de chat reportados",
      noChats: "No hay mensajes reportados.",
      endChat: "Terminar ese chat",
      replies: "Las respuestas reportadas se moderan adentro de cada hilo, en Salas.",
    },
  },
  ayuda: {
    call: "Llamar al",
    title: "Ayuda",
    sub: "Personas reales, para escucharte.",
    body: "No tenés que atravesarlo sin nadie. No hace falta una emergencia para llamar.",
    foot: "Pedir ayuda también es cuidarte.",
  },
  conCuenta: {
    sub: "Con tu cuenta.",
    without: "Sin cuenta podés seguir usando Descansar, Soltar y Ayuda.",
    compania: {
      title: "Compañía",
      body: "Compañía es para personas reales. Para entrar, usá tu cuenta de Google (la misma de tu Gmail). Nadie va a ver tu nombre ni tu mail.",
    },
    contar: {
      title: "Personalizar",
      body: "Para que la app te acompañe con lo que te está pasando, entrá con tu cuenta de Google (la misma de tu Gmail). Así lo que elijas no se pierde si cambiás de celu.",
    },
    chats: {
      title: "Chats",
      body: "Los chats son entre personas reales. Para hablar con alguien, entrá con tu cuenta de Google (la misma de tu Gmail). Nadie va a ver tu nombre ni tu mail.",
    },
    avisos: {
      title: "Avisos",
      body: "Los avisos son de tus notas y tus chats. Para tenerlos, entrá con tu cuenta de Google (la misma de tu Gmail). Nadie va a ver tu nombre ni tu mail.",
    },
  },
  /** El menú de abajo, en Inicio: lo tuyo, a mano, sin distraer de los cuatro espacios. */
  menu: {
    label: "Lo tuyo",
    contar: "Personalizar",
    chats: "Chats",
    avisos: "Avisos",
    cuenta: "Mi cuenta",
  },
  /** La lista de chats, en su propia pantalla (antes estaba debajo del cielo de Compañía). */
  chats: {
    title: "Chats",
    sub: "Sin nombres, sin apuro, sin visto.",
    toCompania: "Ir a Compañía",
  },
  /** Avisos: lo nuevo, sin números ni urgencia, y el único aviso que se puede prender. */
  avisos: {
    title: "Avisos",
    sub: "Lo nuevo, sin apuro.",
    newTitle: "Lo nuevo",
    none: "No hay nada nuevo. Y está bien así.",
    replied: "Alguien respondió una nota tuya.",
    invite: "Una luz quiere hablar con vos.",
    chat: "Te escribieron en un chat.",
    settingsTitle: "En este dispositivo",
    noPush: "Este navegador no permite avisos. Lo nuevo igual aparece acá.",
  },
  cuenta: {
    title: "Mi cuenta",
    screenSub: "Tu luz, tus datos y la app.",
    yourLight: "Tu luz",
    sub: "Guardarla es opcional.",
    linked: "Entraste con Google. Podés entrar desde otro dispositivo.",
    unlinked: "Ya estás adentro, sin cuenta. Si querés no perder lo tuyo o usar la app en otro celu, entrá con tu cuenta de Google.",
    privacy: "Nunca mostramos tu mail a nadie.",
    situation: "Lo que te está pasando",
    signOut: "Cerrar sesión",
    delete: "Borrar mi cuenta",
    deleteTitle: "¿Borrar tu cuenta?",
    deleteBody: "Se borran para siempre tu luz y todo lo tuyo: tus notas y respuestas en Salas, tus chats, tus temas y tus avisos. No se puede deshacer. Lo que guardaste solo en este dispositivo (Mi plan y Descansar) se queda acá.",
    deleteYes: "Sí, borrar todo",
    deleteNo: "Cancelar",
    deleting: "Borrando…",
    deleted: "Tu cuenta y todo lo tuyo se borraron. Gracias por haber pasado por acá. Cuidate.",
  },
  contar: {
    screen: "Personalizar",
    screenSub: "Para que te acompañe con lo que te está pasando.",
    entryShort: "Personalizar",
    title: "¿Qué te está pasando?",
    sub: "Opcional. Elegí hasta tres.",
    lead: "Descansar y Soltar te acompañan con frases para eso, y en Salas ves primero lo de quien pasa por lo mismo.",
    about: "Sobre quieto",
    harm: "Pienso en hacerme daño",
    harmNote: "No se guarda. Te llevamos con personas que pueden escucharte ahora.",
    save: "Guardar",
    saved: "Guardado. Desde ahora, quieto te acompaña con esto en mente.",
    clear: "Borrar lo que conté",
    cleared: "Listo, se borró.",
    privacy: "Se guarda en tu luz, para que lo veas en otros dispositivos. Nadie más lo ve, ni siquiera quienes moderan, y lo podés borrar cuando quieras.",
    privacyLocal: "Por ahora queda solo en este dispositivo. Nadie más lo ve, y lo podés borrar cuando quieras.",
    entry: "¿Qué te está pasando?",
    entrySet: "Te acompaño con: ",
    notePick: "Para alguien que pasa por…",
    noteAny: "Para cualquiera",
    share: "Que quien pasa por lo mismo sepa que vos también",
    shareNote: "Si acompañás a alguien que pasa por lo mismo, va a saberlo. No le mostramos qué es ni quién sos.",
  },
} as const;
