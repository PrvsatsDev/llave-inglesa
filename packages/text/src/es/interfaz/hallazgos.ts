import { comun } from './comun.ts';

const num = comun.numero;

/** Listas de vías (robos, pérdidas, bloqueos) que se pueden simular, y el arranque de Simular. */
export const hallazgos = {
  aLaVez: (n: number) => (n === 1 ? '1 suceso' : `${n} a la vez`),
  simularEnMapa: 'Simular en el mapa',
  ocultarDemas: 'Ocultar las demás',
  verRestantes: (n: number) => `Ver las ${n} restantes`,
  empezar: 'Empezar con un suceso',
  unAtaque: 'Un ataque',
  eligeAtaque: 'Elige un ataque…',
  unaDesgracia: 'Una desgracia',
  eligeDesgracia: 'Elige una desgracia…',
  robos: {
    titulo: 'Formas más baratas de robar',
    intro: 'Cualquiera de estas combinaciones basta para gastar tus fondos. Pulsa una para verla en el mapa.',
    esfuerzo: (e: number, coaccion: boolean) => `esfuerzo ${num(e)}${coaccion ? ' · vence un PIN de coacción' : ''}`,
    ninguna: (hasta: number) => `Ninguna combinación de hasta ${hasta} ataques lo consigue.`,
    resto: 'Más costosas',
  },
  verEnMapa: 'Ver en el mapa',
  rareza: (r: number, aLaVez: string) => `rareza ${num(r)} · ${aLaVez}`,
  ningunaDesgracia: (hasta: number) => `Ninguna combinación de hasta ${hasta} desgracias lo consigue.`,
  menosProbables: 'Menos probables',
  perdidas: {
    titulo: 'Formas más probables de perderlo todo',
    intro: 'Tras cualquiera de estas, nadie podría recuperar los fondos. Pulsa una para verla en el mapa.',
    yaNo: 'Ya ahora mismo nadie puede recuperar los fondos.',
  },
  bloqueos: {
    titulo: 'Bloqueos temporales',
    intro: 'Los fondos quedarían inmovilizados mientras dure la incapacidad; se recuperan tras el fallecimiento.',
  },
  cuantico: {
    titulo: 'Ordenador cuántico',
    intro: 'Son avisos y no cambian la puntuación: hoy ningún ordenador puede sacar una clave privada de su clave pública.',
    alGastar:
      'Tus claves públicas no están en la cadena hasta que gastas desde una dirección. Al gastar quedan a la vista (en un multisig, todas las de esa dirección), y desde entonces lo que quede o llegue a esa dirección está expuesto. Pasa si la dirección recibió varios pagos y solo gastas alguno, si la cartera devuelve el cambio a la misma dirección o si vuelves a recibir en ella. Para evitarlo, al gastar desde una dirección incluye todo lo que tiene, y no reutilices direcciones. Lo que no se puede evitar son los minutos que la transacción espera en la mempool.',
    alRecibir:
      'En Taproot, cada dirección con fondos tiene su clave pública a la vista desde que recibe los bitcoins. Un ordenador cuántico capaz de romper estas claves podría gastarlos sin esperar a que muevas nada.',
    xpubs:
      'Con las xpubs de todas las keys se calculan las claves públicas de todas tus direcciones, también las que aún no has usado, sin mirar la cadena. Estas vías las dan sin llegar a robar:',
    ninguna: 'Ninguna vía da las xpubs de todas las keys sin dar también lo necesario para robar.',
    meta: (esfuerzo: number, fuentes: string) => `esfuerzo ${num(esfuerzo)}${fuentes ? ` · ${fuentes}` : ''}`,
  },
  firmas: {
    titulo: 'Firmas que dejan sacar la clave',
    intro:
      'Son avisos y no cambian la puntuación: dependen de con qué versión firmaste y de si llegaste a gastar, y eso no está en el esquema.',
    afecta: (keys: string, dispositivo: string) => `${keys}, al firmar con ${dispositivo}:`,
    queHacer:
      'Si te afecta: actualiza, y mueve los fondos a una cartera con keys nuevas generadas después (no basta con pasar a otra dirección de la misma cuenta). Mientras tanto, no gastes desde ella ni recibas más.',
  },
  herencia: {
    titulo: 'Formas más probables de quedarse sin herencia',
    intro: 'Si además del fallecimiento pasa cualquiera de estas, los herederos no podrían recuperar los fondos. Pulsa una para verla en el mapa.',
  },
};
