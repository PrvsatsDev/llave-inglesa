import { ADVISORIES, appFixVersion, BLOCKS_PER_DAY, itemPlace } from '@llave-inglesa/domain';
import type { AdvisoryKind, AdvisoryMatch, EntropySource, Mitigation, Issue, Key, ModelIndex, Person, Policy, SecretRef } from '@llave-inglesa/domain';
import { plural, type Label } from '../tipos.ts';
import type { AttackAtom, SpendStage, TamperReason, DuressReport, ScoreBand, EntropyOrigin, Fact, InheritanceReport, Justification, LossEvent } from '@llave-inglesa/engine';

/**
 * Textos en español de todo lo que producen el dominio y el motor.
 * Funciones puras compartidas por la web y la CLI: el motor nunca produce texto.
 */


// ---------- Política y keys ----------

/** Una espera en bloques, en la unidad más natural: años, meses o días (144 bloques al día). */
export function waitText(blocks: number): string {
  const days = blocks / BLOCKS_PER_DAY;
  const about = Number.isInteger(days) ? '' : 'aprox. ';
  const d = Math.max(1, Math.round(days));
  if (d % 365 === 0) return `${about}${plural(d / 365, 'año', 'años')}`;
  if (d % 30 === 0) return `${about}${plural(d / 30, 'mes', 'meses')}`;
  return `${about}${plural(d, 'día', 'días')}`;
}

/**
 * La política en una línea. Un umbral de solo keys es «k de n» (anidado, con sus keys); uno con un timelock que hay que
 * cumplir entero, «… tras 6 meses»; alternativas (1 de n), separadas por «o».
 */
export function policyText(policy: Policy, label: Label, nested = false): string {
  if (policy.type === 'key') return label(policy.key);
  if (policy.type === 'older') return `esperar ${waitText(policy.blocks)}`;
  const { k, of } = policy;
  if (of.every((p) => p.type === 'key')) {
    return nested ? `${k} de ${of.length} (${of.map((p) => policyText(p, label, true)).join(', ')})` : `${k} de ${of.length}`;
  }
  const timelocks = of.filter((p) => p.type === 'older');
  const keys = of.filter((p) => p.type === 'key');
  // Multisig que se relaja: k de las keys ahora, una menos pasado el tiempo.
  if (timelocks.length === 1 && keys.length === of.length - 1 && k >= 2 && k < of.length) {
    return `${k} de ${keys.length}, o ${k - 1} de ${keys.length} tras ${waitText(timelocks[0]!.blocks)}`;
  }
  if (k === of.length && timelocks.length === 1) {
    const rest = of.filter((p) => p.type !== 'older').map((p) => policyText(p, label, true)).join(' y ');
    return `${rest} tras ${waitText(timelocks[0]!.blocks)}`;
  }
  if (k === 1) return of.map((p) => policyText(p, label, true)).join(', o ');
  return `${k} de ${of.length} (${of.map((p) => policyText(p, label, true)).join(', ')})`;
}

const joinWith = (names: readonly string[], last: string) =>
  names.length <= 1 ? (names[0] ?? '') : `${names.slice(0, -1).join(', ')} ${last} ${names.at(-1)}`;

/** Una etapa de las formas de gastar: cuándo («En cualquier momento») y con qué keys («K1 y K2, o K3»). */
export function spendStageText(stage: SpendStage, label: Label): { when: string; keys: string } {
  const when = stage.wait === 0 ? 'En cualquier momento' : `Si llevan ${waitText(stage.wait)} sin moverse`;
  const keys = stage.groups.map(({ k, keys }) => {
    const names = keys.map(label);
    if (names.length === 1 && stage.groups.length > 1) return `${names[0]} sola`;
    if (k === names.length) return joinWith(names, 'y');
    if (k === 1) return joinWith(names, 'o');
    return `${k} cualesquiera de ${joinWith(names, 'y')}`;
  });
  return { when, keys: keys.join(', o ') };
}

function sourceText(s: EntropySource): string {
  const count = 'count' in s && s.count ? ` ×${s.count}` : '';
  switch (s.kind) {
    case 'device-rng':
    case 'software-rng':
      return s.model ? `RNG ${s.model}` : `RNG ${s.vendor}`;
    case 'dice': return `dados${count}`;
    case 'coin': return `moneda${count}`;
    case 'cards': return `cartas${count}`;
    case 'unknown': return 'origen desconocido';
  }
}

export function provenanceText(key: Key): string {
  const { sources, generatedBy } = key.provenance;
  const mix = sources.map(sourceText).join(' + ');
  if (!generatedBy) return `${mix}, calculada a mano`;
  return `${mix} · generada en ${generatedBy.model ?? generatedBy.vendor}`;
}

// ---------- Ataques y pérdidas ----------

/** Un fabricante tal como se muestra: el «Desconocido» del modelo (`UNKNOWN_VENDOR`) se traduce en otros idiomas. */
export const vendorText = (vendor: string) => vendor;

export const originText = (o: EntropyOrigin) => (o.kind === 'unknown' ? 'origen desconocido' : vendorText(o.vendor));

const locationKind = (index: ModelIndex, id: string) => index.locations.get(id)?.kind ?? 'physical';

export const ROLE_TEXT: Record<Person['role'], string> = {
  owner: 'titular',
  heir: 'heredero/a',
  custodian: 'custodio/a',
  other: 'otra persona',
};

/** "A", "A y B", "A, B y C". */
export const listText = (items: readonly string[]) => (items.length <= 1 ? (items[0] ?? '') : `${items.slice(0, -1).join(', ')} y ${items.at(-1)}`);

/**
 * Quién recupera la herencia, distinguiendo herederos de quien les ayuda (custodios…).
 * Sin las ubicaciones: quien lo usa añade "yendo a …".
 */
const waiting = (blocks: number) => (blocks > 0 ? `, tras esperar ${waitText(blocks)} a que venza el timelock` : '');

export function inheritanceText(inh: InheritanceReport, people: readonly Person[]): string {
  const who = (ids: readonly string[]) =>
    listText(ids.map((id) => {
      const p = people.find((x) => x.id === id);
      return p ? `${p.name} (${ROLE_TEXT[p.role]})` : id;
    }));
  const verb = (ids: readonly string[], one: string, many: string) => (ids.length === 1 ? one : many);
  switch (inh.status) {
    case 'no-heirs':
      return 'Tras el fallecimiento de los titulares no queda nadie que pueda llegar a los fondos';
    case 'unrecoverable':
      return inh.heirs.length > 0
        ? `${who(inh.heirs)} no ${verb(inh.heirs, 'consigue', 'consiguen')} recuperar los fondos`
        : 'Nadie tiene papel de heredero, y quien queda no consigue recuperar los fondos';
    case 'ok':
      if (inh.heirs.length === 0) return `Nadie tiene papel de heredero, pero ${who(inh.helpers)} ${verb(inh.helpers, 'puede', 'pueden')} recuperar los fondos${waiting(inh.wait)}`;
      return (
        `${who(inh.heirs)} ${verb(inh.heirs, 'recupera', 'recuperan')} los fondos` +
        (inh.helpers.length > 0 ? ` con la ayuda de ${who(inh.helpers)}` : '') +
        waiting(inh.wait)
      );
  }
}

/** Nombre corto de cada tipo de ataque (p. ej. para explicar su esfuerzo). */
export const ATTACK_KIND_TEXT: Record<AttackAtom['type'], string> = {
  burglary: 'robo sin nadie presente',
  insider: 'traición',
  coercion: 'llave inglesa',
  'entropy-compromise': 'RNG con fallo desconocido',
  'known-weak-entropy': 'fallo de entropía publicado',
  'weak-own-entropy': 'semilla con poca entropía propia',
  'malicious-firmware': 'firmware malicioso',
  'computer-malware': 'malware en el ordenador de firma',
  'tampered-device': 'dispositivo manipulado',
  'passphrase-bruteforce': 'fuerza bruta a la passphrase',
  'timelock-wait': 'esperar a que venza un timelock',
};

/** Por qué un dispositivo pudo llegar manipulado. */
export const TAMPER_REASON_TEXT: Record<TamperReason, string> = {
  seal: 'precinto roto, sin precinto o sin comprobar',
  'official-reseller': 'comprado a un revendedor oficial',
  'unofficial-shop': 'comprado en una tienda no oficial',
  'second-hand': 'de segunda mano o reacondicionado',
};

export const PASSPHRASE_STRENGTH_TEXT: Record<'weak' | 'phrase' | 'random', string> = { weak: 'débil', phrase: 'frase', random: 'aleatoria larga' };

/** El mismo átomo se cuenta distinto según la ubicación: no se "entra" en una nube. */
export function attackText(a: AttackAtom, index: ModelIndex): string {
  const label = index.label;
  switch (a.type) {
    case 'burglary': {
      const kind = locationKind(index, a.location);
      const verb = kind === 'cloud' ? 'Hackeo de' : kind === 'device' ? 'Robo o malware en' : 'Intrusión en';
      return `${verb} ${label(a.location)}`;
    }
    case 'coercion': return a.location ? `Llave inglesa a ${label(a.person)} en ${label(a.location)}` : `Llave inglesa a ${label(a.person)}`;
    case 'insider': return `Traición de ${label(a.person)}`;
    case 'entropy-compromise': return `RNG con fallo aún desconocido: ${originText(a.origin)}`;
    case 'known-weak-entropy': return `Semilla adivinable por un fallo publicado: ${advisoryShortName(a.advisory)}`;
    case 'weak-own-entropy': return `Fuerza bruta a la semilla de ${label(a.key)} (poca entropía propia)`;
    case 'malicious-firmware': return `Firmware malicioso: ${a.vendor}`;
    case 'computer-malware': return `Malware en ${label(a.computer)}`;
    case 'tampered-device': return `Dispositivo manipulado: ${label(a.device)}`;
    case 'passphrase-bruteforce': return `Fuerza bruta a la passphrase de ${label(a.key)} (${PASSPHRASE_STRENGTH_TEXT[a.strength]})`;
    case 'timelock-wait': return `Esperar ${waitText(a.blocks)} a que venza el timelock`;
  }
}

export function lossText(e: LossEvent, index: ModelIndex): string {
  const label = index.label;
  switch (e.type) {
    case 'destroy-location': {
      const kind = locationKind(index, e.location);
      if (e.disaster === 'fire') return `Incendio en ${label(e.location)}`;
      if (e.disaster === 'flood') return `Inundación en ${label(e.location)}`;
      const what = kind === 'cloud' ? 'Pérdida de la cuenta' : kind === 'device' ? 'Avería de' : 'Pérdida del acceso a';
      return `${what} ${label(e.location)}`;
    }
    case 'item-loss': return `Pérdida de ${label(e.item)}`;
    case 'death': return `Fallecimiento de ${label(e.person)}`;
    case 'incapacity': return `Incapacidad de ${label(e.person)}`;
    case 'forget': return `${label(e.person)} olvida lo memorizado`;
  }
}

/** Cómo se lee una puntuación (bandas de la calibración). */
export const SCORE_BAND_TEXT: Record<ScoreBand, string> = {
  'very-poor': 'Muy mal',
  weak: 'Flojo',
  fair: 'Aceptable',
  good: 'Bueno',
  excellent: 'Excelente',
};

const effortText = (e: number) => e.toLocaleString('es');

/**
 * Qué aporta el PIN de coacción de un dispositivo a la seguridad (`score` y `minEffort`, los
 * actuales). Si no aporta nada, por qué: la vía más barata no necesita desbloquear ese dispositivo.
 */
export function duressText(r: DuressReport, security: { score: number; minEffort: number | null }, index: ModelIndex): string {
  const device = index.label(r.device);
  if (r.helps) {
    if (r.minEffortWithout !== null && security.minEffort !== null && r.minEffortWithout !== security.minEffort) {
      return `El PIN de coacción de ${device} encarece el robo más barato: esfuerzo ${effortText(r.minEffortWithout)} → ${effortText(security.minEffort)} (seguridad ${r.scoreWithout} → ${security.score}).`;
    }
    return `El PIN de coacción de ${device} encarece algunas vías de robo: seguridad ${r.scoreWithout} → ${security.score}.`;
  }
  const prefix = `El PIN de coacción de ${device} no cambia la nota`;
  if (!r.bypass) return `${prefix}.`;
  const route = r.bypass.map((a) => attackText(a, index)).join(' + ');
  if (!r.bypass.some((a) => a.type === 'coercion')) {
    return `${prefix}: el robo más barato (${route}) no usa la llave inglesa, que es lo único que frena un PIN de coacción.`;
  }
  const items = r.bypassItems.filter((i) => i !== r.device).map(index.label);
  const why = items.length ? `se lleva ${listText(items)}` : 'consigue lo que necesita por otro camino';
  return `${prefix}: con ${lowerFirst(route)} no hace falta desbloquearlo, porque el atacante ${why}.`;
}

const lowerFirst = (t: string) => t.charAt(0).toLowerCase() + t.slice(1);

// ---------- Explicaciones del motor ----------

export function secretText(s: SecretRef, label: Label): string {
  switch (s.type) {
    case 'seed': return `semilla de ${label(s.key)}`;
    case 'passphrase': return `passphrase de ${label(s.key)}`;
    case 'xpub': return `xpub de ${label(s.key)}`;
    case 'pin': return `PIN de ${label(s.device)}`;
    case 'password': return `contraseña de ${label(s.artifact)}`;
    case 'descriptor': return 'descriptor del wallet';
    case 'share': return `share ${s.share} de ${label(s.key)}`;
  }
}

export function factText(f: Fact, index: ModelIndex): string {
  switch (f.kind) {
    case 'item': {
      const item = index.items.get(f.item);
      if (!item) return f.item;
      if (item.kind === 'computer' && item.value.carriedBy) return `${item.value.label} (lo lleva ${index.label(item.value.carriedBy)})`;
      return `${item.value.label} (${index.label(itemPlace(item))})`;
    }
    case 'secret':
      // En FROST no hay semilla: el hecho es el secreto completo, reconstruido juntando shares.
      if (f.secret.type === 'seed' && index.keys.get(f.secret.key)?.split?.scheme === 'frost') return `secreto completo de ${index.label(f.secret.key)}`;
      return secretText(f.secret, index.label);
    case 'unlocked': return `${index.label(f.device)} desbloqueado`;
    case 'sign': return `firma con ${index.label(f.key)}`;
    case 'share-sign': return `firma la parte de la share ${f.share} de ${index.label(f.key)}`;
    case 'coordinator': return `coordinador de ${index.label(f.key)} (descifra sus shares y les pide firmar)`;
    case 'timelock': return `Vence el timelock de ${waitText(f.blocks)}`;
    case 'spend': return 'Puede gastar los fondos';
  }
}

/** Por qué se cumple un hecho. Cadena vacía cuando las premisas ya lo cuentan todo. */
export function ruleText(j: Justification, index: ModelIndex, policy: Policy): string {
  const v = j.via ?? {};
  const name = (id: string | undefined) => index.label(id ?? '?');
  switch (j.rule) {
    case 'location-access': return `al alcance en ${name(v.location)}`;
    case 'carried': return `lo lleva encima ${name(v.person)}`;
    case 'computer-wallet': return `en la cartera de ${name(v.item)}`;
    case 'computer-malware': return `lo lee el malware de ${name(v.item)} en su cartera`;
    case 'tampered-device': return `la regala ${name(v.device)}, manipulado antes de llegarte (${TAMPER_REASON_TEXT[v.tamper ?? 'second-hand']})`;
    case 'host-exploit': return `extraída de ${name(v.device)} desde ${name(v.item)}, al que se conecta, por un fallo publicado (${advisoryShortName(v.advisory ?? '')})`;
    case 'memory': return `lo sabe ${name(v.person)}`;
    case 'entropy-compromise': return `predecible si el RNG de ${(v.origins ?? []).map(originText).join(' + ')} tiene un fallo aún desconocido`;
    case 'known-weak-entropy': return `adivinable por un fallo publicado (${advisoryShortName(v.advisory ?? '')})`;
    case 'weak-own-entropy':
      return v.bits
        ? `adivinable por fuerza bruta: solo ${Math.floor(v.bits)} bits de entropía propia, menos de los 128 del estándar`
        : 'adivinable por fuerza bruta: no consta cuántas tiradas se hicieron, así que no se cuenta como entropía';
    case 'malicious-firmware': return `filtrada en las firmas por un firmware malicioso de ${v.vendor}`;
    case 'passphrase-bruteforce': return `adivinada por fuerza bruta a partir de la semilla (passphrase ${PASSPHRASE_STRENGTH_TEXT[v.strength ?? 'weak']})`;
    case 'physical-extraction': return `extraída del hardware de ${name(v.device)} pese al PIN (${advisoryShortName(v.advisory ?? '')})`;
    case 'read-artifact': return 'escrito ahí';
    case 'combine-shares': return 'juntando las shares que bastan';
    case 'paired-coordinator': return `${name(v.item)} está emparejado con la key`;
    case 'coordinator-malware': return `el malware de ${name(v.item)}, emparejado con la key, usa su clave`;
    case 'pair-coordinator': return 'con tantas shares como bastan, en dispositivos o en tarjetas cargadas en uno en blanco, se empareja un móvil nuevo';
    case 'device-share': return `la firma ${name(v.device)}`;
    case 'share-software': return 'cargando la share en software o en un dispositivo en blanco';
    case 'frost-sign': return 'juntando las partes de las shares que bastan (FROST)';
    case 'coordinator-xpub': return 'la conoce el coordinador';
    case 'descriptor-xpubs': return 'incluida en el descriptor';
    case 'unlock-device': return '';
    case 'device-sign': return 'firma el dispositivo';
    case 'device-xpub': return 'la exporta el dispositivo';
    case 'device-wallet': return `multisig registrado en ${name(v.device)}`;
    case 'seed-xpub': return 'derivada de la semilla';
    case 'seed-sign': return 'tecleando la frase semilla en cualquier software';
    case 'seed-sign-on-device': return `cargando la semilla en ${name(v.device)}`;
    case 'timelock-expired': return `las monedas llevan ${waitText(v.blocks ?? 0)} sin moverse`;
    case 'spend': return `política ${policyText(policy, index.label)} satisfecha`;
  }
}

// ---------- Validación ----------

const ISSUE_TEXT: Record<Issue['code'], string> = {
  'schema': 'Hay un campo con un valor no válido',
  'duplicate-id': 'Hay dos elementos con el mismo identificador',
  'unknown-reference': 'Algo hace referencia a un elemento que no existe',
  'stateful-holds-nothing': 'Hay un dispositivo que no guarda ninguna key',
  'pin-unknown': 'Hay un dispositivo con PIN que nadie sabe ni está apuntado: no sirve para firmar',
  'duplicate-label': 'Hay varios elementos con el mismo nombre: no se distinguirán en las listas',
  'threshold-out-of-range': 'El umbral de la política es mayor que el número de keys',
  'key-repeated-in-policy': 'Una key aparece dos veces en el mismo grupo de la política',
  'key-not-in-policy': 'Hay una key que no participa en la política',
  'spendable-without-keys': 'Una rama de la política se cumple solo esperando, sin ninguna firma: pasado ese tiempo, cualquiera podría gastar los fondos',
  'renewal-unset': 'La política tiene un timelock y no consta cada cuánto mueves las monedas para renovarlo: se supone que no lo renuevas y que la rama con espera acaba abierta',
  'no-owner': 'Falta una persona con rol de titular',
  'passphrase-strength-unset': 'Hay una passphrase sin fortaleza indicada: se trata como débil',
  'entropy-count-unset': 'Hay dados, moneda o cartas sin indicar cuántas tiradas: no cuentan como entropía',
  'multisig-without-descriptor': 'Multisig sin ningún backup del descriptor: sin él, recuperar la cartera exige todas las semillas y saber exactamente cómo se creó, y puede ser imposible (la cartera de un ordenador o un dispositivo con el multisig registrado no bastan: se estropean o se formatean). Es recomendable guardar al menos una copia del descriptor; mejor aún, una junto a cada key',
  'protection-not-physical': 'Solo una ubicación física puede ser caja fuerte o caja del banco',
  'invalid-nesting': 'Una ubicación está dentro de otra de forma no válida (ambas físicas y un solo nivel)',
  'invalid-home': 'Alguien vive en un sitio donde no se puede vivir (tiene que ser una ubicación física, ni dentro de otra ni una caja del banco)',
  'invalid-computer-place': 'Un ordenador de firma tiene que estar guardado en una ubicación o llevarlo una persona (una de las dos)',
  'too-deep': 'El documento está anidado más de lo que puede ser un esquema real: no se abre',
  'share-threshold-out-of-range': 'Una key repartida pide más shares de las que tiene',
  'duplicate-share': 'Una key repartida tiene dos shares con el mismo número',
  'unknown-share': 'Algo hace referencia a una share que no existe',
  'frost-seed': 'Hay una frase semilla de una key FROST, y en FROST no existe: cada dispositivo guarda solo su share y el secreto completo nunca se junta',
  'frost-passphrase': 'Una key FROST no puede llevar passphrase',
  'frost-key-on-device': 'Un dispositivo guarda o carga entera una key FROST, y en FROST cada dispositivo guarda solo su share',
  'device-share-not-frost': 'Un dispositivo guarda shares de una key que no es FROST: con Shamir, el dispositivo guarda la key entera y las shares son su backup',
  'shares-together': 'Hay en una misma ubicación tantas shares como bastan: quien entre ahí tiene la key entera, el reparto no reparte',
  'shares-below-threshold': 'Hay menos shares (en dispositivos, backups o memorias) de las que bastan y la key no está entera en ningún sitio: no se puede usar ni recuperar',
  'shares-on-non-frost-device': 'Un dispositivo guarda shares FROST y, según el catálogo, su modelo no las admite',
  'shares-single-vendor': 'Todas las shares de esta key FROST están en dispositivos de un solo fabricante: un firmware malicioso suyo, o su app, alcanzan a todas a la vez',
};

export function issueText(issue: Issue, label: Label): string {
  const base = ISSUE_TEXT[issue.code];
  if (issue.code === 'schema') {
    const field = issue.path.at(-1);
    if (field === 'name' || field === 'label') return 'Hay un nombre vacío';
    if (field === 'fingerprint') return 'El fingerprint debe tener 8 caracteres hexadecimales';
    return issue.detail ? `${base} (${issue.detail})` : base;
  }
  if (issue.code === 'duplicate-label' && issue.detail) return `Hay varios elementos que se llaman «${issue.detail}»: ponles nombres distintos para distinguirlos en las listas`;
  if (issue.code === 'pin-unknown' && issue.ref) return `Nadie sabe el PIN de ${label(issue.ref)} ni está apuntado: no sirve para firmar`;
  return issue.ref ? `${base}: ${label(issue.ref)}` : base;
}

// ---------- Catálogo de hardware ----------

export const ADVISORY_TITLE: Record<string, string> = {
  'coldcard-rng-2026': 'Coldcard: semillas con entropía débil (RNG)',
  'trezor-glitch-2020': 'Trezor One/T: extracción de la semilla con acceso físico',
  'trezor-safe3-donjon-2025': 'Trezor Safe 3: firmware del microcontrolador manipulable',
  'jade-register-descriptor-2025': 'Jade: explotable desde un ordenador con malware',
  'bitbox02-2026-08': 'BitBox02: explotable desde un ordenador con malware',
  'ledger-taproot-2026-12': 'Ledger: las firmas Taproot dejan sacar la clave',
};

/** Nombre corto de un aviso: marca y año (p. ej. "Coldcard 2026"). */
export function advisoryShortName(id: string): string {
  const advisory = ADVISORIES.find((a) => a.id === id);
  const title = ADVISORY_TITLE[id];
  if (!advisory || !title) return id;
  return `${title.split(':')[0]} ${advisory.disclosed.slice(0, 4)}`;
}

export const ADVISORY_KIND: Record<AdvisoryKind, string> = {
  'weak-entropy': 'La semilla generada con este firmware es predecible: actualizar no la arregla, hay que migrar a una semilla nueva.',
  'physical-extraction': 'Con el dispositivo en la mano se puede sacar la semilla aunque tenga PIN.',
  'host-exploit': 'Un ordenador o móvil con malware conectado por USB o Bluetooth puede atacar el dispositivo. Si lo conectas así a un ordenador de firma del esquema, su malware es una vía de robo.',
  'supply-chain': 'Podría llegar manipulado sin que su comprobación de autenticidad lo detecte.',
  'signature-leak': 'Con las firmas que deja publicadas en la cadena se puede calcular la clave privada, sin tocar el dispositivo ni saber la semilla. Importa la versión con la que se firmó: actualizar no borra las firmas que ya están en la cadena, así que hay que mover los fondos a keys nuevas.',
};

export function mitigationText(m: Mitigation): string {
  switch (m.type) {
    case 'own-entropy': return `mezclar al menos ${m.minBits} bits de entropía propia (unas ${Math.ceil(m.minBits / Math.log2(6))} tiradas de dado)`;
    case 'passphrase': return 'passphrase';
    case 'qr-only': return 'usarlo solo por QR';
  }
}

export function advisoryText(match: AdvisoryMatch): { title: string; detail: string; mitigations: string | null } {
  const a = match.advisory;
  const fixed = [...new Set(a.affects.map((r) => r.fixedIn).filter(Boolean))];
  const detail = [
    ADVISORY_KIND[a.kind],
    a.exploited ? 'Ya se ha explotado para robar fondos.' : null,
    match.reason === 'bitcoin-app'
      ? `Corregido en la app Bitcoin ${appFixVersion(match.advisory) ?? ''} (no en el firmware), y esa versión no la guardamos. Si alguna vez gastaste desde esta cartera con una anterior, da por expuesta la key (toda la cuenta, no solo esa dirección); si solo has recibido, no te afecta.`
      : fixed.length > 0 ? `Corregido en ${fixed.join(', ')}.` : 'No se puede corregir por firmware.',
    match.reason === 'unknown-firmware' ? 'Sin saber la versión de firmware, asumimos que está afectado.' : null,
    match.reason === 'unrecognized-firmware' ? 'No reconocemos esa versión de firmware para este modelo: revisa que esté completa y sea la correcta. Mientras, asumimos que está afectado.' : null,
  ]
    .filter(Boolean)
    .join(' ');
  return {
    title: ADVISORY_TITLE[a.id] ?? a.id,
    detail,
    mitigations: a.mitigations.length > 0 ? `Mitiga: ${a.mitigations.map(mitigationText).join(' o ')}.` : null,
  };
}
