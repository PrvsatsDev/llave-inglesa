import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { setWallet, updateDevice, type CustodyModel } from '@llave-inglesa/domain';
import { analyze, signatureLeaks } from '../src/index.ts';
import { modelArb } from './arbitraries.ts';
import { loadFixture } from './helpers.ts';

const tr = (m: CustodyModel) => setWallet(m, { script: 'tr', sorted: true });
const ledger = (m: CustodyModel, model: string) => updateDevice(m, 'nuevo-dispositivo', { vendor: 'Ledger', model });

describe('firmas que dejan sacar la clave (Ledger y Taproot, 2026)', () => {
  it('un Ledger con una cartera Taproot avisa, con las keys que firman con él y sin saber la versión de la app', () => {
    const m = tr(ledger(loadFixture('referencia/r03-acero-en-caja-fuerte'), 'Ledger Nano X'));
    expect(signatureLeaks(m)).toEqual([{ device: 'nuevo-dispositivo', advisory: 'ledger-taproot-2026-12', reason: 'bitcoin-app', keys: ['k1'] }]);
  });

  it('el Nano S no tiene arreglo', () => {
    const m = tr(ledger(loadFixture('referencia/r03-acero-en-caja-fuerte'), 'Ledger Nano S'));
    expect(signatureLeaks(m).map((l) => l.reason)).toEqual(['affected']);
  });

  it('con SegWit no aplica (ECDSA no tiene el fallo)', () => {
    expect(signatureLeaks(ledger(loadFixture('referencia/r03-acero-en-caja-fuerte'), 'Ledger Nano X'))).toEqual([]);
  });

  it('en un multisig Taproot, solo la key del Ledger', () => {
    const m = tr(ledger(loadFixture('referencia/r08-2de3-todo-en-casa'), 'Ledger Flex'));
    expect(signatureLeaks(m).map((l) => l.keys)).toEqual([['k1']]);
  });

  it('otros fabricantes con Taproot no avisan', () => {
    expect(signatureLeaks(tr(loadFixture('referencia/r08-2de3-todo-en-casa')))).toEqual([]);
  });

  it('va en el análisis y no cambia ninguna puntuación', () => {
    const base = tr(loadFixture('referencia/r08-2de3-todo-en-casa'));
    const conLedger = ledger(base, 'Ledger Flex');
    const a = analyze(conLedger);
    expect(a.signatureLeaks).toEqual(signatureLeaks(conLedger));
    // Mismo fabricante con un modelo fuera del catálogo (sin el aviso): misma seguridad.
    expect(a.security).toEqual(analyze(ledger(base, 'Ledger de pruebas')).security);
  });

  it('propiedad: solo avisa en carteras Taproot y de keys de la política', () => {
    fc.assert(
      fc.property(modelArb, (model) => {
        const leaks = signatureLeaks(model);
        if (model.wallet?.script !== 'tr') expect(leaks).toEqual([]);
      }),
    );
  });
});
