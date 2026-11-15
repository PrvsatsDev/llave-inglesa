import { z } from 'zod';

// Sin JIT: zod probaría `Function('')` para compilar validadores y la CSP de la web (sin 'unsafe-eval')
// lo bloquea, dejando un aviso en la consola. Nuestros documentos son pequeños: no hace falta.
z.config({ jitless: true });

/**
 * Formato de documento de un esquema de custodia.
 *
 * Principio: aquí NUNCA hay material secreto real (semillas, claves privadas,
 * passphrases). Solo describimos QUÉ existe, DÓNDE está y QUIÉN lo sabe.
 */

export const IdSchema = z.string().regex(/^[A-Za-z0-9_-]+$/);
export type Id = z.infer<typeof IdSchema>;

/** Referencia a un secreto (o dato sensible) que un actor puede llegar a poseer. */
export const SecretRefSchema = z.discriminatedUnion('type', [
  /** Palabras BIP39 de una key. */
  z.object({ type: z.literal('seed'), key: IdSchema }),
  /** Passphrase BIP39 ("palabra 25") de una key. */
  z.object({ type: z.literal('passphrase'), key: IdSchema }),
  /** Clave pública extendida de una key (necesaria para construir transacciones multisig). */
  z.object({ type: z.literal('xpub'), key: IdSchema }),
  /** PIN de un dispositivo. */
  z.object({ type: z.literal('pin'), device: IdSchema }),
  /** Descriptor / configuración del wallet: contiene la política y todas las xpubs. */
  z.object({ type: z.literal('descriptor') }),
  /** Contraseña con la que está cifrado un backup (p. ej. un fichero en la nube). */
  z.object({ type: z.literal('password'), artifact: IdSchema }),
  /** Una share (la número `share`) de una key repartida: su backup, en Shamir o FROST. */
  z.object({ type: z.literal('share'), key: IdSchema, share: z.number().int().min(1) }),
]);
export type SecretRef = z.infer<typeof SecretRefSchema>;

/**
 * Política de gasto como árbol (subconjunto de Miniscript): `key`, `thresh` (k de n, anidable) y `older`, un timelock
 * relativo que se cumple cuando las monedas llevan `blocks` bloques sin moverse (144 al día; como mucho 65535, unos
 * 455 días). Un timelock nunca quita caminos: solo abre ramas nuevas pasado el tiempo.
 */
export type Policy<K = Id> =
  | { type: 'key'; key: K }
  | { type: 'thresh'; k: number; of: Policy<K>[] }
  | { type: 'older'; blocks: number };
/** Bloques por día (uno cada diez minutos). */
export const BLOCKS_PER_DAY = 144;
/** Máximo de un timelock relativo por bloques (BIP-68: 16 bits). */
export const MAX_OLDER_BLOCKS = 65535;
export const PolicySchema: z.ZodType<Policy> = z.lazy(() =>
  z.discriminatedUnion('type', [
    z.object({ type: z.literal('key'), key: IdSchema }),
    z.object({ type: z.literal('thresh'), k: z.number().int().min(1), of: z.array(PolicySchema).min(1) }),
    z.object({ type: z.literal('older'), blocks: z.number().int().min(1).max(MAX_OLDER_BLOCKS) }),
  ]),
);

export const EntropySourceSchema = z.discriminatedUnion('kind', [
  /** RNG hardware de un dispositivo (TRNG del elemento seguro, etc.). */
  z.object({ kind: z.literal('device-rng'), vendor: z.string().min(1), model: z.string().optional() }),
  /** RNG de un software (Sparrow, Bitcoin Core…). */
  z.object({ kind: z.literal('software-rng'), vendor: z.string().min(1), model: z.string().optional() }),
  z.object({ kind: z.literal('dice'), count: z.number().int().positive().optional() }),
  z.object({ kind: z.literal('coin'), count: z.number().int().positive().optional() }),
  z.object({ kind: z.literal('cards'), count: z.number().int().positive().optional() }),
  z.object({ kind: z.literal('unknown') }),
]);
export type EntropySource = z.infer<typeof EntropySourceSchema>;

export const ProvenanceSchema = z.object({
  /** Fuentes de entropía mezcladas para generar la semilla. */
  sources: z.array(EntropySourceSchema).min(1),
  /** Dispositivo/software que mezcló la entropía y derivó la semilla. Ausente = calculada a mano. */
  generatedBy: z
    .object({
      vendor: z.string().min(1),
      model: z.string().optional(),
      /** Firmware con el que se GENERÓ la semilla (el que cuenta para los avisos de entropía). */
      firmware: z.string().optional(),
    })
    .optional(),
  /** La derivación se comprobó con una herramienta independiente (p. ej. dados verificados en otro equipo). */
  independentlyVerified: z.boolean().default(false),
});
export type Provenance = z.infer<typeof ProvenanceSchema>;

/** Máximo de shares de una key repartida (SLIP-39 admite 16 por grupo). */
export const MAX_SHARES = 16;

/**
 * Key repartida: su secreto no es una semilla, sino `shares` (numeradas, como las «Key Number» de Frostsnap o los
 * miembros de SLIP-39), de las que bastan `k`.
 * - frost: las shares se generan entre todos (DKG) y nunca se juntan; cada dispositivo guarda la suya y firman juntos.
 *   No existe semilla. En la cadena es una sola key Taproot.
 * - shamir: SLIP-39 (o SSKR): la semilla existe y la guarda el dispositivo; las shares son su backup y se juntan al
 *   recuperar.
 */
export const SplitSchema = z.object({
  scheme: z.enum(['frost', 'shamir']),
  k: z.number().int().min(1),
  shares: z.array(z.number().int().min(1).max(255)).min(1).max(MAX_SHARES),
  /**
   * Solo FROST: móviles u ordenadores emparejados (coordinadores). La share de cada dispositivo va cifrada y solo se
   * usa con uno de ellos desbloqueado, o teniendo `k` dispositivos de la key (así se empareja uno nuevo). Sin indicar:
   * sin esa protección (ante la duda, lo peor).
   */
  coordinators: z.array(IdSchema).optional(),
});
export type Split = z.infer<typeof SplitSchema>;

export const KeySchema = z.object({
  id: IdSchema,
  label: z.string().min(1),
  fingerprint: z.string().regex(/^[0-9a-fA-F]{8}$/).optional(),
  /** Derivación de la semilla a la xpub, en la forma de los descriptores: 48'/0'/0'/2'. */
  derivation: z.string().regex(/^\d+'?(\/\d+'?)*$/).optional(),
  /**
   * Clave pública extendida de la cuenta, normalizada a xpub/tpub. No permite gastar, pero sí ver saldo e historial:
   * por eso el documento se guarda cifrado. Nunca una xprv.
   */
  xpub: z.string().regex(/^[xt]pub[1-9A-HJ-NP-Za-km-z]{100,112}$/).optional(),
  /** La key requiere passphrase BIP39 además de la semilla. */
  passphrase: z.boolean().default(false),
  /**
   * Cómo es la passphrase, nunca cuál es. weak: palabra, nombre o fecha; phrase: varias palabras
   * elegidas por uno; random: generada al azar y larga. Sin indicar se trata como débil (ante la duda, lo peor).
   */
  passphraseStrength: z.enum(['weak', 'phrase', 'random']).optional(),
  provenance: ProvenanceSchema.default({ sources: [{ kind: 'unknown' }], independentlyVerified: false }),
  /** Key repartida en shares (FROST o Shamir). Sin indicar: una semilla normal. */
  split: SplitSchema.optional(),
});
export type Key = z.infer<typeof KeySchema>;

export const DeviceSchema = z.object({
  id: IdSchema,
  label: z.string().min(1),
  vendor: z.string().min(1),
  model: z.string().optional(),
  /** Versión de firmware instalada ahora. */
  firmware: z.string().optional(),
  /** stateful: guarda keys dentro (Coldcard, Jade…). stateless: hay que cargarle la semilla (SeedSigner…). */
  kind: z.enum(['stateful', 'stateless']),
  /** Keys que guarda en memoria (solo stateful). */
  holds: z.array(IdSchema).default([]),
  /** Shares de keys FROST que guarda (solo stateful): cada una, la key y su número. */
  shares: z.array(z.object({ key: IdSchema, share: z.number().int().min(1) })).optional(),
  /**
   * Keys cuyas semillas se cargan en él para firmar (stateless o semilla externa).
   * Ausente = sin indicar: en un stateless se asume que cualquier semilla puede pasar por él.
   */
  loads: z.array(IdSchema).optional(),
  /** Protegido por PIN. Por defecto `false`: ante la duda, asumimos lo peor. */
  pinProtected: z.boolean().default(false),
  /** Tiene configurado un PIN de coacción (señuelo o borrado): bajo amenaza se puede dar ese. */
  duressPin: z.boolean().default(false),
  /** Puede firmar con una semilla cargada temporalmente. Implícito en los stateless. */
  acceptsExternalSeed: z.boolean().default(false),
  /** Tiene registrada la configuración multisig (y por tanto todas las xpubs). */
  registeredWallet: z.boolean().default(false),
  /**
   * De dónde salió el aparato. Cada campo sin indicar no resta. assembly: montado en casa con piezas compradas (solo
   * en los modelos que lo permiten) o comprado montado. seal: si llegó con el precinto de seguridad intacto. source:
   * dónde se compró.
   */
  origin: z
    .object({
      assembly: z.enum(['self', 'bought']).optional(),
      seal: z.enum(['intact', 'broken']).optional(),
      source: z.enum(['manufacturer', 'official-reseller', 'unofficial-shop', 'second-hand']).optional(),
    })
    .optional(),
  location: IdSchema,
});
export type Device = z.infer<typeof DeviceSchema>;

export const ArtifactSchema = z.object({
  id: IdSchema,
  label: z.string().min(1),
  medium: z.enum(['paper', 'metal', 'washers', 'digital', 'other']),
  contents: z.array(SecretRefSchema).min(1),
  /** Secretos necesarios para leer el contenido (p. ej. un backup cifrado). */
  lockedBy: z.array(SecretRefSchema).default([]),
  location: IdSchema,
});
export type Artifact = z.infer<typeof ArtifactSchema>;

/**
 * Ordenador o móvil con el que se firma: la cartera (Sparrow, Nunchuk…) que prepara las transacciones y las pasa a los
 * dispositivos. Se guarda en una ubicación física o lo lleva encima una persona (un móvil): exactamente una de las dos.
 */
export const ComputerSchema = z.object({
  id: IdSchema,
  label: z.string().min(1),
  /** daily: de uso general (navegador, correo…). dedicated: solo para firmar e instalado a conciencia. */
  use: z.enum(['daily', 'dedicated']),
  /** Guarda la cartera y, con ella, el descriptor (lo normal). */
  wallet: z.boolean().default(true),
  /**
   * Dispositivos que se le conectan por cable o Bluetooth: un malware suyo puede atacarlos. Por QR o microSD no cuentan.
   * Ausente = sin indicar: todos (ante la duda, lo peor).
   */
  connects: z.array(IdSchema).optional(),
  /** Ubicación física donde se guarda. */
  location: IdSchema.optional(),
  /** Persona que lo lleva siempre encima (un móvil). */
  carriedBy: IdSchema.optional(),
});
export type Computer = z.infer<typeof ComputerSchema>;

export const PersonSchema = z.object({
  id: IdSchema,
  name: z.string().min(1),
  role: z.enum(['owner', 'heir', 'custodian', 'other']),
  /** Lo que sabe de memoria. */
  knows: z.array(SecretRefSchema).default([]),
  /**
   * Ubicación física donde vive (una casa, no una caja fuerte ni la del banco). Coaccionarla en otro sitio exige
   * llevarla allí. Sin indicar: se la puede coaccionar en cualquier sitio sin recargo.
   */
  livesAt: IdSchema.optional(),
});
export type Person = z.infer<typeof PersonSchema>;

export const AccessConditionSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('always') }),
  /** Solo tras el fallecimiento de alguien (p. ej. caja del banco para herederos). */
  z.object({ type: z.literal('after-death'), person: IdSchema }),
  /** Si esa persona queda incapacitada o fallece (poder notarial preventivo, tutela…). */
  z.object({ type: z.literal('incapacity-or-death'), person: IdSchema }),
]);
export type AccessCondition = z.infer<typeof AccessConditionSchema>;

export const LocationSchema = z.object({
  id: IdSchema,
  name: z.string().min(1),
  /**
   * physical: casa, banco… (intrusión / incendio).
   * device: portátil, disco (robo o malware / avería).
   * cloud: cuenta en la nube (hackeo remoto / pérdida de la cuenta).
   */
  kind: z.enum(['physical', 'device', 'cloud']).default('physical'),
  /**
   * Solo ubicaciones físicas. home-safe: caja fuerte doméstica; bank-box: caja de seguridad
   * de un banco. Sin indicar: ninguna (casa, oficina…).
   */
  protection: z.enum(['home-safe', 'bank-box']).optional(),
  /**
   * Ubicación física que la contiene (p. ej. la caja fuerte dentro de Casa): hay que entrar
   * primero en ella y sus desastres la alcanzan. Un solo nivel.
   */
  inside: IdSchema.optional(),
  access: z
    .array(z.object({ person: IdSchema, when: AccessConditionSchema.default({ type: 'always' }) }))
    .default([]),
});
export type Location = z.infer<typeof LocationSchema>;

/**
 * Cómo se escribe la cartera como descriptor. Sin indicar: wsh (multisig) o wpkh (single-sig) con sortedmulti, lo
 * habitual hoy; tr (Taproot) solo si se elige. La red no se guarda: sale de las xpubs (xpub o tpub).
 */
export const WalletSchema = z.object({
  script: z.enum(['wsh', 'sh-wsh', 'wpkh', 'sh-wpkh', 'tr']),
  /** sortedmulti (claves ordenadas, BIP-67) o multi (el orden de la política importa). */
  sorted: z.boolean().default(true),
  /**
   * Cómo estaba escrito el Miniscript del descriptor importado, con cada key por su id y, si no es el primero, su par
   * de ramas (`or_d(pk(k1),and_v(v:pkh(k1/1),older(4320)))`). Mientras la política sea la misma, el descriptor se
   * escribe así, para dar las mismas direcciones que la cartera de la que vino.
   */
  miniscript: z.string().optional(),
  /**
   * Con sortedmulti, el orden en que el descriptor importado escribía las keys (sus ids), si no era el de la política.
   * No cambia las direcciones (BIP-67 las ordena), pero sí el texto y su checksum: así el descriptor se escribe igual
   * que en la cartera de la que vino. Solo vale mientras sean las mismas keys de la política; si no, se ignora.
   */
  order: z.array(IdSchema).optional(),
  /** Cómo marcaba el descriptor importado los pasos endurecidos, si era con h (48h/0h/0h/2h): para escribirlo igual. */
  hardened: z.literal('h').optional(),
});
export type Wallet = z.infer<typeof WalletSchema>;

/**
 * Versión del documento: 1, o 2 si usa algo que las versiones antiguas no conocen (keys repartidas, cartera Taproot).
 * Así una versión antigua lo rechaza en vez de leerlo descartando lo que no conoce (y borrarlo al guardar).
 */
export const DOCUMENT_VERSIONS = [1, 2] as const;

export const CustodyModelSchema = z.object({
  format: z.literal('llave-inglesa'),
  version: z.union([z.literal(1), z.literal(2)]),
  name: z.string().min(1),
  description: z.string().optional(),
  keys: z.array(KeySchema).min(1),
  policy: PolicySchema,
  /**
   * Con timelocks: cada cuántos días mueve el titular las monedas para que no venzan (renovar). Sin indicar, lo peor:
   * no renueva y las ramas con espera acaban abiertas.
   */
  renewal: z.object({ everyDays: z.number().int().positive() }).optional(),
  wallet: WalletSchema.optional(),
  devices: z.array(DeviceSchema).default([]),
  artifacts: z.array(ArtifactSchema).default([]),
  computers: z.array(ComputerSchema).default([]),
  people: z.array(PersonSchema).min(1),
  locations: z.array(LocationSchema).min(1),
});
/** Modelo normalizado (con valores por defecto aplicados). */
export type CustodyModel = z.infer<typeof CustodyModelSchema>;
/** Modelo tal y como se escribe en JSON (campos con default opcionales). */
export type CustodyModelInput = z.input<typeof CustodyModelSchema>;
