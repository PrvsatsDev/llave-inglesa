import { advisoriesFor, catalogModelByName, policyKeys, walletOf, type CustodyModel, type Id, type MatchReason } from '@llave-inglesa/domain';
import { keysUsedOn, seedKeys } from './firmware.ts';

/**
 * Un dispositivo cuyas firmas dejan sacar la clave privada con datos públicos de la cadena (aviso `signature-leak`, p. ej.
 * los nonces de Schnorr de Ledger en 2026), con las keys de la política que firman con él.
 */
export interface SignatureLeak {
  device: Id;
  advisory: string;
  /** `bitcoin-app`: depende de la versión de la app Bitcoin con la que se firmó, que el modelo no guarda. */
  reason: MatchReason;
  keys: Id[];
}

/**
 * Avisos, no un ataque que puntúe: depende de con qué versión se firmó en el pasado y de cuántas veces, y eso no está en
 * el modelo (ni se mira la cadena). Solo los de este tipo de dirección (el de Ledger, solo en Taproot).
 */
export function signatureLeaks(model: CustodyModel): SignatureLeak[] {
  const script = walletOf(model).script;
  const inPolicy = new Set(policyKeys(model.policy));
  const seeds = seedKeys(model);
  const leaks: SignatureLeak[] = [];
  for (const device of model.devices) {
    const catalog = catalogModelByName(device.model);
    if (!catalog) continue;
    const keys = keysUsedOn(device, seeds).filter((k) => inPolicy.has(k));
    if (keys.length === 0) continue;
    for (const { advisory, reason } of advisoriesFor(catalog.id, device.firmware, script)) {
      if (advisory.kind === 'signature-leak') leaks.push({ device: device.id, advisory: advisory.id, reason, keys });
    }
  }
  return leaks;
}
