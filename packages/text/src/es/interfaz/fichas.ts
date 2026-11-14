import type { CatalogNote, Wallet } from '@llave-inglesa/domain';

/** Fichas de cada elemento (columna izquierda): persona, backup, dispositivo, ubicación, key y sus campos. */

export const campos = {
  sinOpciones: 'No hay opciones.',
  nombre: 'Nombre',
  ubicacion: 'Ubicación',
};

export const persona = {
  tipo: 'Persona',
  roles: { owner: 'Titular', heir: 'Heredero/a', custodian: 'Custodio/a', other: 'Otra persona' },
  rol: 'Rol',
  unicoTitular: 'Es el único titular: asigna otro antes de cambiarle el rol.',
  sabeDeMemoria: 'Sabe de memoria',
  pistaMemoria: 'Lo que recuerda sin apuntarlo. Un atacante que le coaccione lo obtiene.',
  viveEn: 'Vive en',
  sinIndicar: 'Sin indicar',
  pistaViveEn: 'Coaccionarle en otro sitio exige llevarle allí y cuesta algo más. Una caja fuerte o la del banco no cuentan: elige la casa.',
  pistaSinIndicar: 'Sin indicar, se supone que se le puede coaccionar en cualquier sitio sin recargo.',
  puedeEntrar: 'Puede entrar en',
  enNingunSitio: 'En ningún sitio. Los accesos se editan desde cada ubicación.',
  siempre: 'siempre',
  trasFallecer: (persona: string) => `tras fallecer ${persona}`,
  siNoPuede: (persona: string) => `si ${persona} no puede actuar`,
  desconocida: '?',
  llevaEncima: 'Lleva encima',
  movil: 'Móvil de firma',
  pistaLlevaEncima: 'Un móvil con la cartera (Nunchuk, Sparrow…) que va siempre con la persona.',
  eliminar: 'Eliminar persona',
  haceFaltaTitular: 'Tiene que haber al menos un titular.',
};

export const backup = {
  tipo: 'Backup',
  soportes: { metal: 'Metal (placa)', washers: 'Arandelas', paper: 'Papel', digital: 'Digital', other: 'Otro' },
  soporte: 'Soporte',
  queContiene: 'Qué contiene',
  pistaContenido: 'Un backup tiene que contener algo: el último elemento no se puede quitar.',
  cifrado: 'Cifrado',
  conContrasena: 'Cifrado con contraseña',
  pistaContrasena: 'Quien sepa la contraseña se indica en la ficha de cada persona (o en otro backup donde esté apuntada).',
  tambienCon: 'También cifrado con',
  pistaTambien: 'Otros secretos necesarios para leerlo (p. ej. un fichero cifrado con la clave de un dispositivo).',
  eliminar: 'Eliminar backup',
};

/**
 * Ruta de derivación habitual de cada tipo de cartera (BIP-48, 84, 49 y 86), como ejemplo en el campo vacío. Una key
 * FROST no tiene ruta estándar: Frostsnap usa la suya y viene en el descriptor que exporta.
 */
export const RUTA_HABITUAL: Record<Wallet['script'], string> = {
  wsh: "m/48'/0'/0'/2'",
  'sh-wsh': "m/48'/0'/0'/1'",
  wpkh: "m/84'/0'/0'",
  'sh-wpkh': "m/49'/0'/0'",
  tr: "m/86'/0'/0'",
};

export const cartera = {
  derivacion: 'Derivación',
  /** `tipo`: el tipo de cartera, o 'frost' si la key es FROST. */
  pistaDerivacion: (tipo: Wallet['script'] | 'frost') => (tipo === 'frost' ? 'la del descriptor de Frostsnap' : RUTA_HABITUAL[tipo]),
  errorDerivacion: (tipo: Wallet['script'] | 'frost') =>
    tipo === 'frost'
      ? 'Una ruta como 0/0: la que trae entre corchetes, tras el fingerprint, el descriptor que exporta Frostsnap.'
      : `Una ruta como ${RUTA_HABITUAL[tipo]} (con ' o h para las endurecidas).`,
  xpub: 'Xpub',
  pistaXpub: 'xpub6…  (también zpub, Zpub, tpub…)',
  convertida: (escrita: string, guardada: string) => `Escrita como ${escrita}: se guarda como ${guardada}, que es la misma clave.`,
};

export const hardware = {
  dispositivosDelEsquema: 'Dispositivos de este esquema',
  descatalogado: ' (descatalogado)',
  otro: 'Otro (escribir a mano)',
  fabricante: 'Fabricante',
  fabricanteDesconocido: 'Fabricante desconocido',
  coaccion: { decoy: 'señuelo', wipe: 'borrado' },
  antiExfil: 'anti-exfil',
  conCoaccion: (tipos: readonly string[]) => `PIN de coacción (${tipos.join(' y ')})`,
  sinCoaccion: 'sin PIN de coacción',
  registraMultisig: 'registra multisig',
  montable: 'se puede montar en casa',
  noRegistraMultisig: 'no registra multisig',
  firmaMiniscript: (desde?: string) => (desde ? `firma Miniscript desde el firmware ${desde}` : 'firma Miniscript'),
  miniscriptEdge: 'firma Miniscript solo con el firmware Edge',
  noFirmaMiniscript: 'no firma Miniscript',
  firmaTaproot: (desde?: string) => (desde ? `firma Taproot desde el firmware ${desde}` : 'firma Taproot'),
  taprootEdge: 'firma Taproot solo con el firmware Edge',
  noFirmaTaproot: 'no firma Taproot',
  frost: 'guarda shares FROST (no semillas)',
  sinPin: 'sin PIN',
  notas: {
    'same-vendor-coordinator':
      'Su anti-exfil cuenta con la aleatoriedad que pone en cada firma la app del móvil, que es del mismo fabricante: protege de un dispositivo manipulado, no de un fabricante malicioso, que controlaría los dos extremos.',
  } as Record<CatalogNote, string>,
  segunCatalogo: (fecha: string, rasgos: readonly string[]) => `Según el catálogo (${fecha}): ${rasgos.join(' · ')}.`,
  fuente: 'Fuente',
};

export const dispositivo = {
  tipo: 'Dispositivo',
  tipos: { stateful: 'Guarda keys', stateless: 'Stateless' },
  coaccion: {
    ambas: 'Bajo amenaza das otro PIN que abre un wallet señuelo o borra el dispositivo.',
    senuelo: 'Bajo amenaza das otro PIN que abre un wallet señuelo.',
    borrado: 'Bajo amenaza das otro PIN que borra el dispositivo.',
    generico: 'Bajo amenaza das otro PIN (señuelo o borrado).',
    noLaEvita: 'Encarece la llave inglesa, pero no la evita: un atacante informado puede saber que existe.',
  },
  modelo: 'Modelo',
  fabricante: 'Fabricante',
  nombreModelo: 'Nombre del modelo',
  opcional: 'opcional',
  firmware: 'Firmware instalado',
  pistaFirmware: 'p. ej. 5.6.0',
  tipoTitulo: 'Tipo',
  tipoDispositivo: 'Tipo de dispositivo',
  pistaStateful: 'Guarda las keys en su memoria (Trezor, Jade, Passport…). Quien lo tenga y sepa el PIN puede firmar.',
  pistaStateless: 'No guarda nada: hay que cargarle la semilla cada vez (SeedSigner, Krux…).',
  keysQueGuarda: 'Keys que guarda',
  sharesQueGuarda: 'Shares FROST que guarda',
  pistaShares: 'En FROST, cada dispositivo guarda su share y firman juntos los que bastan; la key entera no está en ninguno.',
  sinPin: 'Este modelo no tiene PIN: su share la protege el móvil emparejado con la key.',
  keysQueFirmas: 'Keys que firmas con él',
  sinIndicar: 'Sin indicar',
  pistaSinIndicar: 'Volver a asumir que cualquier semilla puede pasar por él',
  cargasSinIndicar: 'Sin indicar: asumimos que cualquier frase semilla que tengas escrita puede pasar por él.',
  cargas: 'Semillas que cargas en él para firmar.',
  antiExfil: 'Tiene anti-exfil: un firmware malicioso no podría filtrarlas en las firmas (si el software con el que firmas lo usa).',
  sinAntiExfil: 'Un firmware malicioso podría filtrarlas en las firmas.',
  seguridad: 'Seguridad y funciones',
  pin: 'Protegido por PIN',
  pistaPin: 'Quien sepa el PIN se indica en la ficha de cada persona.',
  pinCoaccion: 'PIN de coacción configurado',
  semillasExternas: 'Firma con semillas externas',
  pistaSemillasExternas: 'Puede cargar temporalmente otra semilla para firmar con ella.',
  multisigRegistrado: 'Multisig registrado',
  pistaMultisig: 'Guarda la configuración del wallet, y por tanto todas las xpubs.',
  miniscript: {
    unsupported:
      'Este modelo no firma Miniscript, y la política de este esquema lo necesita: con él no se puede firmar esta cartera. Habría que cargar su semilla en otro dispositivo que sí lo firme. Resta usabilidad.',
    'old-firmware': (desde: string) =>
      `Firma Miniscript desde el firmware ${desde}: con este no puede firmar esta cartera, que lo necesita. Actualízalo. Mientras, resta usabilidad.`,
    edgeSinVersion:
      'Firma Miniscript, que esta cartera necesita, solo con el firmware Edge. Indica la versión para comprobarlo: con la serie normal no puede firmarla.',
    edge: 'Con el firmware Edge firma Miniscript, pero Coinkite lo desaconseja para cantidades grandes: es experimental.',
  },
  procedencia: 'Procedencia',
  montaje: 'Montaje',
  montajes: { unset: 'Sin indicar', self: 'Montado en casa', bought: 'Comprado montado' },
  pistaMontadoEnCasa: 'Montado con piezas compradas por separado: el fabricante no toca el aparato, así que no pudo llegarte manipulado. No resta.',
  precinto: 'Precinto de seguridad',
  precintos: { unset: 'Sin indicar', intact: 'Intacto', broken: 'Roto, sin precinto o sin comprobar' },
  compra: 'Dónde se compró',
  compras: {
    unset: 'Sin indicar',
    manufacturer: 'Al fabricante',
    'official-reseller': 'Revendedor oficial',
    'unofficial-shop': 'Tienda no oficial',
    'second-hand': 'Segunda mano o reacondicionado',
  },
  pistaProcedencia: 'Sin indicar no resta, igual que comprado al fabricante con el precinto intacto.',
  riesgo: (motivo: string, esfuerzo: string) =>
    `Pudo llegarte manipulado (${motivo}): es una vía de robo de esfuerzo ${esfuerzo} que regala las semillas que pasan por él.`,
  eliminar: 'Eliminar dispositivo',
};

export const key = {
  tipo: 'Key',
  fuentes: {
    'device-rng': 'RNG de dispositivo',
    'software-rng': 'RNG de software',
    dice: 'Dados',
    coin: 'Moneda',
    cards: 'Cartas',
    unknown: 'Desconocido',
  },
  software: 'Software',
  tiradas: 'nº tiradas',
  quitarFuente: 'Quitar fuente',
  fuerzas: { weak: 'Débil', phrase: 'Frase', random: 'Aleatoria larga' },
  pistasFuerza: {
    unset: 'Sin indicar: se trata como débil. Elige cómo es para que el análisis sea realista.',
    weak: 'Una palabra, un nombre o una fecha. Con la semilla en la mano, se adivina casi gratis.',
    phrase: 'Varias palabras elegidas por ti. Con la semilla, adivinarla exige mucho cómputo y algo de suerte.',
    random: 'Generada al azar y larga (p. ej. 6 o más palabras con dados). No se puede adivinar.',
  },
  enMemoria: 'en memoria',
  fraseSemilla: 'frase semilla',
  requierePassphrase: 'Requiere passphrase',
  pistaPassphrase: 'Sin la passphrase, la semilla sola no sirve.',
  comoEsPassphrase: 'Cómo es la passphrase',
  enLaCartera: 'En la cartera',
  fingerprint: 'Fingerprint',
  opcional: 'opcional',
  pistaCartera:
    'Opcional: con las xpubs de todas las keys, Esquema muestra el descriptor y la primera dirección. Más cómodo: importar el descriptor desde Esquema.',
  dondeEsta: 'Dónde está',
  enNingunSitio: 'En ningún sitio: si nadie la sabe de memoria, esta key está perdida.',
  entropia: 'Entropía',
  fuente: 'Fuente',
  pistaMezcla: 'Si mezclas varias fuentes, basta con que una sea buena (dados, moneda o cartas, solo si llegan a 128 bits)… salvo que el dispositivo que las mezcla esté comprometido.',
  entropiaPropia: {
    suficiente: (bits: number) => `≈ ${bits} bits de entropía propia: llega al estándar (128).`,
    sola: (bits: number) => `Solo ≈ ${bits} bits de entropía propia, menos de los 128 del estándar (50 dados o 128 monedas): la semilla se puede adivinar por fuerza bruta.`,
    mezcla: (bits: number) => `Solo ≈ ${bits} bits de entropía propia, menos de los 128 del estándar (50 dados o 128 monedas): si el RNG falla, no la protege.`,
    sinNumeroSola: 'Indica cuántas tiradas: sin el número no cuentan como entropía y la semilla se trata como adivinable por fuerza bruta.',
    sinNumeroMezcla: 'Indica cuántas tiradas: sin el número no cuentan como entropía ni protegen si el RNG falla.',
    sinNumero: 'Alguna fuente no dice cuántas tiradas: esa no cuenta.',
  },
  /** «… una guía paso a paso es {enlace}, de Estudio Bitcoin.» */
  moneda: { antes: 'Hay varias formas de crear la semilla a mano con una moneda; una guía paso a paso es', enlace: 'semilla-moneda', despues: ', de Estudio Bitcoin.' },
  generacion: 'Generación',
  estaEn: (dispositivo: string) => `Esta key está en ${dispositivo}. ¿Se generó ahí?`,
  estaEnVarios: 'Esta key está en varios dispositivos. ¿Se generó en alguno?',
  siRellenar: 'Sí, rellenar',
  pistaRellenar: 'Rellena la entropía (RNG del dispositivo) y el fabricante, modelo y firmware con que se generó.',
  aMano: 'Calculada a mano',
  pistaAMano: 'Sin dispositivo ni software que haya derivado la semilla.',
  generadaEn: 'Generada en',
  fabricanteOSoftware: 'Fabricante o software',
  nombreModelo: 'Nombre del modelo',
  firmware: 'Firmware con el que se generó',
  pistaFirmware: 'p. ej. 5.6.0',
  firmwareDeEntonces: 'Cuenta el firmware de cuando se generó la semilla, no el que tenga ahora el dispositivo.',
  verificada: 'Verificada de forma independiente',
  pistaVerificada: 'Comprobaste con otra herramienta que la semilla sale de tu entropía (p. ej. tus tiradas de dados).',
  verificarSinEntropiaPropia:
    'Verificar solo protege si hay una fuente tuya (dados, moneda o cartas): demuestra que la semilla sale de esa entropía, no que la entropía sea buena. Si solo hay RNG (de un dispositivo, de un software o desconocido), un fallo en él la compromete igual.',
  verificarConRng:
    'Mezclando un RNG con tus tiradas, normalmente no se puede verificar: la parte del RNG es secreta y otra herramienta no puede recalcularla. Para poder verificar, genera la frase semilla solo con tu entropía (dados o moneda) y recalcúlala en otra herramienta.',
  eliminar: 'Eliminar key',
  haceFaltaKey: 'Tiene que haber al menos una key.',
  reparto: {
    titulo: 'Cómo es',
    etiqueta: 'Cómo es la key',
    opciones: { seed: 'Semilla', shamir: 'Shamir', frost: 'FROST' },
    pistas: {
      seed: 'Una frase semilla: quien la tiene, tiene la key.',
      shamir:
        'La semilla existe y la guarda el dispositivo, pero su backup está repartido en shares (SLIP-39 en Trezor, SSKR en Keystone o Passport): bastan unas cuantas para recuperarla.',
      frost:
        'Las shares se generan entre todos los dispositivos y nunca se juntan (FROST, como en Frostsnap): cada dispositivo guarda la suya y firman juntos los que bastan. No hay semilla ni passphrase, y en la cadena es una sola key Taproot.',
    },
    bastan: 'Shares que bastan',
    deN: (n: number) => `de ${n}`,
    shares: 'Shares',
    share: (n: number) => `Share ${n}`,
    anadirShare: 'Share',
    quitarShare: (n: number) => `Quitar la share ${n}`,
    pistaQuitar: 'Quitar una share la quita también de los backups, memorias y dispositivos donde estuviera.',
    pistaASemilla: 'Volver a «Semilla» quita las shares de todos los backups, memorias y dispositivos.',
    noFrost: 'No puede ser FROST mientras:',
    bloqueos: {
      'seed-written': (donde: string) => `su frase semilla esté en ${donde} (en FROST no existe semilla)`,
      'held-by': (dispositivos: string) => `la guarde o cargue entera ${dispositivos} (en FROST cada dispositivo guarda solo su share)`,
      passphrase: 'lleve passphrase (FROST no la admite)',
    },
    noShamir: 'Para pasar a Shamir, quita antes las shares de los dispositivos (en Shamir el dispositivo guarda la key entera).',
    moviles: 'Móviles emparejados',
    sinIndicar: 'Sin indicar',
    pistaMovilesSinIndicar:
      'Sin indicar, la share de cada dispositivo se da por usable sin nada más (ante la duda, lo peor). En Frostsnap va cifrada: solo se usa con un móvil u ordenador emparejado, o teniendo tantos dispositivos como bastan.',
    pistaMoviles:
      'La share de cada dispositivo va cifrada con una clave que guarda el móvil emparejado (tras su bloqueo de pantalla): sin él, solo sirve teniendo tantos dispositivos como bastan, con los que se empareja uno nuevo.',
    sinOrdenadores: 'No hay ningún ordenador ni móvil en el esquema: añade uno para emparejarlo.',
    enDispositivo: (n: number) => `share ${n} en el dispositivo`,
    enBackup: (n: number) => `share ${n}`,
  },
};

export const ubicacion = {
  tipo: 'Ubicación',
  tipos: { physical: 'Física', device: 'Dispositivo', cloud: 'Nube' },
  pistasTipo: {
    physical: 'Casa, caja del banco… Se ataca con una intrusión y se pierde con un incendio o una inundación.',
    device: 'Portátil, disco duro… Se ataca con robo o malware y se pierde con una avería o un robo.',
    cloud: 'Una cuenta en la nube. Se ataca en remoto (hackeo) y se pierde si se cierra o pierdes el acceso. Cifra lo que guardes aquí.',
  },
  tipoUbicacion: 'Tipo de ubicación',
  proteccion: 'Protección',
  protecciones: { none: 'Ninguna', 'home-safe': 'Caja fuerte', 'bank-box': 'Caja del banco' },
  pistasProteccion: {
    none: 'Una casa, un piso, una oficina… Entrar sin nadie presente cuesta poco.',
    'home-safe':
      'Una caja fuerte doméstica: hay que encontrarla y forzarla. Si está dentro de casa, el robo exige entrar en ambas, y un incendio o una inundación en casa también le llegan.',
    'bank-box':
      'Una caja de seguridad en un banco: lo más difícil de asaltar. Para obligarte a abrirla hay que llevarte allí en horario, y su cámara acorazada resiste mucho mejor un incendio o una inundación.',
  },
  contieneOtras: 'Dentro de esta ubicación hay otras, así que no puede ir dentro de ninguna:',
  dentroDe: 'Dentro de',
  pistaDentroDe: 'P. ej. la caja fuerte, dentro de Casa: para llegar a ella hay que entrar primero en la casa.',
  porSuCuenta: 'Ninguna: está por su cuenta',
  quienEntra: 'Quién puede entrar',
  acceso: 'Acceso',
  nadie: 'Nadie tiene acceso: lo que haya aquí es inalcanzable.',
  pistaNoPuede: '"No puede actuar" = incapacidad o fallecimiento (p. ej. poder notarial preventivo o tutela).',
  siempre: 'Siempre',
  trasFallecer: (persona: string) => `Tras fallecer ${persona}`,
  siNoPuede: (persona: string) => `Si ${persona} no puede actuar`,
  quitarAcceso: 'Quitar acceso',
  queHay: 'Qué hay aquí',
  dispositivo: 'Dispositivo',
  stateless: 'Stateless',
  backup: 'Backup',
  ordenador: 'Ordenador de firma',
  eliminar: 'Eliminar ubicación',
  eliminarCon: (n: number) => `Eliminar ubicación y sus ${n} objetos`,
  confirmarEliminar: {
    titulo: (ubicacion: string) => `¿Eliminar ${ubicacion}?`,
    mensaje: (n: number, dentro: readonly string[]) =>
      `Se eliminan también ${n === 1 ? 'el objeto que contiene' : `los ${n} objetos que contiene`}.${dentro.length ? ` ${dentro.join(' y ')} ${dentro.length === 1 ? 'se queda' : 'se quedan'}, por su cuenta.` : ''} Se puede deshacer.`,
  },
  haceFalta: 'Tiene que haber al menos una ubicación.',
};

export const ordenador = {
  tipo: 'Ordenador de firma',
  uso: 'Uso',
  usos: { daily: 'De uso general', dedicated: 'Dedicado' },
  pistasUso: {
    daily:
      'El de todos los días: navegador, correo, programas. Su malware puede cambiar la dirección de destino o la de cambio: comprueba siempre en el dispositivo y compara el destino por otro canal. Resta algo de seguridad, y meterle malware es fácil (esfuerzo 1): lee la cartera y ataca los dispositivos con un fallo conocido que se le conectan.',
    dedicated: 'Solo para firmar, e instalado a conciencia. No resta seguridad, y meterle malware es mucho más difícil (esfuerzo 3).',
  },
  cartera: 'Guarda la cartera',
  pistaCartera:
    'Sparrow, Nunchuk… guardan la cartera y, con ella, el descriptor: quien llegue a este ordenador lo tiene. Para la recuperación es una copia más, pero poco fiable (se estropea o se formatea): no sustituye a un backup.',
  dondeEsta: 'Dónde está',
  guardadoEn: (ubicacion: string) => `Guardado en ${ubicacion}`,
  loLleva: (persona: string) => `Lo lleva encima ${persona}`,
  pistaGuardado: 'Quien entre en esta ubicación se lo lleva, y un incendio o una inundación lo destruyen.',
  pistaLleva:
    'Va siempre con su dueño: no se lo lleva quien entra en casa, sino quien le coaccione. Si fallece, cuenta como perdido: sus herederos no sabrán desbloquearlo.',
  conectados: 'Se le conectan por cable o Bluetooth',
  sinIndicar: 'Sin indicar',
  pistaSinIndicar: 'Vuelve a «sin indicar»: se supone que se conectan todos.',
  sinDispositivos: 'No hay dispositivos en el esquema.',
  explotable: (aviso: string) => `Tiene un fallo explotable desde un ordenador con malware (${aviso}).`,
  conectadosSinIndicar:
    'Sin indicar, se supone que se conectan todos (ante la duda, lo peor). Un malware en este ordenador ataca los que tienen un fallo conocido. Desmarca los que solo usas por QR o microSD.',
  pistaConectados: 'Un malware en este ordenador ataca los que tienen un fallo conocido. Los que solo usas por QR o microSD no cuentan.',
  eliminar: 'Eliminar ordenador',
};

/** Esquema › Descriptor de la cartera. */
export const descriptor = {
  copiado: 'Copiado',
  titulo: 'Descriptor de la cartera',
  importar: 'Importar',
  pistaSinXpubs:
    'Importa el descriptor que ya tienes (Sparrow, Nunchuk, Specter, Liana…) o pega la xpub en la ficha de cada key: se obtiene el descriptor y la primera dirección, para comprobar que coincide con tu cartera. No permite gastar, pero sí ver tu saldo.',
  imprimir: 'Imprimir o guardar en PDF',
  tipoDireccion: 'Tipo de dirección',
  frost: 'Una key FROST es una sola key Taproot: la cartera se escribe en Taproot (bc1p…) y no hay que guardar ningún descriptor, porque las shares bastan para recuperarla. Para vigilarla en otro software, Frostsnap exporta el suyo.',
  noFirmanTaproot: (nombres: string) => `No firman Taproot (o no con su firmware) y no pueden firmar esta cartera: ${nombres}.`,
  taprootEdge: (nombres: string) => `Solo firman Taproot con el firmware experimental Edge: ${nombres}.`,
  cuantico:
    'En Taproot, la clave pública queda a la vista en la cadena desde que se reciben los bitcoins, no solo al gastarlos como en SegWit. Hoy no supone ningún riesgo, pero un ordenador cuántico capaz de romper estas claves podría gastar cualquier salida Taproot, también las que tienen un árbol de scripts. Hay propuestas de salidas resistentes (BIP-360).',
  ordenImporta: 'Con multi (no sortedmulti) el orden de las keys importa: es el de la política.',
  miniscript: 'Con espera (o umbrales anidados), la cartera se escribe en Miniscript: siempre SegWit nativo (wsh), sin elegir tipo de dirección. Hace falta una cartera que lo admita, como Liana, y dispositivos que lo firmen.',
  privacidad: 'Con las xpubs, este documento deja ver tu saldo y todos tus movimientos. Guárdalo cifrado.',
  noFirman: (nombres: string) => `No firman Miniscript y no pueden firmar esta cartera: ${nombres}.`,
  soloEdge: (nombres: string) => `Solo la firman con el firmware Edge, experimental: ${nombres}.`,
  descriptor: 'Descriptor',
  testnet: 'testnet',
  copiarDescriptor: 'Copiar el descriptor',
  primeraDireccion: 'Primera dirección de recepción',
  copiarDireccion: 'Copiar la dirección',
  pistaDireccion:
    'Compárala con la primera dirección de recepción de tu cartera (o la que muestra tu dispositivo). Si coincide, el descriptor es el bueno.',
  aImportar: 'Descriptor a importar',
  ejemplo: 'wsh(sortedmulti(2,[a1b2c3d4/48h/0h/0h/2h]xpub…/<0;1>/*,…))#…',
  soloPublico: 'Solo la parte pública: xpubs, fingerprints y derivaciones. Nunca palabras ni claves privadas.',
  importarDescriptor: 'Importar descriptor',
  usarSuPolitica: 'Usar la política del descriptor',
  importado: (emparejadas: readonly string[]) => `Importado: ${emparejadas.join('; ')}.`,
  porOrden:
    'Las emparejadas por orden pueden no ser la key que crees: comprueba en la ficha de cada una que el fingerprint es el de su dispositivo o su backup, o corrige los nombres.',
};
