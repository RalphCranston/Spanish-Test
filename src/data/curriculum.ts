export type Gender = 'm' | 'f' | 'mf';

export interface VocabItem {
  id: string;
  deckId: DeckId;
  spanish: string;
  english: string;
  gender?: Gender;
  hint?: string;
}

export type DeckId =
  | 'la-clase'
  | 'las-materias'
  | 'verbos-ar'
  | 'preposiciones'
  | 'dias-semana'
  | 'pronombres-ser'
  | 'articulos'
  | 'numeros'
  | 'la-hora'
  | 'gustar-preguntas';

export interface Deck {
  id: DeckId;
  title: string;
  subtitle: string;
  items: VocabItem[];
}

export interface LocusObjectDef {
  id: string;
  vocabId: string;
  spanish: string;
  english: string;
  gender: Gender;
  hint: string;
}

const LA_CLASE_ITEMS: VocabItem[] = [
  // People
  { id: 'companero', deckId: 'la-clase', spanish: 'el/la compañero/a de clase', english: 'classmate', gender: 'mf', hint: 'el compañero (m) / la compañera (f)' },
  { id: 'estudiante', deckId: 'la-clase', spanish: 'el/la estudiante', english: 'student', gender: 'mf', hint: 'Same form, article changes: el / la' },
  { id: 'profesor', deckId: 'la-clase', spanish: 'el/la profesor(a)', english: 'teacher', gender: 'mf', hint: 'el profesor (m) / la profesora (f)' },
  // Classroom objects (16 interactive 3D loci in Room 1)
  { id: 'borrador', deckId: 'la-clase', spanish: 'el borrador', english: 'eraser', gender: 'm', hint: 'En la bandeja de la pizarra (on the chalkboard tray)' },
  { id: 'calculadora', deckId: 'la-clase', spanish: 'la calculadora', english: 'calculator', gender: 'f', hint: 'Encima de la mesa (on top of the table)' },
  { id: 'escritorio', deckId: 'la-clase', spanish: 'el escritorio', english: 'desk', gender: 'm', hint: 'Delante de la pizarra (in front of the blackboard)' },
  { id: 'libro', deckId: 'la-clase', spanish: 'el libro', english: 'book', gender: 'm', hint: 'Encima de la mesa (on top of the table)' },
  { id: 'mapa', deckId: 'la-clase', spanish: 'el mapa', english: 'map', gender: 'm', hint: 'Note: ends in -a, but masculine (el mapa)!' },
  { id: 'mesa', deckId: 'la-clase', spanish: 'la mesa', english: 'table', gender: 'f', hint: 'En el centro de la clase' },
  { id: 'mochila', deckId: 'la-clase', spanish: 'la mochila', english: 'backpack', gender: 'f', hint: 'Al lado de la silla (next to the chair)' },
  { id: 'papel', deckId: 'la-clase', spanish: 'el papel', english: 'paper', gender: 'm', hint: 'Encima de la mesa, al lado del libro' },
  { id: 'papelera', deckId: 'la-clase', spanish: 'la papelera', english: 'wastebasket', gender: 'f', hint: 'Al lado del escritorio (next to the desk)' },
  { id: 'pizarra', deckId: 'la-clase', spanish: 'la pizarra', english: 'blackboard', gender: 'f', hint: 'En la pared del frente (on the front wall)' },
  { id: 'pluma', deckId: 'la-clase', spanish: 'la pluma', english: 'pen', gender: 'f', hint: 'Encima del papel (on top of the paper)' },
  { id: 'puerta', deckId: 'la-clase', spanish: 'la puerta', english: 'door', gender: 'f', hint: 'A la derecha de la clase' },
  { id: 'reloj', deckId: 'la-clase', spanish: 'el reloj', english: 'clock; watch', gender: 'm', hint: 'Encima de la pizarra (above the blackboard)' },
  { id: 'silla', deckId: 'la-clase', spanish: 'la silla', english: 'seat; chair', gender: 'f', hint: 'Delante de la mesa (in front of the table)' },
  { id: 'tiza', deckId: 'la-clase', spanish: 'la tiza', english: 'chalk', gender: 'f', hint: 'Al lado del borrador (next to the eraser)' },
  { id: 'ventana', deckId: 'la-clase', spanish: 'la ventana', english: 'window', gender: 'f', hint: 'A la izquierda de la clase' },
  // Places
  { id: 'biblioteca', deckId: 'la-clase', spanish: 'la biblioteca', english: 'library', gender: 'f', hint: 'Where you read & study (NOT bookstore!)' },
  { id: 'cafeteria', deckId: 'la-clase', spanish: 'la cafetería', english: 'cafeteria', gender: 'f' },
  { id: 'casa', deckId: 'la-clase', spanish: 'la casa', english: 'house; home', gender: 'f' },
  { id: 'estadio', deckId: 'la-clase', spanish: 'el estadio', english: 'stadium', gender: 'm' },
  { id: 'laboratorio', deckId: 'la-clase', spanish: 'el laboratorio', english: 'laboratory', gender: 'm' },
  { id: 'libreria', deckId: 'la-clase', spanish: 'la librería', english: 'bookstore', gender: 'f', hint: 'False friend: librería = bookstore, biblioteca = library!' },
  { id: 'universidad', deckId: 'la-clase', spanish: 'la universidad', english: 'university; college', gender: 'f' },
  // Academic words
  { id: 'clase', deckId: 'la-clase', spanish: 'la clase', english: 'class', gender: 'f' },
  { id: 'curso', deckId: 'la-clase', spanish: 'el curso, la materia', english: 'course', gender: 'mf' },
  { id: 'examen', deckId: 'la-clase', spanish: 'el examen', english: 'test; exam', gender: 'm', hint: 'Plural: los exámenes' },
  { id: 'horario', deckId: 'la-clase', spanish: 'el horario', english: 'schedule', gender: 'm' },
  { id: 'prueba', deckId: 'la-clase', spanish: 'la prueba', english: 'test; quiz', gender: 'f' },
  { id: 'semestre', deckId: 'la-clase', spanish: 'el semestre', english: 'semester', gender: 'm' },
  { id: 'tarea', deckId: 'la-clase', spanish: 'la tarea', english: 'homework', gender: 'f' },
  { id: 'trimestre', deckId: 'la-clase', spanish: 'el trimestre', english: 'trimester; quarter', gender: 'm' },
];

const LAS_MATERIAS_ITEMS: VocabItem[] = [
  { id: 'mat-arqueologia', deckId: 'las-materias', spanish: 'la arqueología', english: 'archeology', gender: 'f' },
  { id: 'mat-arte', deckId: 'las-materias', spanish: 'el arte', english: 'art', gender: 'm', hint: 'Masculine singular: el arte' },
  { id: 'mat-biologia', deckId: 'las-materias', spanish: 'la biología', english: 'biology', gender: 'f' },
  { id: 'mat-ciencias', deckId: 'las-materias', spanish: 'las ciencias', english: 'sciences', gender: 'f' },
  { id: 'mat-computacion', deckId: 'las-materias', spanish: 'la computación', english: 'computer science', gender: 'f' },
  { id: 'mat-contabilidad', deckId: 'las-materias', spanish: 'la contabilidad', english: 'accounting', gender: 'f' },
  { id: 'mat-economia', deckId: 'las-materias', spanish: 'la economía', english: 'economics', gender: 'f' },
  { id: 'mat-espanol', deckId: 'las-materias', spanish: 'el español', english: 'Spanish', gender: 'm' },
  { id: 'mat-fisica', deckId: 'las-materias', spanish: 'la física', english: 'physics', gender: 'f' },
  { id: 'mat-geografia', deckId: 'las-materias', spanish: 'la geografía', english: 'geography', gender: 'f' },
  { id: 'mat-historia', deckId: 'las-materias', spanish: 'la historia', english: 'history', gender: 'f' },
  { id: 'mat-humanidades', deckId: 'las-materias', spanish: 'las humanidades', english: 'humanities', gender: 'f' },
  { id: 'mat-ingles', deckId: 'las-materias', spanish: 'el inglés', english: 'English', gender: 'm' },
  { id: 'mat-lenguas', deckId: 'las-materias', spanish: 'las lenguas extranjeras', english: 'foreign languages', gender: 'f' },
  { id: 'mat-literatura', deckId: 'las-materias', spanish: 'la literatura', english: 'literature', gender: 'f' },
  { id: 'mat-matematicas', deckId: 'las-materias', spanish: 'las matemáticas', english: 'mathematics', gender: 'f', hint: 'Always plural: las matemáticas (with gustan)' },
  { id: 'mat-musica', deckId: 'las-materias', spanish: 'la música', english: 'music', gender: 'f' },
  { id: 'mat-periodismo', deckId: 'las-materias', spanish: 'el periodismo', english: 'journalism', gender: 'm' },
  { id: 'mat-psicologia', deckId: 'las-materias', spanish: 'la psicología', english: 'psychology', gender: 'f' },
  { id: 'mat-quimica', deckId: 'las-materias', spanish: 'la química', english: 'chemistry', gender: 'f' },
  { id: 'mat-sociologia', deckId: 'las-materias', spanish: 'la sociología', english: 'sociology', gender: 'f' },
];

const VERBOS_AR_ITEMS: VocabItem[] = [
  { id: 'v-rule', deckId: 'verbos-ar', spanish: '-AR Endings: -o, -as, -a, -amos, -an', english: 'yo (-o), tú (-as), él/ella/Ud. (-a), nosotros (-amos), ellos/Uds. (-an)', hint: 'Drop -ar, add the ending matching the subject!' },
  { id: 'v-bailar', deckId: 'verbos-ar', spanish: 'bailar', english: 'to dance', hint: 'Bailamos = We dance' },
  { id: 'v-buscar', deckId: 'verbos-ar', spanish: 'buscar', english: 'to look for' },
  { id: 'v-caminar', deckId: 'verbos-ar', spanish: 'caminar', english: 'to walk', hint: 'Ellos caminan = They walk' },
  { id: 'v-cantar', deckId: 'verbos-ar', spanish: 'cantar', english: 'to sing', hint: 'Yo canto = I sing' },
  { id: 'v-cenar', deckId: 'verbos-ar', spanish: 'cenar', english: 'to have dinner' },
  { id: 'v-comprar', deckId: 'verbos-ar', spanish: 'comprar', english: 'to buy', hint: 'Tú compras = You buy' },
  { id: 'v-contestar', deckId: 'verbos-ar', spanish: 'contestar', english: 'to answer' },
  { id: 'v-conversar', deckId: 'verbos-ar', spanish: 'conversar', english: 'to converse, to chat' },
  { id: 'v-desayunar', deckId: 'verbos-ar', spanish: 'desayunar', english: 'to have breakfast' },
  { id: 'v-descansar', deckId: 'verbos-ar', spanish: 'descansar', english: 'to rest' },
  { id: 'v-desear', deckId: 'verbos-ar', spanish: 'desear', english: 'to wish; to desire' },
  { id: 'v-dibujar', deckId: 'verbos-ar', spanish: 'dibujar', english: 'to draw' },
  { id: 'v-ensenar', deckId: 'verbos-ar', spanish: 'enseñar', english: 'to teach' },
  { id: 'v-escuchar', deckId: 'verbos-ar', spanish: 'escuchar la radio / música', english: 'to listen (to) the radio / music', hint: 'Tú escuchas / Ellos escuchan música' },
  { id: 'v-esperar', deckId: 'verbos-ar', spanish: 'esperar (+ inf.)', english: 'to wait (for); to hope' },
  { id: 'v-estar', deckId: 'verbos-ar', spanish: 'estar', english: 'to be', hint: 'Irregular! Used for location & feelings (¿Cómo estás?)' },
  { id: 'v-estudiar', deckId: 'verbos-ar', spanish: 'estudiar', english: 'to study', hint: 'Nosotros estudiamos / Tú estudias historia' },
  { id: 'v-explicar', deckId: 'verbos-ar', spanish: 'explicar', english: 'to explain' },
  { id: 'v-gustar', deckId: 'verbos-ar', spanish: 'gustar', english: 'to like', hint: 'Use me/te/le/nos/les + gusta (singular) or gustan (plural)' },
  { id: 'v-hablar', deckId: 'verbos-ar', spanish: 'hablar', english: 'to talk; to speak', hint: '(Yo) hablo español / Ella habla' },
  { id: 'v-llegar', deckId: 'verbos-ar', spanish: 'llegar', english: 'to arrive' },
  { id: 'v-llevar', deckId: 'verbos-ar', spanish: 'llevar', english: 'to carry' },
  { id: 'v-mirar', deckId: 'verbos-ar', spanish: 'mirar', english: 'to look (at); to watch' },
  { id: 'v-necesitar', deckId: 'verbos-ar', spanish: 'necesitar (+ inf.)', english: 'to need', hint: 'No necesito un lápiz / Nosotros necesitamos' },
  { id: 'v-practicar', deckId: 'verbos-ar', spanish: 'practicar', english: 'to practice', hint: 'Ustedes practican' },
  { id: 'v-preguntar', deckId: 'verbos-ar', spanish: 'preguntar', english: 'to ask (a question)' },
  { id: 'v-preparar', deckId: 'verbos-ar', spanish: 'preparar', english: 'to prepare' },
  { id: 'v-regresar', deckId: 'verbos-ar', spanish: 'regresar', english: 'to return' },
  { id: 'v-terminar', deckId: 'verbos-ar', spanish: 'terminar', english: 'to end; to finish' },
  { id: 'v-tomar', deckId: 'verbos-ar', spanish: 'tomar', english: 'to take; to drink' },
  { id: 'v-trabajar', deckId: 'verbos-ar', spanish: 'trabajar', english: 'to work', hint: '(Ella) trabaja en la biblioteca' },
  { id: 'v-viajar', deckId: 'verbos-ar', spanish: 'viajar', english: 'to travel' },
];

const PREPOSICIONES_ITEMS: VocabItem[] = [
  { id: 'prep-alladode', deckId: 'preposiciones', spanish: 'al lado de', english: 'next to', hint: 'La papelera está al lado del escritorio' },
  { id: 'prep-derecha', deckId: 'preposiciones', spanish: 'a la derecha de', english: 'to the right of' },
  { id: 'prep-izquierda', deckId: 'preposiciones', spanish: 'a la izquierda de', english: 'to the left of' },
  { id: 'prep-alla', deckId: 'preposiciones', spanish: 'allá', english: 'over there' },
  { id: 'prep-alli', deckId: 'preposiciones', spanish: 'allí', english: 'there' },
  { id: 'prep-cercade', deckId: 'preposiciones', spanish: 'cerca de', english: 'near' },
  { id: 'prep-con', deckId: 'preposiciones', spanish: 'con', english: 'with' },
  { id: 'prep-debajode', deckId: 'preposiciones', spanish: 'debajo de', english: 'below; under' },
  { id: 'prep-delantede', deckId: 'preposiciones', spanish: 'delante de', english: 'in front of' },
  { id: 'prep-detrasde', deckId: 'preposiciones', spanish: 'detrás de', english: 'behind' },
  { id: 'prep-en', deckId: 'preposiciones', spanish: 'en', english: 'in; on' },
  { id: 'prep-encimade', deckId: 'preposiciones', spanish: 'encima de', english: 'on top of', hint: 'El libro está encima de la mesa' },
  { id: 'prep-entre', deckId: 'preposiciones', spanish: 'entre', english: 'between' },
  { id: 'prep-lejosde', deckId: 'preposiciones', spanish: 'lejos de', english: 'far from' },
  { id: 'prep-sin', deckId: 'preposiciones', spanish: 'sin', english: 'without' },
  { id: 'prep-sobre', deckId: 'preposiciones', spanish: 'sobre', english: 'on; over; about' },
];

const DIAS_SEMANA_ITEMS: VocabItem[] = [
  { id: 'dia-cuando', deckId: 'dias-semana', spanish: '¿Cuándo?', english: 'When?' },
  { id: 'dia-quedia', deckId: 'dias-semana', spanish: '¿Qué día es hoy?', english: 'What day is it?' },
  { id: 'dia-hoyes', deckId: 'dias-semana', spanish: 'Hoy es...', english: 'Today is...' },
  { id: 'dia-semana', deckId: 'dias-semana', spanish: 'la semana', english: 'week', gender: 'f' },
  { id: 'dia-lunes', deckId: 'dias-semana', spanish: 'lunes', english: 'Monday', hint: 'Days are lowercase in Spanish!' },
  { id: 'dia-martes', deckId: 'dias-semana', spanish: 'martes', english: 'Tuesday' },
  { id: 'dia-miercoles', deckId: 'dias-semana', spanish: 'miércoles', english: 'Wednesday' },
  { id: 'dia-jueves', deckId: 'dias-semana', spanish: 'jueves', english: 'Thursday' },
  { id: 'dia-viernes', deckId: 'dias-semana', spanish: 'viernes', english: 'Friday' },
  { id: 'dia-sabado', deckId: 'dias-semana', spanish: 'sábado', english: 'Saturday' },
  { id: 'dia-domingo', deckId: 'dias-semana', spanish: 'domingo', english: 'Sunday' },
];

const PRONOMBRES_SER_ITEMS: VocabItem[] = [
  { id: 'pro-yo', deckId: 'pronombres-ser', spanish: 'yo — soy', english: 'I — am', hint: 'Yo soy estudiante' },
  { id: 'pro-tu', deckId: 'pronombres-ser', spanish: 'tú — eres', english: 'you (informal) — are', hint: '¿De dónde eres (tú)?' },
  { id: 'pro-el', deckId: 'pronombres-ser', spanish: 'él — es', english: 'he — is', hint: 'Él es el profesor' },
  { id: 'pro-ella', deckId: 'pronombres-ser', spanish: 'ella — es', english: 'she — is' },
  { id: 'pro-usted', deckId: 'pronombres-ser', spanish: 'usted (Ud.) — es', english: 'you (formal) — is / are', hint: '¿Cómo está usted? / ¿De dónde es usted?' },
  { id: 'pro-nosotros', deckId: 'pronombres-ser', spanish: 'nosotros / nosotras — somos', english: 'we — are', hint: 'nosotras = all female group' },
  { id: 'pro-ellos', deckId: 'pronombres-ser', spanish: 'ellos — son', english: 'they (masculine or mixed) — are' },
  { id: 'pro-ellas', deckId: 'pronombres-ser', spanish: 'ellas — son', english: 'they (all female) — are' },
  { id: 'pro-ustedes', deckId: 'pronombres-ser', spanish: 'ustedes (Uds.) — son', english: 'you all — are' },
  { id: 'ser-de-1', deckId: 'pronombres-ser', spanish: 'La mochila de Marta', english: "Marta's backpack", hint: 'Spanish uses "de" instead of apostrophe-s!' },
  { id: 'ser-de-2', deckId: 'pronombres-ser', spanish: 'El libro de la profesora', english: "The teacher's book", hint: 'de + la = de la; de + el = del' },
  { id: 'ser-de-3', deckId: 'pronombres-ser', spanish: 'El cuaderno de Carlos', english: "Carlos's notebook" },
];

const ARTICULOS_ITEMS: VocabItem[] = [
  { id: 'art-el', deckId: 'articulos', spanish: 'el / un', english: 'the / a (masculine singular)', hint: 'el cuaderno, un lápiz, el reloj' },
  { id: 'art-la', deckId: 'articulos', spanish: 'la / una', english: 'the / a (feminine singular)', hint: 'la mochila, una lección, la computadora' },
  { id: 'art-los', deckId: 'articulos', spanish: 'los / unos', english: 'the / some (masculine plural)', hint: 'los cuadernos, unos lápices, los relojes' },
  { id: 'art-las', deckId: 'articulos', spanish: 'las / unas', english: 'the / some (feminine plural)', hint: 'las mochilas, unas lecciones, las computadoras' },
  { id: 'art-pl-z', deckId: 'articulos', spanish: 'el lápiz → unos lápices', english: 'the pencil → some pencils', hint: 'Words ending in -z change z → c before adding -es!' },
  { id: 'art-pl-cion', deckId: 'articulos', spanish: 'la lección → unas lecciones', english: 'the lesson → some lessons', hint: 'Drop the accent mark on -ión in the plural!' },
  { id: 'art-pl-cons', deckId: 'articulos', spanish: 'el reloj → los relojes', english: 'the clock → the clocks', hint: 'Words ending in a consonant add -es' },
];

const NUMEROS_ITEMS: VocabItem[] = [
  { id: 'num-4', deckId: 'numeros', spanish: 'cuatro', english: '4' },
  { id: 'num-13', deckId: 'numeros', spanish: 'trece', english: '13' },
  { id: 'num-15', deckId: 'numeros', spanish: 'quince', english: '15' },
  { id: 'num-16', deckId: 'numeros', spanish: 'dieciséis', english: '16' },
  { id: 'num-17', deckId: 'numeros', spanish: 'diecisiete', english: '17' },
  { id: 'num-21', deckId: 'numeros', spanish: 'veintiuno', english: '21' },
  { id: 'num-25', deckId: 'numeros', spanish: 'veinticinco', english: '25' },
  { id: 'num-30', deckId: 'numeros', spanish: 'treinta', english: '30' },
  { id: 'num-38', deckId: 'numeros', spanish: 'treinta y ocho', english: '38' },
  { id: 'num-42', deckId: 'numeros', spanish: 'cuarenta y dos', english: '42' },
  { id: 'num-45', deckId: 'numeros', spanish: 'cuarenta y cinco', english: '45' },
  { id: 'num-50', deckId: 'numeros', spanish: 'cincuenta', english: '50' },
  { id: 'num-56', deckId: 'numeros', spanish: 'cincuenta y seis', english: '56' },
  { id: 'num-63', deckId: 'numeros', spanish: 'sesenta y tres', english: '63' },
  { id: 'num-72', deckId: 'numeros', spanish: 'setenta y dos', english: '72' },
  { id: 'num-81', deckId: 'numeros', spanish: 'ochenta y uno', english: '81' },
  { id: 'num-97', deckId: 'numeros', spanish: 'noventa y siete', english: '97' },
  { id: 'num-99', deckId: 'numeros', spanish: 'noventa y nueve', english: '99' },
  { id: 'num-100', deckId: 'numeros', spanish: 'cien', english: '100' },
];

const LA_HORA_ITEMS: VocabItem[] = [
  { id: 'hora-100', deckId: 'la-hora', spanish: 'Es la una.', english: "It's 1:00.", hint: 'Singular "Es la" only for 1:00–1:59!' },
  { id: 'hora-130', deckId: 'la-hora', spanish: 'Es la una y media.', english: "It's 1:30." },
  { id: 'hora-300', deckId: 'la-hora', spanish: 'Son las tres.', english: "It's 3:00.", hint: 'Plural "Son las" for 2:00–12:59' },
  { id: 'hora-415', deckId: 'la-hora', spanish: 'Son las cuatro y cuarto.', english: "It's 4:15.", hint: 'y cuarto = quarter past (:15)' },
  { id: 'hora-630', deckId: 'la-hora', spanish: 'Son las seis y media.', english: "It's 6:30.", hint: 'y media = half past (:30)' },
  { id: 'hora-845', deckId: 'la-hora', spanish: 'Son las nueve menos cuarto.', english: "It's 8:45.", hint: 'Next hour menos cuarto = :45' },
  { id: 'hora-1010', deckId: 'la-hora', spanish: 'Son las diez y diez.', english: "It's 10:10." },
  { id: 'hora-1200', deckId: 'la-hora', spanish: 'Son las doce.', english: "It's 12:00." },
  { id: 'hora-745', deckId: 'la-hora', spanish: 'Son las ocho menos cuarto.', english: "It's 7:45." },
  { id: 'hora-1130', deckId: 'la-hora', spanish: 'Son las once y media.', english: "It's 11:30." },
  { id: 'hora-8am', deckId: 'la-hora', spanish: 'a las ocho de la mañana', english: 'at 8:00 AM', hint: '"a las..." = at (what time)' },
  { id: 'hora-115pm', deckId: 'la-hora', spanish: 'a la una y cuarto de la tarde', english: 'at 1:15 PM' },
];

const GUSTAR_PREGUNTAS_ITEMS: VocabItem[] = [
  // Gustar
  { id: 'gus-1', deckId: 'gustar-preguntas', spanish: 'Me gusta la música.', english: 'I like music.', hint: 'Singular noun or verb -> gusta' },
  { id: 'gus-2', deckId: 'gustar-preguntas', spanish: 'Te gustan los libros.', english: 'You like books.', hint: 'Plural noun (los libros) -> gustan' },
  { id: 'gus-3', deckId: 'gustar-preguntas', spanish: 'No le gusta bailar.', english: 'He/She does not like to dance.', hint: 'Verb infinitive -> gusta' },
  { id: 'gus-4', deckId: 'gustar-preguntas', spanish: 'Nos gusta cantar.', english: 'We like to sing.' },
  { id: 'gus-5', deckId: 'gustar-preguntas', spanish: 'Les gustan las matemáticas.', english: 'They / You all like math.', hint: 'las matemáticas is plural -> gustan' },
  { id: 'gus-6', deckId: 'gustar-preguntas', spanish: 'No me gusta la tarea.', english: "I don't like homework." },
  // Question words + Ch.1 essentials
  { id: 'preg-adonde', deckId: 'gustar-preguntas', spanish: '¿Adónde?', english: 'Where (to)?' },
  { id: 'preg-ahora', deckId: 'gustar-preguntas', spanish: 'ahora', english: 'now' },
  { id: 'preg-cual', deckId: 'gustar-preguntas', spanish: '¿Cuál?, ¿Cuáles?', english: 'Which?; Which one(s)?' },
  { id: 'preg-porque', deckId: 'gustar-preguntas', spanish: '¿Por qué? / porque', english: 'Why? / because', hint: 'Two words + accent = Why? | One word = because' },
  { id: 'preg-dedonde', deckId: 'gustar-preguntas', spanish: '¿De dónde eres?', english: 'Where are you from?' },
  { id: 'preg-como', deckId: 'gustar-preguntas', spanish: '¿Cómo te llamas?', english: 'What is your name?', hint: 'Me llamo...' },
  { id: 'preg-hora', deckId: 'gustar-preguntas', spanish: '¿A qué hora es la clase?', english: 'At what time is the class?' },
  { id: 'preg-cuantos', deckId: 'gustar-preguntas', spanish: '¿Cuántos estudiantes hay?', english: 'How many students are there?' },
  { id: 'preg-donde', deckId: 'gustar-preguntas', spanish: '¿Dónde trabajas?', english: 'Where do you work?' },
  { id: 'preg-quien', deckId: 'gustar-preguntas', spanish: '¿Quién es?', english: 'Who is it?' },
  // Chapter 1 essentials from Answer Key #6
  { id: 'ch1-buenos', deckId: 'gustar-preguntas', spanish: 'Buenos días / Buenas tardes', english: 'Good morning / Good afternoon' },
  { id: 'ch1-estas', deckId: 'gustar-preguntas', spanish: '¿Cómo estás? / ¿Qué tal?', english: 'How are you? / How is it going?', hint: 'Muy bien, gracias.' },
  { id: 'ch1-gusto', deckId: 'gustar-preguntas', spanish: 'Mucho gusto / Encantado(a)', english: 'Nice to meet you' },
  { id: 'ch1-cortesia', deckId: 'gustar-preguntas', spanish: 'Por favor / De nada', english: "Please / You're welcome" },
  { id: 'ch1-despedida', deckId: 'gustar-preguntas', spanish: 'Hasta mañana / Adiós', english: 'See you tomorrow / Goodbye' },
  { id: 'ch1-objetos', deckId: 'gustar-preguntas', spanish: 'el lápiz / el cuaderno / la computadora', english: 'pencil / notebook / computer' },
];

export const DECKS: Deck[] = [
  { id: 'la-clase', title: '1. La Clase & Campus', subtitle: 'People, objects, places & academic terms (34 cards)', items: LA_CLASE_ITEMS },
  { id: 'las-materias', title: '2. Las Materias', subtitle: 'School subjects (21 cards)', items: LAS_MATERIAS_ITEMS },
  { id: 'verbos-ar', title: '3. Verbos (-AR)', subtitle: 'Verb meanings & conjugation endings (33 cards)', items: VERBOS_AR_ITEMS },
  { id: 'preposiciones', title: '4. Preposiciones', subtitle: 'Location & direction words (16 cards)', items: PREPOSICIONES_ITEMS },
  { id: 'dias-semana', title: '5. Días de la Semana', subtitle: 'Days & calendar questions (11 cards)', items: DIAS_SEMANA_ITEMS },
  { id: 'pronombres-ser', title: '6. Pronombres & SER', subtitle: 'Subject pronouns, ser & possession with de (12 cards)', items: PRONOMBRES_SER_ITEMS },
  { id: 'articulos', title: '7. Artículos & Plurales', subtitle: 'el/la/los/las & un/una/unos/unas (7 cards)', items: ARTICULOS_ITEMS },
  { id: 'numeros', title: '8. Números 0–100', subtitle: 'Key test numbers (19 cards)', items: NUMEROS_ITEMS },
  { id: 'la-hora', title: '9. Telling Time', subtitle: 'Es la una, Son las..., y cuarto, menos cuarto (12 cards)', items: LA_HORA_ITEMS },
  { id: 'gustar-preguntas', title: '10. Gustar, Preguntas & Ch.1', subtitle: 'Gustar, question words & greetings (22 cards)', items: GUSTAR_PREGUNTAS_ITEMS },
];

export const LOCUS_OBJECTS: LocusObjectDef[] = [
  { id: 'pizarra', vocabId: 'pizarra', spanish: 'la pizarra', english: 'blackboard', gender: 'f', hint: 'En la pared del frente (on the front wall)' },
  { id: 'borrador', vocabId: 'borrador', spanish: 'el borrador', english: 'eraser', gender: 'm', hint: 'Encima de la bandeja de la pizarra' },
  { id: 'tiza', vocabId: 'tiza', spanish: 'la tiza', english: 'chalk', gender: 'f', hint: 'Al lado del borrador (next to the eraser)' },
  { id: 'reloj', vocabId: 'reloj', spanish: 'el reloj', english: 'clock; watch', gender: 'm', hint: 'Encima de la pizarra (above the blackboard)' },
  { id: 'mapa', vocabId: 'mapa', spanish: 'el mapa', english: 'map', gender: 'm', hint: 'Masculine! Ends in -a, uses "el mapa"' },
  { id: 'escritorio', vocabId: 'escritorio', spanish: 'el escritorio', english: 'desk', gender: 'm', hint: 'Delante de la pizarra (in front of the blackboard)' },
  { id: 'papelera', vocabId: 'papelera', spanish: 'la papelera', english: 'wastebasket', gender: 'f', hint: 'Al lado del escritorio (next to the desk)' },
  { id: 'mesa', vocabId: 'mesa', spanish: 'la mesa', english: 'table', gender: 'f', hint: 'A la izquierda de la clase' },
  { id: 'libro', vocabId: 'libro', spanish: 'el libro', english: 'book', gender: 'm', hint: 'Encima de la mesa (on top of the table)' },
  { id: 'calculadora', vocabId: 'calculadora', spanish: 'la calculadora', english: 'calculator', gender: 'f', hint: 'Encima de la mesa, delante del libro' },
  { id: 'papel', vocabId: 'papel', spanish: 'el papel', english: 'paper', gender: 'm', hint: 'Encima de la mesa, al lado de la calculadora' },
  { id: 'pluma', vocabId: 'pluma', spanish: 'la pluma', english: 'pen', gender: 'f', hint: 'Encima del papel (on top of the paper)' },
  { id: 'silla', vocabId: 'silla', spanish: 'la silla', english: 'seat; chair', gender: 'f', hint: 'Delante de la mesa (in front of the table)' },
  { id: 'mochila', vocabId: 'mochila', spanish: 'la mochila', english: 'backpack', gender: 'f', hint: 'Al lado de la silla (next to the chair)' },
  { id: 'puerta', vocabId: 'puerta', spanish: 'la puerta', english: 'door', gender: 'f', hint: 'A la derecha de la clase' },
  { id: 'ventana', vocabId: 'ventana', spanish: 'la ventana', english: 'window', gender: 'f', hint: 'A la izquierda de la clase' },
];
