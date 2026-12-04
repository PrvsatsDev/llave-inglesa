import { expect, test, type Page } from '@playwright/test';

/** Ordenador cuántico: avisos en Análisis › Seguridad (no puntúan ni se simulan). */

const capture = (page: Page, name: string) => page.screenshot({ path: `e2e/.capturas/${name}.png` });

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    if (!localStorage.getItem('llave-inglesa:panel')) localStorage.setItem('llave-inglesa:panel', JSON.stringify({ welcomeSeen: true }));
  });
});

const section = (page: Page) => page.locator('section').filter({ has: page.getByRole('heading', { name: 'Ordenador cuántico' }) });

async function security(page: Page, example: string) {
  await page.goto('/');
  await page.getByLabel('Documento abierto o ejemplo').selectOption(example);
  await page.getByRole('button', { name: /^Seguridad/ }).first().click();
  await section(page).scrollIntoViewIfNeeded();
}

test('multisig con el descriptor en casa: las claves se ven al gastar, y entrar en casa da las xpubs', async ({ page }) => {
  await security(page, 'r08-2de3-todo-en-casa');
  await expect(section(page)).toContainText('no cambian la puntuación');
  await expect(section(page)).toContainText('hasta que gastas desde una dirección');
  await expect(section(page)).toContainText('Estas vías las dan sin llegar a robar');
  await expect(section(page).getByRole('listitem').first()).toContainText('Casa');
  await expect(section(page).getByRole('listitem').first()).toContainText('Descriptor');
  await capture(page, 'cuantico-multisig');
});

test('single-sig: ninguna vía da la xpub sin dar también la semilla', async ({ page }) => {
  await security(page, 'r03-acero-en-caja-fuerte');
  await expect(section(page)).toContainText('Ninguna vía da las xpubs');
  await expect(section(page).getByRole('listitem')).toHaveCount(0);
  await capture(page, 'cuantico-singlesig');
});

test('Frostsnap (Taproot): las claves se ven al recibir, y el móvil emparejado da la xpub', async ({ page }) => {
  await security(page, 'r16-frostsnap-2de3');
  await expect(section(page)).toContainText('desde que recibe los bitcoins');
  await expect(section(page).getByRole('listitem').first()).toContainText('Móvil');
  await capture(page, 'cuantico-taproot');
});
