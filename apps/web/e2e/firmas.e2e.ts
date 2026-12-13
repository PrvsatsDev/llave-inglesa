import { expect, test, type Page } from '@playwright/test';

/** Firmas que dejan sacar la clave (Ledger y Taproot, 2026): aviso en la ficha y en Análisis › Seguridad, sin puntuar. */

const capture = (page: Page, name: string) => page.screenshot({ path: `e2e/.capturas/${name}.png` });

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    if (!localStorage.getItem('llave-inglesa:panel')) localStorage.setItem('llave-inglesa:panel', JSON.stringify({ welcomeSeen: true }));
  });
});

const wallet = (page: Page) => page.locator('section').filter({ has: page.getByRole('heading', { name: 'Descriptor de la cartera' }) });
const section = (page: Page) => page.locator('section').filter({ has: page.getByRole('heading', { name: 'Firmas que dejan sacar la clave' }) });
const advisory = 'Ledger: las firmas Taproot dejan sacar la clave';

async function ledgerNanoX(page: Page) {
  await page.locator('.react-flow__node').getByText('Trezor Safe 5').first().click();
  await page.getByLabel('Modelo', { exact: true }).selectOption('ledger-nano-x');
}

test('un Ledger con Taproot: avisa en la ficha y en Seguridad', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('Documento abierto o ejemplo').selectOption('singlesig-passphrase');
  await wallet(page).getByRole('radio', { name: /Taproot/ }).click();
  await ledgerNanoX(page);
  await expect(page.getByText(advisory)).toBeVisible();
  await expect(page.getByText(/Corregido en la app Bitcoin 2\.6\.0/)).toBeVisible();
  await capture(page, 'firmas-ficha');

  await page.getByRole('button', { name: /^Seguridad/ }).first().click();
  await section(page).scrollIntoViewIfNeeded();
  await expect(section(page)).toContainText('no cambian la puntuación');
  await expect(section(page).getByRole('listitem')).toHaveCount(1);
  await expect(section(page).getByRole('listitem').first()).toContainText(advisory);
  await expect(section(page)).toContainText('K1, al firmar con Trezor Safe 5:');
  await expect(section(page)).toContainText('no basta con pasar a otra dirección');
  await capture(page, 'firmas-seguridad');
});

test('un Ledger con SegWit: el aviso no aplica', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('Documento abierto o ejemplo').selectOption('singlesig-passphrase');
  await ledgerNanoX(page);
  await expect(page.getByText('Modelo', { exact: true })).toBeVisible();
  await expect(page.getByText(advisory)).toHaveCount(0);
  await page.getByRole('button', { name: /^Seguridad/ }).first().click();
  await expect(page.getByRole('heading', { name: 'Ordenador cuántico' })).toBeVisible();
  await expect(section(page)).toHaveCount(0);
});
