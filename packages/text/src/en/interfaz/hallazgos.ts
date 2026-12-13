import type { hallazgos as es } from '../../es/interfaz/hallazgos.ts';
import { comun } from './comun.ts';

const num = comun.numero;

/** Lists of routes (thefts, losses, lockouts) that can be simulated, and the start of Simulate. */
export const hallazgos: typeof es = {
  aLaVez: (n: number) => (n === 1 ? '1 event' : `${n} at once`),
  simularEnMapa: 'Simulate on the map',
  ocultarDemas: 'Hide the rest',
  verRestantes: (n: number) => `Show the other ${n}`,
  empezar: 'Start with one event',
  unAtaque: 'An attack',
  eligeAtaque: 'Choose an attack…',
  unaDesgracia: 'A loss event',
  eligeDesgracia: 'Choose a loss event…',
  robos: {
    titulo: 'Cheapest ways to steal',
    intro: 'Any of these combinations is enough to spend your funds. Click one to see it on the map.',
    esfuerzo: (e: number, coaccion: boolean) => `effort ${num(e)}${coaccion ? ' · defeats a duress PIN' : ''}`,
    ninguna: (hasta: number) => `No combination of up to ${hasta} attacks succeeds.`,
    resto: 'More expensive',
  },
  verEnMapa: 'Show on the map',
  rareza: (r: number, aLaVez: string) => `rarity ${num(r)} · ${aLaVez}`,
  ningunaDesgracia: (hasta: number) => `No combination of up to ${hasta} loss events succeeds.`,
  menosProbables: 'Less likely',
  perdidas: {
    titulo: 'Most likely ways to lose everything',
    intro: 'After any of these, nobody could recover the funds. Click one to see it on the map.',
    yaNo: 'Right now nobody can recover the funds.',
  },
  bloqueos: {
    titulo: 'Temporary lockouts',
    intro: 'The funds would be frozen for as long as the incapacity lasts; they are recovered after the death.',
  },
  cuantico: {
    titulo: 'Quantum computer',
    intro: 'These are warnings and do not change the score: today no computer can derive a private key from its public key.',
    alGastar:
      "Your public keys are not on chain until you spend from an address. When you spend, they become visible (in a multisig, all of that address's keys), and from then on whatever remains at or arrives to that address is exposed. This happens if the address received several payments and you spend only some of them, if the wallet sends the change back to the same address, or if you receive to it again. To avoid it, when you spend from an address include everything it holds, and do not reuse addresses. What cannot be avoided are the minutes the transaction waits in the mempool.",
    alRecibir:
      'In Taproot, every funded address has its public key visible from the moment it receives the bitcoin. A quantum computer able to break these keys could spend them without waiting for you to move anything.',
    xpubs:
      'With the xpubs of all the keys, the public keys of all your addresses can be computed, including the ones you have not used yet, without looking at the chain. These routes give them without stealing:',
    ninguna: 'No route gives the xpubs of all the keys without also giving what is needed to steal.',
    meta: (esfuerzo: number, fuentes: string) => `effort ${num(esfuerzo)}${fuentes ? ` · ${fuentes}` : ''}`,
  },
  firmas: {
    titulo: 'Signatures that give away the key',
    intro:
      'These are warnings and do not change the score: they depend on which version you signed with and whether you ever spent, and that is not in the setup.',
    afecta: (keys: string, dispositivo: string) => `${keys}, when signing with ${dispositivo}:`,
    queHacer:
      'If it affects you: update, and move the funds to a wallet with new keys generated afterwards (switching to another address in the same account is not enough). Until then, do not spend from it or receive more.',
  },
  herencia: {
    titulo: 'Most likely ways to lose the inheritance',
    intro: 'If, on top of the death, any of these happens, the heirs could not recover the funds. Click one to see it on the map.',
  },
};
