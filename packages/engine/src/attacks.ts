import { advisoriesFor, catalogModelByName, policyTimelocks, type Device, type Id, type Key } from '@llave-inglesa/domain';
import { hostExploits, malwareTargets } from './computer.ts';
import { derive, type CompromisedSeed, type Derivation, type Holdings } from './derive.ts';
import { entropyOrigins, keyCompromise, originKey, ownEntropyBits, weakEntropyKeys, weakOwnEntropyKeys, type EntropyOrigin } from './entropy.ts';
import { firmwareDevices, firmwareExposure, keysUsedOn, seedKeys, sharesOn } from './firmware.ts';
import { tamperRisk } from './score.ts';
import { accessibleLocations, itemsAvailableAt, type World } from './world.ts';

/** Aviso de extracción física que afecta al dispositivo (con su firmware actual), o null. */
export function extractionAdvisory(device: Device): string | null {
  const catalog = catalogModelByName(device.model);
  if (!catalog) return null;
  return advisoriesFor(catalog.id, device.firmware).find((m) => m.advisory.kind === 'physical-extraction')?.advisory.id ?? null;
}

/** Acción atómica de un adversario. Un ataque real es una combinación de átomos. */
export type AttackAtom =
  /** Entrar en una ubicación sin nadie presente (en una que está dentro de otra, además de entrar en esa). */
  | { type: 'burglary'; location: Id }
  /** Llave inglesa: obligar a una persona a revelar lo que sabe y abrir una ubicación (y lo que tiene dentro). */
  | { type: 'coercion'; person: Id; location: Id | null }
  /** Alguien de confianza actúa por su cuenta con lo que sabe y los sitios a los que accede. */
  | { type: 'insider'; person: Id }
  /** RNG defectuoso o con puerta trasera de un fabricante (o de origen desconocido). */
  | { type: 'entropy-compromise'; origin: EntropyOrigin }
  /** Fallo de entropía publicado (p. ej. Coldcard 2026): las semillas afectadas se pueden adivinar. */
  | { type: 'known-weak-entropy'; advisory: string }
  /** Semilla de solo dados, moneda o cartas por debajo del estándar (128 bits): se adivina por fuerza bruta. */
  | { type: 'weak-own-entropy'; key: Id }
  /** Firmware malicioso de un fabricante: filtra en las firmas las semillas que pasan por sus dispositivos. */
  | { type: 'malicious-firmware'; vendor: string }
  /** Dispositivo manipulado antes de llegarte (segunda mano, precinto roto…): regala las semillas que pasan por él. */
  | { type: 'tampered-device'; device: Id }
  /** Malware en un ordenador de firma: lee su cartera y ataca los dispositivos con un fallo que se le conectan. */
  | { type: 'computer-malware'; computer: Id }
  /** Adivinar por fuerza bruta una passphrase no aleatoria; solo sirve teniendo ya la semilla. */
  | { type: 'passphrase-bruteforce'; key: Id; strength: PassphraseGuess }
  /** Esperar sin gastar a que venza un timelock (`blocks`) sin que el titular mueva las monedas. */
  | { type: 'timelock-wait'; blocks: number };

/** Fortaleza de una passphrase que se puede adivinar (las aleatorias largas no). */
export type PassphraseGuess = 'weak' | 'phrase';

/** Fortaleza efectiva: sin indicar cuenta como débil. Null si no se puede adivinar. */
export function guessablePassphrase(key: Key): PassphraseGuess | null {
  if (!key.passphrase) return null;
  const strength = key.passphraseStrength ?? 'weak';
  return strength === 'random' ? null : strength;
}

/** Dispositivos que pudieron llegar manipulados y por los que pasa alguna semilla. */
export function tamperedDevices(model: World['model']) {
  const seeds = seedKeys(model);
  return model.devices.filter((d) => tamperRisk(d) !== null && (keysUsedOn(d, seeds).length > 0 || sharesOn(d).length > 0));
}

export function attackAtoms(world: World): AttackAtom[] {
  const { model } = world;
  const atoms: AttackAtom[] = model.locations.map((l) => ({ type: 'burglary', location: l.id }));
  for (const p of model.people) {
    // Lo que está dentro de otra ubicación se abre en la misma coacción que su contenedor.
    const locations = accessibleLocations(world, p.id).filter((l) => world.index.locations.get(l)?.inside === undefined);
    if (locations.length === 0) atoms.push({ type: 'coercion', person: p.id, location: null });
    for (const location of locations) atoms.push({ type: 'coercion', person: p.id, location });
  }
  for (const p of model.people) {
    if (p.role !== 'owner') atoms.push({ type: 'insider', person: p.id });
  }
  for (const origin of entropyOrigins(model)) atoms.push({ type: 'entropy-compromise', origin });
  for (const advisory of weakEntropyKeys(model).keys()) atoms.push({ type: 'known-weak-entropy', advisory });
  for (const key of weakOwnEntropyKeys(model)) atoms.push({ type: 'weak-own-entropy', key: key.id });
  for (const { vendor } of firmwareExposure(model).values()) atoms.push({ type: 'malicious-firmware', vendor });
  for (const c of malwareTargets(model)) atoms.push({ type: 'computer-malware', computer: c.id });
  for (const d of tamperedDevices(model)) atoms.push({ type: 'tampered-device', device: d.id });
  for (const key of model.keys) {
    const strength = guessablePassphrase(key);
    if (strength) atoms.push({ type: 'passphrase-bruteforce', key: key.id, strength });
  }
  for (const blocks of policyTimelocks(model.policy)) atoms.push({ type: 'timelock-wait', blocks });
  return atoms;
}

/**
 * Las mismas holdings, pero las personas coaccionadas dan el PIN de coacción en vez del
 * real en los dispositivos que lo tienen configurado. Quien además traiciona da el bueno.
 */
export function withDuress(world: World, atoms: readonly AttackAtom[], holdings: Holdings): Holdings {
  const traitors = new Set(atoms.flatMap((a) => (a.type === 'insider' ? [a.person] : [])));
  const coerced = [...new Set(atoms.flatMap((a) => (a.type === 'coercion' && !traitors.has(a.person) ? [a.person] : [])))];
  const devices = world.model.devices.filter((d) => d.pinProtected && d.duressPin).map((d) => d.id);
  return { ...holdings, withheldPins: coerced.flatMap((person) => devices.map((device) => ({ person, device }))) };
}

export function attackHoldings(world: World, atoms: readonly AttackAtom[]): Holdings {
  const people = new Set<Id>();
  const locations = new Set<Id>();
  const origins = new Set<string>();
  const advisories = new Set<string>();
  const firmware = new Set<string>();
  const weakOwn = new Set<Id>();
  const malware = new Set<Id>();
  const tampered = new Set<Id>();
  const bruteforce: { key: Id; strength: PassphraseGuess }[] = [];
  let elapsed = 0;
  for (const a of atoms) {
    switch (a.type) {
      case 'burglary':
        locations.add(a.location);
        break;
      case 'coercion': {
        people.add(a.person);
        if (!a.location) break;
        // Obligado a abrir la casa, abre también lo que hay dentro y a lo que puede entrar (la caja fuerte).
        const reachable = accessibleLocations(world, a.person);
        locations.add(a.location);
        world.model.locations.filter((l) => l.inside === a.location && reachable.includes(l.id)).forEach((l) => locations.add(l.id));
        break;
      }
      case 'insider':
        people.add(a.person);
        accessibleLocations(world, a.person).forEach((l) => locations.add(l));
        break;
      case 'entropy-compromise':
        origins.add(originKey(a.origin));
        break;
      case 'known-weak-entropy':
        advisories.add(a.advisory);
        break;
      case 'weak-own-entropy':
        weakOwn.add(a.key);
        break;
      case 'malicious-firmware':
        firmware.add(a.vendor.trim().toLowerCase());
        break;
      case 'computer-malware':
        malware.add(a.computer);
        break;
      case 'tampered-device':
        tampered.add(a.device);
        break;
      case 'passphrase-bruteforce':
        bruteforce.push({ key: a.key, strength: a.strength });
        break;
      case 'timelock-wait':
        elapsed = Math.max(elapsed, a.blocks);
        break;
    }
  }
  const compromisedSeeds: CompromisedSeed[] = world.model.keys.flatMap((key) => {
    const cause = keyCompromise(key, origins);
    return cause ? [{ key: key.id, origins: cause }] : [];
  });
  for (const [advisory, keys] of weakEntropyKeys(world.model)) {
    if (advisories.has(advisory)) keys.forEach((key) => compromisedSeeds.push({ key, advisory }));
  }
  for (const key of world.model.keys) {
    if (weakOwn.has(key.id)) compromisedSeeds.push({ key: key.id, ownBits: ownEntropyBits(key.provenance.sources) });
  }
  for (const [k, { vendor, keys, shares }] of firmwareExposure(world.model)) {
    if (!firmware.has(k)) continue;
    keys.forEach((key) => compromisedSeeds.push({ key, firmware: vendor }));
    shares?.forEach(({ key, share }) => compromisedSeeds.push({ key, share, firmware: vendor }));
  }
  // Dispositivo manipulado: ante la duda, todas las semillas que pasan por él (ni el anti-exfil ni la entropía propia
  // lo frenan: el aparato entero es del atacante).
  const seeds = seedKeys(world.model);
  for (const d of world.model.devices) {
    const risk = tampered.has(d.id) ? tamperRisk(d) : null;
    if (!risk) continue;
    keysUsedOn(d, seeds).forEach((key) => compromisedSeeds.push({ key, tampered: d.id, reason: risk.reason }));
    sharesOn(d).forEach(({ key, share }) => compromisedSeeds.push({ key, share, tampered: d.id, reason: risk.reason }));
  }
  // Malware en el ordenador: explota los fallos de los dispositivos que se le conectan.
  for (const c of world.model.computers) {
    if (!malware.has(c.id)) continue;
    for (const e of hostExploits(world.model, c)) {
      e.keys.forEach((key) => compromisedSeeds.push({ key, advisory: e.advisory, device: e.device, computer: c.id }));
      e.shares?.forEach(({ key, share }) => compromisedSeeds.push({ key, share, advisory: e.advisory, device: e.device, computer: c.id }));
    }
  }
  // Extracción física: con el dispositivo en la mano, sus semillas salen aunque tenga PIN.
  // Solo en ataques: un hack de hardware no cuenta como plan de recuperación.
  for (const location of locations) {
    for (const item of itemsAvailableAt(world, location)) {
      if (item.kind !== 'device' || item.value.kind !== 'stateful') continue;
      const advisory = extractionAdvisory(item.value);
      if (!advisory) continue;
      item.value.holds.forEach((key) => compromisedSeeds.push({ key, advisory, device: item.value.id }));
      // Las shares de una key con coordinadores van cifradas con la clave del coordinador: extraídas, no sirven.
      for (const { key, share } of sharesOn(item.value)) {
        if (world.index.keys.get(key)?.split?.coordinators === undefined) compromisedSeeds.push({ key, share, advisory, device: item.value.id });
      }
    }
  }
  return { people: [...people], locations: [...locations], compromisedSeeds, guessedPassphrases: bruteforce, infectedComputers: [...malware], elapsed };
}

/**
 * Lo que consigue el atacante. Si el robo funciona aunque el coaccionado dé el PIN de coacción,
 * se explica por ese camino (el que no lo necesita); si no, el atacante vence el PIN de coacción.
 */
export function attackDerivation(world: World, atoms: readonly AttackAtom[]): Derivation {
  const holdings = attackHoldings(world, atoms);
  if (atoms.some((a) => a.type === 'coercion') && world.model.devices.some((d) => d.pinProtected && d.duressPin)) {
    const honest = derive(world, withDuress(world, atoms, holdings), 'any');
    if (honest.canSpend) return honest;
  }
  return derive(world, holdings, 'any');
}

/**
 * Cómo cae un dispositivo en un ataque: firmware malicioso del fabricante, extracción física de la semilla, atacado
 * desde un ordenador con malware ('host'), o el propio ordenador con malware ('malware').
 */
export type DeviceCompromise = 'firmware' | 'extraction' | 'host' | 'malware' | 'tampered';

/** Dispositivos que el ataque compromete directamente (para señalarlos en el mapa). */
export function compromisedDevices(world: World, atoms: readonly AttackAtom[]): Map<Id, DeviceCompromise> {
  const found = new Map<Id, DeviceCompromise>();
  for (const a of atoms) {
    if (a.type === 'malicious-firmware') firmwareDevices(world.model, a.vendor).forEach((d) => found.set(d, 'firmware'));
    if (a.type === 'computer-malware') found.set(a.computer, 'malware');
    if (a.type === 'tampered-device') found.set(a.device, 'tampered');
  }
  for (const seed of attackHoldings(world, atoms).compromisedSeeds ?? []) {
    if ('device' in seed && seed.device) found.set(seed.device, 'computer' in seed ? 'host' : 'extraction');
  }
  return found;
}
