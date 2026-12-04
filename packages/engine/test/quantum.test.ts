import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { policyKeys, setWallet, type CustodyModel } from '@llave-inglesa/domain';
import { analyze, attackDerivation, createWorld, quantumReport } from '../src/index.ts';
import { modelArb } from './arbitraries.ts';
import { loadFixture } from './helpers.ts';

const descriptorBackup = (m: CustodyModel) => m.artifacts.find((a) => a.contents.some((s) => s.type === 'descriptor'))!;

describe('exposición a un ordenador cuántico', () => {
  it('SegWit: las claves se ven al gastar; Taproot: al recibir', () => {
    const acero = loadFixture('referencia/r03-acero-en-caja-fuerte');
    expect(quantumReport(acero).exposure).toBe('spend');
    expect(quantumReport(setWallet(acero, { script: 'tr', sorted: true })).exposure).toBe('receive');
    expect(quantumReport(loadFixture('referencia/r16-frostsnap-2de3')).exposure).toBe('receive');
  });

  it('va en el análisis y no cambia ninguna puntuación', () => {
    const m = loadFixture('referencia/r08-2de3-todo-en-casa');
    expect(analyze(m).quantum).toEqual(quantumReport(m));
  });

  it('single-sig sin cartera en un ordenador: lo que da la xpub da también la semilla, así que no hay vías', () => {
    expect(quantumReport(loadFixture('referencia/r03-acero-en-caja-fuerte')).routes).toEqual([]);
  });

  it('multisig con el descriptor en casa: entrar en casa da las claves públicas, y dice de dónde', () => {
    const m = loadFixture('referencia/r08-2de3-todo-en-casa');
    const [first] = quantumReport(m).routes;
    expect(first?.atom).toEqual({ type: 'burglary', location: 'casa' });
    expect(first?.sources).toEqual([descriptorBackup(m).id]);
  });

  it('Frostsnap: el malware del móvil emparejado da la xpub (el coordinador la conoce)', () => {
    const routes = quantumReport(loadFixture('referencia/r16-frostsnap-2de3')).routes;
    expect(routes[0]).toEqual({ atom: { type: 'computer-malware', computer: 'movil' }, effort: 1, sources: ['movil'] });
  });

  it('la llave inglesa a una misma persona es una sola vía: la más barata', () => {
    const routes = quantumReport(loadFixture('referencia/r09-2de3-distribuido')).routes;
    const coerced = routes.flatMap((r) => (r.atom.type === 'coercion' ? [r.atom.person] : []));
    expect(coerced).toEqual([...new Set(coerced)]);
  });

  it('las 2 xpubs de un 2 de 3 no bastan: sin todas no se saben las direcciones', () => {
    // r13: el RNG de un fabricante da la semilla (y la xpub) de una key, pero no las demás.
    const routes = quantumReport(loadFixture('referencia/r13-recuperacion-heredera')).routes;
    expect(routes.some((r) => r.atom.type === 'entropy-compromise')).toBe(false);
  });

  it('propiedad: ninguna vía roba por sí sola, van de la más barata a la más cara y cada una da todas las xpubs', () => {
    fc.assert(
      fc.property(modelArb, (model) => {
        const world = createWorld(model);
        const { routes } = quantumReport(model, world);
        routes.forEach((r, i) => {
          const d = attackDerivation(world, [r.atom]);
          expect(d.canSpend).toBe(false);
          for (const key of policyKeys(model.policy)) expect(d.facts.has(`secret:xpub:${key}`)).toBe(true);
          if (i > 0) expect(r.effort).toBeGreaterThanOrEqual(routes[i - 1]!.effort);
        });
      }),
      { numRuns: 50 },
    );
  });

  it('propiedad: con un descriptor a la vista en una ubicación, entrar en ella es una vía o ya un robo', () => {
    fc.assert(
      fc.property(
        modelArb.chain((m) => fc.tuple(fc.constant(m), fc.constantFrom(...m.locations.filter((l) => l.inside === undefined).map((l) => l.id)))),
        ([model, location]) => {
          const copy = { id: 'copia', label: 'Copia', medium: 'paper' as const, contents: [{ type: 'descriptor' as const }], lockedBy: [], location };
          const m = { ...model, artifacts: [...model.artifacts, copy] };
          const world = createWorld(m);
          const atom = { type: 'burglary' as const, location };
          const steals = attackDerivation(world, [atom]).canSpend;
          const route = quantumReport(m, world).routes.some((r) => r.atom.type === 'burglary' && r.atom.location === location);
          expect(steals || route).toBe(true);
        },
      ),
      { numRuns: 50 },
    );
  });
});
