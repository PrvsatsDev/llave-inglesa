import type * as es from '../../es/interfaz/fichas.ts';
import { RUTA_HABITUAL } from '../../es/interfaz/fichas.ts';

/** Each item's panel (left column): person, backup, device, location, key and their fields. */

export const campos: typeof es.campos = {
  sinOpciones: 'No options.',
  nombre: 'Name',
  ubicacion: 'Location',
};

export const persona: typeof es.persona = {
  tipo: 'Person',
  roles: { owner: 'Owner', heir: 'Heir', custodian: 'Custodian', other: 'Other person' },
  rol: 'Role',
  unicoTitular: 'They are the only owner: assign another one before changing their role.',
  sabeDeMemoria: 'Knows by heart',
  pistaMemoria: 'What they remember without writing it down. An attacker who coerces them gets it.',
  viveEn: 'Lives at',
  sinIndicar: 'Not set',
  pistaViveEn: 'Coercing them somewhere else means taking them there, which costs a bit more. A safe or a bank box does not count: choose the home.',
  pistaSinIndicar: 'Not set: they are assumed to be coercible anywhere at no extra cost.',
  puedeEntrar: 'Has access to',
  enNingunSitio: 'Nowhere. Access is edited from each location.',
  siempre: 'always',
  trasFallecer: (persona: string) => `after the death of ${persona}`,
  siNoPuede: (persona: string) => `if ${persona} cannot act`,
  desconocida: '?',
  llevaEncima: 'Carries',
  movil: 'Signing phone',
  pistaLlevaEncima: 'A phone with the wallet (Nunchuk, Sparrow…) that always goes with the person.',
  eliminar: 'Delete person',
  haceFaltaTitular: 'There must be at least one owner.',
};

export const backup: typeof es.backup = {
  tipo: 'Backup',
  soportes: { metal: 'Metal (plate)', washers: 'Washers', paper: 'Paper', digital: 'Digital', other: 'Other' },
  soporte: 'Medium',
  queContiene: 'What it contains',
  pistaContenido: 'A backup has to contain something: the last item cannot be removed.',
  cifrado: 'Encryption',
  conContrasena: 'Encrypted with a password',
  pistaContrasena: 'Who knows the password is set in each person’s panel (or in another backup where it is written down).',
  tambienCon: 'Also encrypted with',
  pistaTambien: 'Other secrets needed to read it (e.g. a file encrypted with a device’s key).',
  eliminar: 'Delete backup',
};

export const cartera: typeof es.cartera = {
  derivacion: 'Derivation',
  pistaDerivacion: (tipo) => (tipo === 'frost' ? "the one in Frostsnap's descriptor" : RUTA_HABITUAL[tipo]),
  errorDerivacion: (tipo) =>
    tipo === 'frost'
      ? 'A path like 0/0: the one in brackets, after the fingerprint, in the descriptor Frostsnap exports.'
      : `A path like ${RUTA_HABITUAL[tipo]} (with ' or h for hardened steps).`,
  xpub: 'Xpub',
  pistaXpub: 'xpub6…  (also zpub, Zpub, tpub…)',
  convertida: (escrita: string, guardada: string) => `Written as ${escrita}: it is saved as ${guardada}, which is the same key.`,
};

export const hardware: typeof es.hardware = {
  dispositivosDelEsquema: 'Devices in this setup',
  descatalogado: ' (discontinued)',
  otro: 'Other (type it in)',
  fabricante: 'Manufacturer',
  fabricanteDesconocido: 'Unknown manufacturer',
  coaccion: { decoy: 'decoy', wipe: 'wipe' },
  antiExfil: 'anti-exfil',
  conCoaccion: (tipos: readonly string[]) => `duress PIN (${tipos.join(' and ')})`,
  sinCoaccion: 'no duress PIN',
  registraMultisig: 'registers multisig',
  montable: 'can be assembled at home',
  noRegistraMultisig: 'does not register multisig',
  firmaMiniscript: (desde?: string) => (desde ? `signs Miniscript from firmware ${desde}` : 'signs Miniscript'),
  miniscriptEdge: 'signs Miniscript only with the Edge firmware',
  noFirmaMiniscript: 'does not sign Miniscript',
  firmaTaproot: (desde?: string) => (desde ? `signs Taproot from firmware ${desde}` : 'signs Taproot'),
  taprootEdge: 'signs Taproot only with the Edge firmware',
  noFirmaTaproot: 'does not sign Taproot',
  frost: 'holds FROST shares (not seeds)',
  sinPin: 'no PIN',
  notas: {
    'same-vendor-coordinator':
      'Its anti-exfil relies on the randomness the phone app adds to each signature, and the app is from the same manufacturer: it protects against a tampered device, not against a malicious manufacturer, who would control both ends.',
  },
  segunCatalogo: (fecha: string, rasgos: readonly string[]) => `According to the catalog (${fecha}): ${rasgos.join(' · ')}.`,
  fuente: 'Source',
};

export const dispositivo: typeof es.dispositivo = {
  tipo: 'Device',
  tipos: { stateful: 'Stores keys', stateless: 'Stateless' },
  coaccion: {
    ambas: 'Under threat you give another PIN that opens a decoy wallet or wipes the device.',
    senuelo: 'Under threat you give another PIN that opens a decoy wallet.',
    borrado: 'Under threat you give another PIN that wipes the device.',
    generico: 'Under threat you give another PIN (decoy or wipe).',
    noLaEvita: 'It makes a wrench attack more expensive, but does not prevent it: an informed attacker may know it exists.',
  },
  modelo: 'Model',
  fabricante: 'Manufacturer',
  nombreModelo: 'Model name',
  opcional: 'optional',
  firmware: 'Installed firmware',
  pistaFirmware: 'e.g. 5.6.0',
  tipoTitulo: 'Type',
  tipoDispositivo: 'Device type',
  pistaStateful: 'Stores the keys in its memory (Trezor, Jade, Passport…). Whoever has it and knows the PIN can sign.',
  pistaStateless: 'Stores nothing: the seed has to be loaded every time (SeedSigner, Krux…).',
  keysQueGuarda: 'Keys it stores',
  sharesQueGuarda: 'FROST shares it stores',
  pistaShares: 'In FROST, each device stores its share and enough of them sign together; the whole key is on none of them.',
  sinPin: 'This model has no PIN: its share is protected by the phone paired with the key.',
  keysQueFirmas: 'Keys you sign with on it',
  sinIndicar: 'Unspecified',
  pistaSinIndicar: 'Go back to assuming any seed can go through it',
  cargasSinIndicar: 'Unspecified: we assume any seed phrase you have written down can go through it.',
  cargas: 'Seeds you load into it to sign.',
  antiExfil: 'It has anti-exfil: malicious firmware could not leak them in the signatures (if the software you sign with uses it).',
  sinAntiExfil: 'Malicious firmware could leak them in the signatures.',
  seguridad: 'Security and features',
  pin: 'PIN-protected',
  pistaPin: 'Who knows the PIN is set in each person’s panel.',
  pinCoaccion: 'Duress PIN set up',
  semillasExternas: 'Signs with external seeds',
  pistaSemillasExternas: 'Can temporarily load another seed to sign with it.',
  multisigRegistrado: 'Multisig registered',
  pistaMultisig: 'Stores the wallet configuration, and therefore all the xpubs.',
  miniscript: {
    unsupported:
      'This model does not sign Miniscript, and this setup’s policy needs it: it cannot sign this wallet. Its seed would have to be loaded into another device that does. It lowers usability.',
    'old-firmware': (desde: string) =>
      `It signs Miniscript from firmware ${desde}: with this one it cannot sign this wallet, which needs it. Update it. Meanwhile, it lowers usability.`,
    edgeSinVersion:
      'It signs Miniscript, which this wallet needs, only with the Edge firmware. Enter the version to check: with the regular series it cannot sign it.',
    edge: 'With the Edge firmware it signs Miniscript, but Coinkite advises against it for large amounts: it is experimental.',
  },
  procedencia: 'Origin',
  montaje: 'Assembly',
  montajes: { unset: 'Not specified', self: 'Assembled at home', bought: 'Bought assembled' },
  pistaMontadoEnCasa: 'Assembled from parts bought separately: the manufacturer never touches the device, so it cannot have reached you tampered with. Nothing is subtracted.',
  precinto: 'Security seal',
  precintos: { unset: 'Not specified', intact: 'Intact', broken: 'Broken, no seal or not checked' },
  compra: 'Where it was bought',
  compras: {
    unset: 'Not specified',
    manufacturer: 'From the manufacturer',
    'official-reseller': 'Official reseller',
    'unofficial-shop': 'Unofficial shop',
    'second-hand': 'Second-hand or refurbished',
  },
  pistaProcedencia: 'Not specified subtracts nothing, just like bought from the manufacturer with the seal intact.',
  riesgo: (motivo: string, esfuerzo: string) =>
    `It may have reached you tampered with (${motivo}): it is a theft route of effort ${esfuerzo} that gives away the seeds that go through it.`,
  eliminar: 'Delete device',
};

export const key: typeof es.key = {
  tipo: 'Key',
  fuentes: {
    'device-rng': 'Device RNG',
    'software-rng': 'Software RNG',
    dice: 'Dice',
    coin: 'Coin',
    cards: 'Cards',
    unknown: 'Unknown',
  },
  software: 'Software',
  tiradas: 'no. of rolls',
  quitarFuente: 'Remove source',
  fuerzas: { weak: 'Weak', phrase: 'Phrase', random: 'Long random' },
  pistasFuerza: {
    unset: 'Unspecified: treated as weak. Choose what it is like so the analysis is realistic.',
    weak: 'A word, a name or a date. With the seed in hand, it is guessed almost for free.',
    phrase: 'Several words chosen by you. With the seed, guessing it takes a lot of computing and some luck.',
    random: 'Randomly generated and long (e.g. 6 or more words with dice). It cannot be guessed.',
  },
  enMemoria: 'in memory',
  fraseSemilla: 'seed phrase',
  requierePassphrase: 'Requires a passphrase',
  pistaPassphrase: 'Without the passphrase, the seed alone is useless.',
  comoEsPassphrase: 'What the passphrase is like',
  enLaCartera: 'In the wallet',
  fingerprint: 'Fingerprint',
  opcional: 'optional',
  pistaCartera:
    'Optional: with the xpubs of all the keys, Setup shows the descriptor and the first address. Easier: import the descriptor from Setup.',
  dondeEsta: 'Where it is',
  enNingunSitio: 'Nowhere: if nobody knows it by heart, this key is lost.',
  entropia: 'Entropy',
  fuente: 'Source',
  pistaMezcla: 'If you mix several sources, one good one is enough (dice, coin or cards, only if they reach 128 bits)… unless the device that mixes them is compromised.',
  entropiaPropia: {
    suficiente: (bits: number) => `≈ ${bits} bits of own entropy: meets the standard (128).`,
    sola: (bits: number) => `Only ≈ ${bits} bits of own entropy, below the standard 128 (50 dice or 128 coin flips): the seed can be guessed by brute force.`,
    mezcla: (bits: number) => `Only ≈ ${bits} bits of own entropy, below the standard 128 (50 dice or 128 coin flips): if the RNG fails, it does not protect the seed.`,
    sinNumeroSola: 'Set how many rolls: without the number they do not count as entropy and the seed is treated as guessable by brute force.',
    sinNumeroMezcla: 'Set how many rolls: without the number they do not count as entropy nor protect if the RNG fails.',
    sinNumero: 'Some source does not say how many rolls: that one does not count.',
  },
  moneda: { antes: 'There are several ways to create the seed by hand with a coin; a step-by-step guide (in Spanish) is', enlace: 'semilla-moneda', despues: ', by Estudio Bitcoin.' },
  generacion: 'Generation',
  estaEn: (dispositivo: string) => `This key is on ${dispositivo}. Was it generated there?`,
  estaEnVarios: 'This key is on several devices. Was it generated on one of them?',
  siRellenar: 'Yes, fill it in',
  pistaRellenar: 'Fills in the entropy (the device’s RNG) and the manufacturer, model and firmware it was generated with.',
  aMano: 'Calculated by hand',
  pistaAMano: 'No device or software derived the seed.',
  generadaEn: 'Generated on',
  fabricanteOSoftware: 'Manufacturer or software',
  nombreModelo: 'Model name',
  firmware: 'Firmware it was generated with',
  pistaFirmware: 'e.g. 5.6.0',
  firmwareDeEntonces: 'What counts is the firmware when the seed was generated, not the one the device has now.',
  verificada: 'Independently verified',
  pistaVerificada: 'You checked with another tool that the seed comes from your entropy (e.g. your dice rolls).',
  verificarSinEntropiaPropia:
    'Verifying only protects if there is a source of your own (dice, coin or cards): it proves the seed comes from that entropy, not that the entropy is good. If there is only an RNG (a device’s, a software’s or unknown), a flaw in it compromises the seed all the same.',
  verificarConRng:
    'Mixing an RNG with your rolls usually cannot be verified: the RNG part is secret and another tool cannot recompute it. To be able to verify, generate the seed phrase from your own entropy only (dice or coin) and recompute it in another tool.',
  eliminar: 'Delete key',
  haceFaltaKey: 'There must be at least one key.',
  reparto: {
    titulo: 'What it is',
    etiqueta: 'What the key is',
    opciones: { seed: 'Seed', shamir: 'Shamir', frost: 'FROST' },
    pistas: {
      seed: 'A seed phrase: whoever has it has the key.',
      shamir:
        'The seed exists and the device stores it, but its backup is split into shares (SLIP-39 on Trezor, SSKR on Keystone or Passport): a few of them are enough to recover it.',
      frost:
        'The shares are generated among all the devices and never put together (FROST, as in Frostsnap): each device stores its own and enough of them sign together. There is no seed nor passphrase, and on chain it is a single Taproot key.',
    },
    bastan: 'Shares needed',
    deN: (n: number) => `of ${n}`,
    shares: 'Shares',
    share: (n: number) => `Share ${n}`,
    anadirShare: 'Share',
    quitarShare: (n: number) => `Remove share ${n}`,
    pistaQuitar: 'Removing a share also removes it from the backups, memories and devices where it was.',
    pistaASemilla: 'Going back to “Seed” removes the shares from every backup, memory and device.',
    noFrost: 'It cannot be FROST while:',
    bloqueos: {
      'seed-written': (donde: string) => `its seed phrase is in ${donde} (in FROST there is no seed)`,
      'held-by': (dispositivos: string) => `${dispositivos} stores or loads it whole (in FROST each device stores only its share)`,
      passphrase: 'it has a passphrase (FROST does not support one)',
    },
    noShamir: 'To switch to Shamir, first remove the shares from the devices (in Shamir the device stores the whole key).',
    moviles: 'Paired phones',
    sinIndicar: 'Not set',
    pistaMovilesSinIndicar:
      'Not set, each device’s share is taken as usable with nothing else (when in doubt, the worst case). In Frostsnap it is encrypted: it is only used with a paired phone or computer, or having as many devices as are needed.',
    pistaMoviles:
      'Each device’s share is encrypted with a key that the paired phone keeps (behind its lock screen): without it, it only works having as many devices as are needed, with which a new one gets paired.',
    sinOrdenadores: 'There is no computer or phone in the setup: add one to pair it.',
    enDispositivo: (n: number) => `share ${n} on the device`,
    enBackup: (n: number) => `share ${n}`,
  },
};

export const ubicacion: typeof es.ubicacion = {
  tipo: 'Location',
  tipos: { physical: 'Physical', device: 'Device', cloud: 'Cloud' },
  pistasTipo: {
    physical: 'A home, a bank box… It is attacked with a break-in and lost to a fire or a flood.',
    device: 'A laptop, a hard drive… It is attacked with theft or malware and lost to a failure or a theft.',
    cloud: 'A cloud account. It is attacked remotely (hacking) and lost if it is closed or you lose access. Encrypt whatever you keep here.',
  },
  tipoUbicacion: 'Location type',
  proteccion: 'Protection',
  protecciones: { none: 'None', 'home-safe': 'Home safe', 'bank-box': 'Bank box' },
  pistasProteccion: {
    none: 'A house, an apartment, an office… Getting in with nobody there costs little.',
    'home-safe':
      'A home safe: it has to be found and forced open. If it is inside the home, the theft requires getting into both, and a fire or a flood at home reaches it too.',
    'bank-box':
      'A safe deposit box at a bank: the hardest to raid. To force you to open it you have to be taken there during opening hours, and its vault withstands a fire or a flood much better.',
  },
  contieneOtras: 'There are other locations inside this one, so it cannot go inside any:',
  dentroDe: 'Inside',
  pistaDentroDe: 'E.g. the safe, inside Home: to get to it you first have to get into the home.',
  porSuCuenta: 'None: it stands on its own',
  quienEntra: 'Who has access',
  acceso: 'Access',
  nadie: 'Nobody has access: whatever is here is unreachable.',
  pistaNoPuede: '"Cannot act" = incapacity or death (e.g. a durable power of attorney or guardianship).',
  siempre: 'Always',
  trasFallecer: (persona: string) => `After the death of ${persona}`,
  siNoPuede: (persona: string) => `If ${persona} cannot act`,
  quitarAcceso: 'Remove access',
  queHay: 'What is here',
  dispositivo: 'Device',
  stateless: 'Stateless',
  backup: 'Backup',
  ordenador: 'Signing computer',
  eliminar: 'Delete location',
  eliminarCon: (n: number) => `Delete the location and its ${n} items`,
  confirmarEliminar: {
    titulo: (ubicacion: string) => `Delete ${ubicacion}?`,
    mensaje: (n: number, dentro: readonly string[]) =>
      `${n === 1 ? 'The item it contains is' : `The ${n} items it contains are`} deleted too.${dentro.length ? ` ${dentro.join(' and ')} ${dentro.length === 1 ? 'stays, on its own' : 'stay, on their own'}.` : ''} It can be undone.`,
  },
  haceFalta: 'There must be at least one location.',
};

export const ordenador: typeof es.ordenador = {
  tipo: 'Signing computer',
  uso: 'Use',
  usos: { daily: 'General-purpose', dedicated: 'Dedicated' },
  pistasUso: {
    daily:
      'The one you use every day: browser, email, apps. Its malware can swap the destination or change address: always check on the device and compare the destination through another channel. It takes some security off, and getting malware onto it is easy (effort 1): it reads the wallet and attacks the devices with a known flaw that connect to it.',
    dedicated: 'Only for signing, and carefully set up. It takes no security off, and getting malware onto it is much harder (effort 3).',
  },
  cartera: 'Holds the wallet',
  pistaCartera:
    'Sparrow, Nunchuk… keep the wallet and, with it, the descriptor: whoever gets to this computer has it. For recovery it is one more copy, but an unreliable one (it breaks or gets wiped): it does not replace a backup.',
  dondeEsta: 'Where it is',
  guardadoEn: (ubicacion: string) => `Kept at ${ubicacion}`,
  loLleva: (persona: string) => `Carried by ${persona}`,
  pistaGuardado: 'Whoever gets into this location takes it, and a fire or a flood destroys it.',
  pistaLleva:
    'It always goes with its owner: a burglar does not get it, whoever coerces them does. If they die, it counts as lost: their heirs will not know how to unlock it.',
  conectados: 'Connected by cable or Bluetooth',
  sinIndicar: 'Not specified',
  pistaSinIndicar: 'Back to «not specified»: all of them are assumed to connect.',
  sinDispositivos: 'There are no devices in the setup.',
  explotable: (aviso: string) => `It has a flaw exploitable from a computer with malware (${aviso}).`,
  conectadosSinIndicar:
    'Not specified, all of them are assumed to connect (when in doubt, the worst). Malware on this computer attacks the ones with a known flaw. Untick the ones you only use by QR or microSD.',
  pistaConectados: 'Malware on this computer attacks the ones with a known flaw. The ones you only use by QR or microSD do not count.',
  eliminar: 'Delete computer',
};

/** Setup › Wallet descriptor. */
export const descriptor: typeof es.descriptor = {
  copiado: 'Copied',
  titulo: 'Wallet descriptor',
  importar: 'Import',
  pistaSinXpubs:
    'Import the descriptor you already have (Sparrow, Nunchuk, Specter, Liana…) or paste the xpub into each key’s panel: you get the descriptor and the first address, to check it matches your wallet. It does not allow spending, but it does reveal your balance.',
  imprimir: 'Print or save as PDF',
  tipoDireccion: 'Address type',
  frost: 'A FROST key is a single Taproot key: the wallet is written in Taproot (bc1p…) and there is no descriptor to keep, because the shares are enough to recover it. To watch it in other software, Frostsnap exports its own.',
  noFirmanTaproot: (nombres: string) => `They do not sign Taproot (or not with their firmware) and cannot sign this wallet: ${nombres}.`,
  taprootEdge: (nombres: string) => `They only sign Taproot with the experimental Edge firmware: ${nombres}.`,
  cuantico:
    'In Taproot, the public key is visible on chain from the moment the bitcoin is received, not only when it is spent as in SegWit. Today this is no risk at all, but a quantum computer able to break these keys could spend any Taproot output, including those with a script tree. There are proposals for resistant outputs (BIP-360).',
  ordenImporta: 'With multi (not sortedmulti) the order of the keys matters: it is the policy’s order.',
  miniscript: 'With a wait (or nested thresholds), the wallet is written in Miniscript: always native SegWit (wsh), with no address type to choose. It needs a wallet that supports it, such as Liana, and devices that sign it.',
  privacidad: 'With the xpubs, this document reveals your balance and all your transactions. Keep it encrypted.',
  noFirman: (nombres: string) => `They do not sign Miniscript and cannot sign this wallet: ${nombres}.`,
  soloEdge: (nombres: string) => `They only sign it with the Edge firmware, which is experimental: ${nombres}.`,
  descriptor: 'Descriptor',
  testnet: 'testnet',
  copiarDescriptor: 'Copy the descriptor',
  primeraDireccion: 'First receive address',
  copiarDireccion: 'Copy the address',
  pistaDireccion: 'Compare it with your wallet’s first receive address (or the one your device shows). If they match, the descriptor is the right one.',
  aImportar: 'Descriptor to import',
  ejemplo: 'wsh(sortedmulti(2,[a1b2c3d4/48h/0h/0h/2h]xpub…/<0;1>/*,…))#…',
  soloPublico: 'Only the public part: xpubs, fingerprints and derivations. Never words or private keys.',
  importarDescriptor: 'Import descriptor',
  usarSuPolitica: 'Use the descriptor’s policy',
  importado: (emparejadas: readonly string[]) => `Imported: ${emparejadas.join('; ')}.`,
  porOrden:
    'The ones matched by order may not be the key you think: check in each one’s panel that the fingerprint is that of its device or backup, or fix the names.',
};
