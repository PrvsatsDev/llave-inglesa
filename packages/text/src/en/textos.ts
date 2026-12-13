import { ADVISORIES, appFixVersion, BLOCKS_PER_DAY, UNKNOWN_VENDOR, itemPlace } from '@llave-inglesa/domain';
import type { AdvisoryKind, AdvisoryMatch, EntropySource, Mitigation, Issue, Key, ModelIndex, Person, Policy, SecretRef } from '@llave-inglesa/domain';
import type * as es from '../es/textos.ts';
import { plural, type Label } from '../tipos.ts';
import type { AttackAtom, SpendStage, DuressReport, ScoreBand, EntropyOrigin, Fact, InheritanceReport, Justification, LossEvent } from '@llave-inglesa/engine';

/**
 * English texts for everything the domain and the engine produce. Same shape as es/textos.ts.
 * Pure functions shared by the web and the CLI: the engine never produces text.
 */

// ---------- Policy and keys ----------

export const waitText: typeof es.waitText = (blocks) => {
  const days = blocks / BLOCKS_PER_DAY;
  const about = Number.isInteger(days) ? '' : 'about ';
  const d = Math.max(1, Math.round(days));
  if (d % 365 === 0) return `${about}${plural(d / 365, 'year', 'years')}`;
  if (d % 30 === 0) return `${about}${plural(d / 30, 'month', 'months')}`;
  return `${about}${plural(d, 'day', 'days')}`;
};

export const policyText: typeof es.policyText = (policy: Policy, label: Label, nested = false): string => {
  if (policy.type === 'key') return label(policy.key);
  if (policy.type === 'older') return `wait ${waitText(policy.blocks)}`;
  const { k, of } = policy;
  if (of.every((p) => p.type === 'key')) {
    return nested ? `${k} of ${of.length} (${of.map((p) => policyText(p, label, true)).join(', ')})` : `${k} of ${of.length}`;
  }
  const timelocks = of.filter((p) => p.type === 'older');
  const keys = of.filter((p) => p.type === 'key');
  // Decaying multisig: k of the keys now, one fewer once the time has passed.
  if (timelocks.length === 1 && keys.length === of.length - 1 && k >= 2 && k < of.length) {
    return `${k} of ${keys.length}, or ${k - 1} of ${keys.length} after ${waitText(timelocks[0]!.blocks)}`;
  }
  if (k === of.length && timelocks.length === 1) {
    const rest = of.filter((p) => p.type !== 'older').map((p) => policyText(p, label, true)).join(' and ');
    return `${rest} after ${waitText(timelocks[0]!.blocks)}`;
  }
  if (k === 1) return of.map((p) => policyText(p, label, true)).join(', or ');
  return `${k} of ${of.length} (${of.map((p) => policyText(p, label, true)).join(', ')})`;
};

/** A vendor as shown: the model's «Desconocido» (`UNKNOWN_VENDOR`) is a stored value, shown translated. */
export const vendorText: typeof es.vendorText = (vendor) => (vendor.trim().toLowerCase() === UNKNOWN_VENDOR.toLowerCase() ? 'Unknown' : vendor);

const joinWith = (names: readonly string[], last: string) =>
  names.length <= 1 ? (names[0] ?? '') : `${names.slice(0, -1).join(', ')} ${last} ${names.at(-1)}`;

export const spendStageText: typeof es.spendStageText = (stage: SpendStage, label: Label) => {
  const when = stage.wait === 0 ? 'Any time' : `Once unmoved for ${waitText(stage.wait)}`;
  const keys = stage.groups.map(({ k, keys }) => {
    const names = keys.map(label);
    if (names.length === 1 && stage.groups.length > 1) return `${names[0]} alone`;
    if (k === names.length) return joinWith(names, 'and');
    if (k === 1) return joinWith(names, 'or');
    return `any ${k} of ${joinWith(names, 'and')}`;
  });
  return { when, keys: keys.join(', or ') };
};

function sourceText(s: EntropySource): string {
  const count = 'count' in s && s.count ? ` ×${s.count}` : '';
  switch (s.kind) {
    case 'device-rng':
    case 'software-rng':
      return s.model ? `RNG ${s.model}` : `RNG ${vendorText(s.vendor)}`;
    case 'dice': return `dice${count}`;
    case 'coin': return `coin${count}`;
    case 'cards': return `cards${count}`;
    case 'unknown': return 'unknown source';
  }
}

export const provenanceText: typeof es.provenanceText = (key: Key) => {
  const { sources, generatedBy } = key.provenance;
  const mix = sources.map(sourceText).join(' + ');
  if (!generatedBy) return `${mix}, computed by hand`;
  return `${mix} · generated on ${generatedBy.model ?? vendorText(generatedBy.vendor)}`;
};

// ---------- Attacks and losses ----------

export const originText: typeof es.originText = (o: EntropyOrigin) => (o.kind === 'unknown' ? 'unknown source' : vendorText(o.vendor));

const locationKind = (index: ModelIndex, id: string) => index.locations.get(id)?.kind ?? 'physical';

export const ROLE_TEXT: Record<Person['role'], string> = {
  owner: 'owner',
  heir: 'heir',
  custodian: 'custodian',
  other: 'other person',
};

/** "A", "A and B", "A, B, and C". */
export const listText: typeof es.listText = (items) =>
  items.length <= 1 ? (items[0] ?? '') : items.length === 2 ? `${items[0]} and ${items[1]}` : `${items.slice(0, -1).join(', ')}, and ${items.at(-1)}`;

/**
 * Who recovers the inheritance, telling heirs apart from those who help them (custodians…).
 * Without the locations: the caller adds "going to …".
 */
const waiting = (blocks: number) => (blocks > 0 ? `, after waiting ${waitText(blocks)} for the timelock to expire` : '');

export const inheritanceText: typeof es.inheritanceText = (inh: InheritanceReport, people: readonly Person[]) => {
  const who = (ids: readonly string[]) =>
    listText(ids.map((id) => {
      const p = people.find((x) => x.id === id);
      return p ? `${p.name} (${ROLE_TEXT[p.role]})` : id;
    }));
  const verb = (ids: readonly string[], one: string, many: string) => (ids.length === 1 ? one : many);
  switch (inh.status) {
    case 'no-heirs':
      return 'After the death of the owners, nobody is left who can reach the funds';
    case 'unrecoverable':
      return inh.heirs.length > 0
        ? `${who(inh.heirs)} cannot recover the funds`
        : 'Nobody has the heir role, and those who remain cannot recover the funds';
    case 'ok':
      if (inh.heirs.length === 0) return `Nobody has the heir role, but ${who(inh.helpers)} can recover the funds${waiting(inh.wait)}`;
      return (
        `${who(inh.heirs)} ${verb(inh.heirs, 'recovers', 'recover')} the funds` +
        (inh.helpers.length > 0 ? ` with the help of ${who(inh.helpers)}` : '') +
        waiting(inh.wait)
      );
  }
};

/** Short name of each kind of attack (e.g. to explain its effort). */
export const ATTACK_KIND_TEXT: Record<AttackAtom['type'], string> = {
  burglary: 'burglary with nobody present',
  insider: 'betrayal',
  coercion: 'wrench attack',
  'entropy-compromise': 'RNG with an unknown flaw',
  'known-weak-entropy': 'published entropy flaw',
  'weak-own-entropy': 'seed with too little own entropy',
  'malicious-firmware': 'malicious firmware',
  'computer-malware': 'malware on the signing computer',
  'tampered-device': 'tampered device',
  'passphrase-bruteforce': 'passphrase brute force',
  'timelock-wait': 'waiting for a timelock to expire',
};

/** Why a device may have arrived tampered with. */
export const TAMPER_REASON_TEXT: typeof es.TAMPER_REASON_TEXT = {
  seal: 'broken seal, no seal or not checked',
  'official-reseller': 'bought from an official reseller',
  'unofficial-shop': 'bought from an unofficial shop',
  'second-hand': 'second-hand or refurbished',
};

export const PASSPHRASE_STRENGTH_TEXT: Record<'weak' | 'phrase' | 'random', string> = { weak: 'weak', phrase: 'phrase', random: 'long random' };

/** The same atom reads differently depending on the location: you don't "break into" a cloud. */
export const attackText: typeof es.attackText = (a: AttackAtom, index: ModelIndex) => {
  const label = index.label;
  switch (a.type) {
    case 'burglary': {
      const kind = locationKind(index, a.location);
      const verb = kind === 'cloud' ? 'Hacking' : kind === 'device' ? 'Theft of or malware on' : 'Break-in at';
      return `${verb} ${label(a.location)}`;
    }
    case 'coercion': return a.location ? `Wrench attack on ${label(a.person)} at ${label(a.location)}` : `Wrench attack on ${label(a.person)}`;
    case 'insider': return `Betrayal by ${label(a.person)}`;
    case 'entropy-compromise': return `RNG with a still-unknown flaw: ${originText(a.origin)}`;
    case 'known-weak-entropy': return `Seed guessable through a published flaw: ${advisoryShortName(a.advisory)}`;
    case 'weak-own-entropy': return `Brute force on the seed of ${label(a.key)} (too little own entropy)`;
    case 'malicious-firmware': return `Malicious firmware: ${vendorText(a.vendor)}`;
    case 'computer-malware': return `Malware on ${label(a.computer)}`;
    case 'tampered-device': return `Tampered device: ${label(a.device)}`;
    case 'passphrase-bruteforce': return `Brute force on the passphrase of ${label(a.key)} (${PASSPHRASE_STRENGTH_TEXT[a.strength]})`;
    case 'timelock-wait': return `Wait ${waitText(a.blocks)} for the timelock to expire`;
  }
};

export const lossText: typeof es.lossText = (e: LossEvent, index: ModelIndex) => {
  const label = index.label;
  switch (e.type) {
    case 'destroy-location': {
      const kind = locationKind(index, e.location);
      if (e.disaster === 'fire') return `Fire at ${label(e.location)}`;
      if (e.disaster === 'flood') return `Flood at ${label(e.location)}`;
      const what = kind === 'cloud' ? 'Loss of the account' : kind === 'device' ? 'Failure of' : 'Loss of access to';
      return `${what} ${label(e.location)}`;
    }
    case 'item-loss': return `Loss of ${label(e.item)}`;
    case 'death': return `Death of ${label(e.person)}`;
    case 'incapacity': return `Incapacity of ${label(e.person)}`;
    case 'forget': return `${label(e.person)} forgets what was memorized`;
  }
};

/** How a score reads (calibration bands). */
export const SCORE_BAND_TEXT: Record<ScoreBand, string> = {
  'very-poor': 'Very poor',
  weak: 'Weak',
  fair: 'Fair',
  good: 'Good',
  excellent: 'Excellent',
};

const effortText = (e: number) => e.toLocaleString('en-US');

/** Lowercases the first letter, unless it starts an acronym ("RNG…"). */
const lowerFirst = (t: string) => (/^[A-Z][A-Z]/.test(t) ? t : t.charAt(0).toLowerCase() + t.slice(1));

/**
 * What a device's duress PIN adds to security (`score` and `minEffort`, the current ones). If it adds nothing,
 * why: the cheapest route does not need to unlock that device.
 */
export const duressText: typeof es.duressText = (r: DuressReport, security, index: ModelIndex) => {
  const device = index.label(r.device);
  if (r.helps) {
    if (r.minEffortWithout !== null && security.minEffort !== null && r.minEffortWithout !== security.minEffort) {
      return `The duress PIN of ${device} makes the cheapest theft more expensive: effort ${effortText(r.minEffortWithout)} → ${effortText(security.minEffort)} (security ${r.scoreWithout} → ${security.score}).`;
    }
    return `The duress PIN of ${device} makes some theft routes more expensive: security ${r.scoreWithout} → ${security.score}.`;
  }
  const prefix = `The duress PIN of ${device} does not change the score`;
  if (!r.bypass) return `${prefix}.`;
  const route = r.bypass.map((a) => attackText(a, index)).join(' + ');
  if (!r.bypass.some((a) => a.type === 'coercion')) {
    return `${prefix}: the cheapest theft (${route}) does not use a wrench attack, which is the only thing a duress PIN stops.`;
  }
  const items = r.bypassItems.filter((i) => i !== r.device).map(index.label);
  const why = items.length ? `takes ${listText(items)}` : 'gets what they need some other way';
  return `${prefix}: with ${lowerFirst(route)} there is no need to unlock it, because the attacker ${why}.`;
};

// ---------- Engine explanations ----------

export const secretText: typeof es.secretText = (s: SecretRef, label: Label) => {
  switch (s.type) {
    case 'seed': return `seed of ${label(s.key)}`;
    case 'passphrase': return `passphrase of ${label(s.key)}`;
    case 'xpub': return `xpub of ${label(s.key)}`;
    case 'pin': return `PIN of ${label(s.device)}`;
    case 'password': return `password of ${label(s.artifact)}`;
    case 'descriptor': return 'wallet descriptor';
    case 'share': return `share ${s.share} of ${label(s.key)}`;
  }
};

export const factText: typeof es.factText = (f: Fact, index: ModelIndex) => {
  switch (f.kind) {
    case 'item': {
      const item = index.items.get(f.item);
      if (!item) return f.item;
      if (item.kind === 'computer' && item.value.carriedBy) return `${item.value.label} (carried by ${index.label(item.value.carriedBy)})`;
      return `${item.value.label} (${index.label(itemPlace(item))})`;
    }
    case 'secret':
      if (f.secret.type === 'seed' && index.keys.get(f.secret.key)?.split?.scheme === 'frost') return `full secret of ${index.label(f.secret.key)}`;
      return secretText(f.secret, index.label);
    case 'unlocked': return `${index.label(f.device)} unlocked`;
    case 'sign': return `signature with ${index.label(f.key)}`;
    case 'share-sign': return `signs the part of share ${f.share} of ${index.label(f.key)}`;
    case 'coordinator': return `coordinator of ${index.label(f.key)} (decrypts its shares and asks them to sign)`;
    case 'timelock': return `The ${waitText(f.blocks)} timelock expires`;
    case 'spend': return 'Can spend the funds';
  }
};

/** Why a fact holds. Empty string when the premises already tell it all. */
export const ruleText: typeof es.ruleText = (j: Justification, index: ModelIndex, policy: Policy) => {
  const v = j.via ?? {};
  const name = (id: string | undefined) => index.label(id ?? '?');
  switch (j.rule) {
    case 'location-access': return `within reach at ${name(v.location)}`;
    case 'carried': return `${name(v.person)} carries it`;
    case 'computer-wallet': return `in the wallet on ${name(v.item)}`;
    case 'computer-malware': return `read from its wallet by the malware on ${name(v.item)}`;
    case 'tampered-device': return `given away by ${name(v.device)}, tampered with before it reached you (${TAMPER_REASON_TEXT[v.tamper ?? 'second-hand']})`;
    case 'host-exploit': return `extracted from ${name(v.device)} through ${name(v.item)}, which it connects to, by a published flaw (${advisoryShortName(v.advisory ?? '')})`;
    case 'memory': return `${name(v.person)} knows it`;
    case 'entropy-compromise': return `predictable if the RNG of ${(v.origins ?? []).map(originText).join(' + ')} has a still-unknown flaw`;
    case 'known-weak-entropy': return `guessable through a published flaw (${advisoryShortName(v.advisory ?? '')})`;
    case 'weak-own-entropy':
      return v.bits
        ? `guessable by brute force: only ${Math.floor(v.bits)} bits of own entropy, below the standard 128`
        : 'guessable by brute force: the number of rolls is not set, so it does not count as entropy';
    case 'malicious-firmware': return `leaked in the signatures by malicious firmware from ${vendorText(v.vendor ?? '')}`;
    case 'passphrase-bruteforce': return `guessed by brute force from the seed (${PASSPHRASE_STRENGTH_TEXT[v.strength ?? 'weak']} passphrase)`;
    case 'physical-extraction': return `extracted from the hardware of ${name(v.device)} despite the PIN (${advisoryShortName(v.advisory ?? '')})`;
    case 'read-artifact': return 'written there';
    case 'combine-shares': return 'putting together enough shares';
    case 'paired-coordinator': return `${name(v.item)} is paired with the key`;
    case 'coordinator-malware': return `the malware on ${name(v.item)}, paired with the key, uses its key`;
    case 'pair-coordinator': return 'with as many shares as are needed, on devices or on cards loaded into a blank one, a new phone gets paired';
    case 'device-share': return `${name(v.device)} signs it`;
    case 'share-software': return 'loading the share into software or a blank device';
    case 'frost-sign': return 'putting together the parts of enough shares (FROST)';
    case 'coordinator-xpub': return 'the coordinator knows it';
    case 'descriptor-xpubs': return 'included in the descriptor';
    case 'unlock-device': return '';
    case 'device-sign': return 'the device signs';
    case 'device-xpub': return 'exported by the device';
    case 'device-wallet': return `multisig registered on ${name(v.device)}`;
    case 'seed-xpub': return 'derived from the seed';
    case 'seed-sign': return 'typing the seed phrase into any software';
    case 'seed-sign-on-device': return `loading the seed onto ${name(v.device)}`;
    case 'timelock-expired': return `the coins have not moved for ${waitText(v.blocks ?? 0)}`;
    case 'spend': return `policy ${policyText(policy, index.label)} satisfied`;
  }
};

// ---------- Validation ----------

const ISSUE_TEXT: Record<Issue['code'], string> = {
  'schema': 'A field has an invalid value',
  'duplicate-id': 'Two items have the same identifier',
  'unknown-reference': 'Something refers to an item that does not exist',
  'stateful-holds-nothing': 'A device does not hold any key',
  'pin-unknown': 'A device has a PIN that nobody knows and is not written down: it cannot be used to sign',
  'duplicate-label': 'Several items have the same name: they cannot be told apart in the lists',
  'threshold-out-of-range': 'The policy threshold is greater than the number of keys',
  'key-repeated-in-policy': 'A key appears twice in the same group of the policy',
  'key-not-in-policy': 'A key does not take part in the policy',
  'spendable-without-keys': 'A branch of the policy is met just by waiting, with no signature: after that time, anyone could spend the funds',
  'renewal-unset': 'The policy has a timelock and it does not say how often you move the coins to renew it: it is assumed you do not, and the branch with the wait ends up open',
  'no-owner': 'There must be a person with the owner role',
  'passphrase-strength-unset': 'A passphrase has no strength set: it is treated as weak',
  'entropy-count-unset': 'Dice, coin or cards with no number of rolls set: they do not count as entropy',
  'multisig-without-descriptor': 'Multisig with no backup of the descriptor: without it, recovering the wallet needs every seed and knowing exactly how it was created, and may be impossible (the wallet on a computer or a device with the multisig registered is not enough: they break or get wiped). It is advisable to keep at least one copy of the descriptor; better still, one next to each key',
  'protection-not-physical': 'Only a physical location can be a home safe or a bank box',
  'invalid-nesting': 'A location is inside another in an invalid way (both must be physical, one level only)',
  'invalid-home': 'Someone lives somewhere you cannot live (it must be a physical location, not inside another one nor a bank box)',
  'invalid-computer-place': 'A signing computer must be kept in a location or carried by a person (one of the two)',
  'too-deep': 'The document is nested deeper than any real setup could be: it will not be opened',
  'share-threshold-out-of-range': 'A split key needs more shares than it has',
  'duplicate-share': 'A split key has two shares with the same number',
  'unknown-share': 'Something refers to a share that does not exist',
  'frost-seed': 'There is a seed phrase of a FROST key, and in FROST there is none: each device holds only its share and the full secret is never put together',
  'frost-passphrase': 'A FROST key cannot have a passphrase',
  'frost-key-on-device': 'A device holds or loads a whole FROST key, and in FROST each device holds only its share',
  'device-share-not-frost': 'A device holds shares of a key that is not FROST: with Shamir, the device holds the whole key and the shares are its backup',
  'shares-together': 'One location has as many shares as are enough: whoever gets in there has the whole key, the split does not split anything',
  'shares-below-threshold': 'There are fewer shares (on devices, backups or in memory) than are needed and the key is not whole anywhere: it can be neither used nor recovered',
  'shares-on-non-frost-device': 'A device holds FROST shares and, according to the catalog, its model does not support them',
  'shares-single-vendor': 'All the shares of this FROST key are on devices from a single manufacturer: a malicious firmware of theirs, or their app, reaches all of them at once',
};

export const issueText: typeof es.issueText = (issue: Issue, label: Label) => {
  const base = ISSUE_TEXT[issue.code];
  if (issue.code === 'schema') {
    const field = issue.path.at(-1);
    if (field === 'name' || field === 'label') return 'A name is empty';
    if (field === 'fingerprint') return 'The fingerprint must be 8 hexadecimal characters';
    return issue.detail ? `${base} (${issue.detail})` : base;
  }
  if (issue.code === 'duplicate-label' && issue.detail) return `Several items are called “${issue.detail}”: give them different names to tell them apart in the lists`;
  if (issue.code === 'pin-unknown' && issue.ref) return `Nobody knows the PIN of ${label(issue.ref)} and it is not written down: it cannot be used to sign`;
  return issue.ref ? `${base}: ${label(issue.ref)}` : base;
};

// ---------- Hardware catalog ----------

export const ADVISORY_TITLE: Record<string, string> = {
  'coldcard-rng-2026': 'Coldcard: seeds with weak entropy (RNG)',
  'trezor-glitch-2020': 'Trezor One/T: seed extraction with physical access',
  'trezor-safe3-donjon-2025': 'Trezor Safe 3: microcontroller firmware can be tampered with',
  'jade-register-descriptor-2025': 'Jade: exploitable from a computer with malware',
  'bitbox02-2026-08': 'BitBox02: exploitable from a computer with malware',
  'ledger-taproot-2026-12': 'Ledger: Taproot signatures give away the key',
};

/** Short name of an advisory: brand and year (e.g. "Coldcard 2026"). */
export const advisoryShortName: typeof es.advisoryShortName = (id: string) => {
  const advisory = ADVISORIES.find((a) => a.id === id);
  const title = ADVISORY_TITLE[id];
  if (!advisory || !title) return id;
  return `${title.split(':')[0]} ${advisory.disclosed.slice(0, 4)}`;
};

export const ADVISORY_KIND: Record<AdvisoryKind, string> = {
  'weak-entropy': 'Seeds generated with this firmware are predictable: updating does not fix them, you have to migrate to a new seed.',
  'physical-extraction': 'With the device in hand, the seed can be extracted even with a PIN.',
  'host-exploit': 'A computer or phone with malware connected over USB or Bluetooth can attack the device. If you connect it that way to a signing computer in the setup, its malware is a theft route.',
  'supply-chain': 'It could arrive tampered with, without its authenticity check detecting it.',
  'signature-leak': 'The signatures it leaves on chain let anyone compute the private key, without touching the device or knowing the seed. What matters is the version it signed with: updating does not erase the signatures already on chain, so the funds have to be moved to new keys.',
};

export const mitigationText: typeof es.mitigationText = (m: Mitigation) => {
  switch (m.type) {
    case 'own-entropy': return `mixing in at least ${m.minBits} bits of your own entropy (about ${Math.ceil(m.minBits / Math.log2(6))} dice rolls)`;
    case 'passphrase': return 'a passphrase';
    case 'qr-only': return 'using it only via QR';
  }
};

export const advisoryText: typeof es.advisoryText = (match: AdvisoryMatch) => {
  const a = match.advisory;
  const fixed = [...new Set(a.affects.map((r) => r.fixedIn).filter(Boolean))];
  const detail = [
    ADVISORY_KIND[a.kind],
    a.exploited ? 'It has already been exploited to steal funds.' : null,
    match.reason === 'bitcoin-app'
      ? `Fixed in Bitcoin app ${appFixVersion(match.advisory) ?? ''} (not in the firmware), and that version is not recorded here. If you ever spent from this wallet with an earlier one, treat the key as exposed (the whole account, not just that address); if you only received, it does not affect you.`
      : fixed.length > 0 ? `Fixed in ${fixed.join(', ')}.` : 'It cannot be fixed with a firmware update.',
    match.reason === 'unknown-firmware' ? 'Without knowing the firmware version, we assume it is affected.' : null,
    match.reason === 'unrecognized-firmware' ? 'We do not recognize that firmware version for this model: check that it is complete and correct. Meanwhile, we assume it is affected.' : null,
  ]
    .filter(Boolean)
    .join(' ');
  return {
    title: ADVISORY_TITLE[a.id] ?? a.id,
    detail,
    mitigations: a.mitigations.length > 0 ? `Mitigated by ${a.mitigations.map(mitigationText).join(' or ')}.` : null,
  };
};
