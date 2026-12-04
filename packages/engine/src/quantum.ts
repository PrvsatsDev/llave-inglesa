import { policyKeys, walletOf, type CustodyModel, type Id } from '@llave-inglesa/domain';
import { attackAtoms, attackDerivation, type AttackAtom } from './attacks.ts';
import type { Derivation } from './derive.ts';
import { factId, type FactId, type RuleId } from './facts.ts';
import { atomEffort } from './score.ts';
import { createWorld, type World } from './world.ts';

/**
 * Cuándo quedan a la vista en la cadena las claves públicas de una dirección: en Taproot, desde que recibe los bitcoins
 * (la clave está en la propia salida); en SegWit (y su forma envuelta), al gastar desde ella.
 */
export type ChainExposure = 'receive' | 'spend';

/**
 * Un ataque de un solo paso que da las xpubs de todas las keys de la política, sin dar por sí solo los fondos. Hacen
 * falta todas: el script de cada dirección las lleva todas, así que con menos no se sabe qué direcciones son. Con todas,
 * un ordenador cuántico rompería las keys que firman sin esperar a ningún timelock.
 */
export interface QuantumRoute {
  atom: AttackAtom;
  effort: number;
  /** De dónde salen las xpubs: backups, dispositivos, ordenadores o móviles (sin repetir, en el orden de las keys). */
  sources: Id[];
}

/** Reglas que dan un secreto (o la cartera) desde un objeto: ahí acaba la búsqueda de la fuente de una xpub. */
const SOURCE_RULES: ReadonlySet<RuleId> = new Set<RuleId>([
  'read-artifact', 'computer-wallet', 'computer-malware', 'device-wallet', 'device-xpub', 'paired-coordinator', 'coordinator-malware',
]);

/** Objetos de los que sale un hecho: se sigue su justificación hasta la primera regla que lee algo de un objeto. */
function sourcesOf(derivation: Derivation, id: FactId, found: Id[], seen = new Set<FactId>()) {
  if (seen.has(id)) return;
  seen.add(id);
  const fact = derivation.facts.get(id);
  if (!fact) return;
  const { rule, via, premises } = fact.justification;
  const item = via?.item ?? via?.device;
  if (SOURCE_RULES.has(rule) && item !== undefined) {
    if (!found.includes(item)) found.push(item);
    return;
  }
  for (const p of premises) sourcesOf(derivation, p, found, seen);
}

/**
 * Exposición a un ordenador cuántico que sacara la clave privada de la pública. No puntúa: son avisos. Con las xpubs
 * se calculan las claves públicas de todas las direcciones, también las que no se han usado, sin mirar la cadena.
 */
export interface QuantumReport {
  exposure: ChainExposure;
  /** Del más barato al más caro. Sin los que ya roban por sí solos (esos salen en las vías de robo). */
  routes: QuantumRoute[];
}

export function quantumReport(model: CustodyModel, world: World = createWorld(model)): QuantumReport {
  const keys = policyKeys(model.policy);
  const routes: QuantumRoute[] = [];
  for (const atom of attackAtoms(world)) {
    const derivation = attackDerivation(world, [atom]);
    if (derivation.canSpend) continue;
    const xpubs = keys.map((key) => factId({ kind: 'secret', secret: { type: 'xpub', key } }));
    if (!xpubs.every((id) => derivation.facts.has(id))) continue;
    const sources: Id[] = [];
    for (const id of xpubs) sourcesOf(derivation, id, sources);
    routes.push({ atom, effort: atomEffort(atom, world.index), sources });
  }
  routes.sort((a, b) => a.effort - b.effort);
  // La llave inglesa a una misma persona en sitios distintos es una sola vía (el atacante elige dónde): la más barata.
  const coerced = new Set<string>();
  const unique = routes.filter(({ atom }) => {
    if (atom.type !== 'coercion') return true;
    if (coerced.has(atom.person)) return false;
    coerced.add(atom.person);
    return true;
  });
  return { exposure: walletOf(model).script === 'tr' ? 'receive' : 'spend', routes: unique };
}
