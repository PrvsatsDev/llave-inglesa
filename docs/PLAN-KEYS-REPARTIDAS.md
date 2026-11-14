# Plan: keys repartidas (FROST, Shamir) y Taproot

Rama `keys-repartidas-taproot`. **Plan acordado** el 2026-10-31: las cuestiones del final ya tienen respuesta, y lo
que había que comprobar está comprobado en la documentación y el código de Frostsnap (9.2 y 9.5).

## 1. Objetivo

Que se pueda modelar una key cuyo secreto **no es una semilla, sino n shares de las que bastan t**, y escribir su
cartera en Taproot:

- **FROST** (Frostsnap): las shares se generan entre todos (DKG) y **nunca se juntan**, ni al generar ni al firmar.
  En la cadena es una sola key Taproot (`tr(KEY)`). Para recuperar basta con t shares: no hay descriptor que guardar.
- **Shamir** (SLIP-39 en Trezor, SSKR en Keystone/Passport): las shares son un backup repartido de una semilla
  normal; **se juntan** al recuperar, y el dispositivo que firma guarda la semilla entera.
- **Taproot**: primero `tr(KEY)` (single-sig BIP-86 y la key agregada de FROST); después, `tr(interna, {árbol})` con
  Miniscript en tapscript (lo que hacen Liana y Nunchuk).

La diferencia entre FROST y Shamir sale casi entera de **dónde está cada cosa**: en FROST cada dispositivo guarda una
share; en Shamir el dispositivo guarda la key entera y las shares solo están en los backups. El motor ya sabe razonar
sobre eso.

## 2. Garantía: lo existente no cambia

Es lo primero que se hace y lo que manda sobre todo lo demás.

### 2.1 Fase 0: la red de seguridad (antes de tocar nada)

- **Resultados congelados**: un script (`scripts/congelar.ts`) guarda en `packages/engine/test/congelado/` la salida
  completa de `analyze()`, `inheritanceLetter()`, `spendStages()` y `walletDescriptor()` (con la primera dirección)
  para:
  - todos los `fixtures/` y `fixtures/referencia/`,
  - los ejemplos de `packages/text` (los de la web),
  - **300 modelos aleatorios** del mismo generador de `properties.test.ts`, con semilla fija (el modelo también se
    guarda, para no depender de que el generador no cambie).
- Un test (`congelado.test.ts`) recalcula todo y lo compara **byte a byte**. El script solo se ejecuta en la fase 0:
  durante la rama, cualquier diferencia es un fallo, nunca algo que se regenera. Si algún cambio tuviera que alterar
  un resultado antiguo (no debería), se para y se discute.
- Lo mismo para `packages/bitcoin`: los descriptores y direcciones de sus tests ya están fijados; se añaden los de
  los ejemplos.
- **Tiempo de `analyze`**: medirlo en los ejemplos antes y después. Los modelos antiguos no ganan átomos de ataque ni
  de pérdida, así que no debería moverse.

### 2.2 Cómo se diseña para no romper

- **Todo es aditivo y opcional**: campos nuevos opcionales, variantes nuevas en `SecretRef` y `Fact`. Los `switch`
  exhaustivos (TypeScript estricto) obligan a tratar cada variante nueva en todos los sitios.
- **El tipo `Policy` no cambia**: una key repartida es un nodo `key` como cualquier otro. La política, los cortes, los
  timelocks, las etapas de gasto y el Miniscript no se tocan.
- **Las reglas nuevas solo recorren keys repartidas**: en un modelo sin ellas no hay nada que recorrer y no producen
  ningún hecho. Las reglas existentes no cambian su condición para las keys normales.
- **Taproot no toca el motor**: es una forma de escribir la cartera (`packages/bitcoin` y `domain/wallet.ts`); la
  política que analiza el motor es la misma.
- **Sin parámetros nuevos de puntuación** si se puede: una share se pierde o se roba como cualquier objeto y pesa lo
  mismo. Si hiciera falta alguno, va en `score.ts` y no altera los modelos antiguos.

### 2.3 Compatibilidad del documento

zod **descarta en silencio los campos que no conoce**. Una versión antigua (p. ej. la de Umbrel sin actualizar) que
abriera un documento con shares las perdería sin avisar, y al guardar se borrarían.

Propuesta: el documento lleva `version: 2` **solo si usa algo nuevo** (keys repartidas o Taproot). Así, una versión
antigua lo rechaza con un error en vez de mutilarlo, y los documentos que no usan nada nuevo siguen en `version: 1`,
idénticos. La versión nueva lee los dos.

## 3. Modelo (`packages/domain`)

### 3.1 Esquema

```ts
// En KeySchema, opcional:
split?: {
  scheme: 'frost' | 'shamir';
  k: number;               // umbral t (1 ≤ k ≤ n)
  shares: number[];        // números de share (1…n), como las «Key Number» de Frostsnap o los miembros de SLIP-39
  coordinators?: Id[];     // solo FROST: móviles u ordenadores emparejados (ver 9.2)
}

// Nuevo SecretRef: una share concreta de una key.
{ type: 'share', key: Id, share: number }

// En DeviceSchema, opcional:
shares?: { key: Id; share: number }[];   // shares que guarda (FROST)
```

Hecho así (fase 2) en vez de lo previsto al principio (`{ id, label }` por share y `unlockedBy` en cada dispositivo):
las shares se identifican por su número, que es como las nombran Frostsnap y SLIP-39 y da la etiqueta `K1·2` sin
guardar nada más; y el móvil emparejado es de la key, no del dispositivo, porque en Frostsnap la clave que descifra las
shares la aprende el coordinador al emparejarse con la cartera, y con ella desbloquea todos sus dispositivos.

- Las shares van en los backups (`contents`) y en la memoria de las personas (`knows`), como cualquier `SecretRef`.
- En una key FROST **no existe semilla**: un `seed` suyo en un backup o en `knows` es un error de integridad. El hecho
  interno `seed:K` del motor significa para ella «el secreto completo, reconstruido» (ver 4.1), nunca algo escrito.
- En una key Shamir, la semilla sí existe (la guarda el dispositivo); las shares son su backup.
- Passphrase: SLIP-39 la admite; FROST no (`passphrase` debe ser `false` en una key FROST).
- Límites de la primera versión: SLIP-39 de un solo grupo (sin grupos de dos niveles) y `n ≤ 16`.

### 3.2 Integridad (`validate.ts`)

- Ids de shares únicos dentro de la key; `1 ≤ k ≤ n`; las referencias a shares apuntan a shares que existen.
- Una share FROST guardada en un dispositivo que no es de FROST: aviso (no error: el catálogo puede no saberlo).
- Una key FROST en una cartera que no es Taproot: problema de cartera (`frost-needs-taproot`).
- Avisos nuevos: shares de la misma key en la misma ubicación (el reparto no reparte), menos de t shares en total
  accesibles, todas las shares en dispositivos de un solo fabricante (el motor ya lo cuenta; el aviso lo explica).

### 3.3 Edición (`edit.ts`, puras y con cascada)

- `splitKey(model, key, scheme, k, n)`: convierte una key en repartida. Para FROST, solo si no tiene semilla escrita
  en ningún sitio (si no, la ficha explica qué quitar primero; no se borra nada por su cuenta).
- `unsplitKey`: vuelve a key normal; **eliminar limpia**: las referencias a sus shares desaparecen en cascada.
- `addShare`, `removeShare` (cascada en backups, personas y dispositivos; `k` se ajusta a `n` si se pasa),
  `setShareThreshold`, `setSplitScheme`, `setKeyCoordinators`, `setDeviceShares`.
- `removeKey`, `renameIds`, `tidyIds` y `stripSecrets` tratan las referencias a shares.
- Test de propiedad: ninguna secuencia de ediciones con shares rompe el modelo (el que ya existe, ampliado).

## 4. Motor (`packages/engine`)

### 4.1 Reglas nuevas

Para una key repartida K con umbral t:

| Regla | Premisas | Concluye | Modo |
|---|---|---|---|
| `combine-shares` | t secretos `share:K/*` distintos | `seed:K` (el secreto completo) | ambos¹ |
| `device-share` | dispositivo que guarda la share i y, si la key tiene `coordinators`, uno de ellos o t dispositivos de K (9.2) | `share-sign:K/i` | ambos |
| `frost-sign` | t hechos `share-sign:K/*` distintos | `sign:K` | ambos |
| `share-xpub` | t dispositivos con shares distintas, o un coordinador (el móvil ya la tiene), o `seed:K` | `xpub:K` | ambos |

¹ En modo `secure` (firmar a diario), juntar shares solo vale en Shamir y cargando la semilla en un dispositivo, como
ya hace `seed-sign-on-device`. Una key FROST **nunca** firma por `seed-sign-on-device`: se excluye de forma explícita.

En modo `any` (ladrón, recuperación), t shares en software dan el secreto completo y se firma con `seed-sign`, como
hoy. Así, en un robo **FROST y Shamir se comportan igual**: lo que los distingue es qué guarda cada dispositivo. Eso
es justo la diferencia real.

Con `share-xpub` y una política que es solo la key FROST, no hace falta descriptor: `noDescriptorCopy` solo salta con
`thresh`, así que no penaliza, sin cambiarlo.

### 4.2 Ataques existentes, ampliados a shares

Cada uno añade las shares sin cambiar lo que ya hacía con las keys:

- **Firmware malicioso** (`firmware.ts`): `keysUsedOn` y `firmwareExposure` cuentan también las shares que guarda el
  dispositivo. `CompromisedSeed` gana un `share` opcional.
- **Dispositivo manipulado, extracción física, explotación desde el ordenador**: lo mismo, con las shares del
  dispositivo.
- **RNG comprometido**: es de la key entera. Con DKG no hay un único dispositivo que la genere (`generatedBy` sin
  indicar) y las fuentes son las de todos los participantes (los RNG de cada dispositivo y el del móvil): con la
  lógica actual de `keyCompromise`, cae solo si caen todos. No cambia la función.
- **Pérdidas**: las shares están en objetos que ya se pierden, se queman o se olvidan. No hace falta ningún átomo
  nuevo.

### 4.3 Herencia y carta

- `inheritanceReport` mira `policy.type === 'thresh'` para exigir la cartera. Una política con solo la key FROST no
  es `thresh`: no se exige descriptor, que es lo correcto. No cambia.
- La carta (`letter.ts`) lista las shares que hay que reunir y dónde están, y para FROST añade que se necesitan la app
  de Frostsnap y dispositivos en blanco donde cargar los backups (texto, no motor: ver 9.6).

### 4.4 Tests del motor

- **Equivalencia con el multisig**: una key FROST t-de-n con sus shares colocadas igual que las keys de un
  `thresh(t, K1…Kn)` da **los mismos cortes de robo y de pérdida** (salvo lo que es propio: firmware por fabricante,
  descriptor y xpubs). Es un test de propiedad: se genera el multisig y se transforma.
- **Equivalencia Shamir**: todas las shares de K en un mismo backup equivale a la semilla de K en ese backup.
- Monotonía con el generador ampliado (modelos con keys repartidas).
- Casos de referencia: Frostsnap 2-de-3 repartido; el mismo con las tres tarjetas en casa; Shamir 2-de-3 con un
  Trezor; un dispositivo robado sin su móvil.

## 5. Taproot (`packages/bitcoin` y `domain/wallet.ts`)

### 5.1 Etapa A: `tr(KEY)`

- `ScriptType` gana `'tr'`. Clave x-only, ajuste BIP-86 (`TapTweak` sin árbol), bech32m.
- `@noble/curves` pasa a ser dependencia directa de `packages/bitcoin` (ya está instalada como dependencia de
  `@scure/bip32`; sin red en ejecución, como siempre).
- Leer y escribir `tr(...)` con la suma de control BIP-380 actual.
- Vectores de prueba de BIP-86 (la dirección de «abandon … about»).
- `walletOf`: single-sig sigue saliendo `wpkh` por defecto. `tr` solo si se elige o si la key es FROST.
- La cartera de una key FROST: «no hay descriptor que guardar», y si se conoce la xpub agregada, el `tr(...)` para
  vigilarla (Frostsnap lo exporta, ver 9.5).

### 5.2 Etapa B: `tr(interna, {árbol})` con Miniscript

- Miniscript en contexto tapscript: `multi_a` y `sortedmulti_a` en lugar de `multi`, claves x-only, `OP_CHECKSIGADD`.
  Las reglas de tipos son las de `packages/bitcoin/src/miniscript.ts` con las diferencias de tapscript.
- Árbol: `TapLeaf` y `TapBranch` (BIP-341) y la raíz de Merkle para la dirección. Para la dirección no hacen falta
  bloques de control.
- Key interna: una key de la política (p. ej. la FROST, con las ramas de espera para los herederos) o el punto NUMS
  sin gasto posible. Se guarda en `wallet`.
- Importar: como con `wsh`, se guarda el árbol tal cual (`wallet.miniscript`) para dar las mismas direcciones que la
  cartera de origen. Escribir: una estrategia fija y documentada, como hoy.
- Vectores de prueba de BIP-341 (los `wallet-test-vectors` con árbol de scripts).
- El motor no cambia: la política es el mismo árbol.

### 5.3 Catálogo

- El campo `miniscript` actual significa «Miniscript en `wsh`» y **no se toca**. Se añade `taproot`:
  `{ singleSig?: { since?: string }; miniscript?: { since?: string } } | null`.
- Dispositivos que no firman la cartera Taproot elegida: aviso y resta de usabilidad, igual que
  `devicesWithoutMiniscript`, pero en una lista aparte. Solo cuenta con cartera `tr`, así que los modelos antiguos no
  cambian.
- Hay que investigar qué admite cada modelo (comprobar): Ledger (app de Bitcoin 2.1/2.2), BitBox02, Jade, Coldcard
  (Edge), Trezor, Passport, Keystone, SeedSigner, Krux, Specter DIY.

## 6. Textos (`packages/text`, es y en)

- Motor: las reglas nuevas en las explicaciones del «por qué», y los avisos de integridad.
- Cartera: `tr`, «sin descriptor que guardar», `frost-needs-taproot`, los problemas de tapscript.
- Carta para los herederos: las shares y lo que se necesita para cargarlas.
- Interfaz: ficha de key, de dispositivo y de backup (zona por fichero en `interfaz/`).
- Guía: un capítulo nuevo (keys repartidas: FROST frente a Shamir frente a multisig) con simulaciones y sus cifras
  (`scripts/guia.ts`). Las cifras de los capítulos existentes no deben cambiar: `guia.test.ts` ya lo comprueba.

## 7. Interfaz (`apps/web`)

- **Ficha de key**: «Cómo es: semilla / repartida». Si es repartida: FROST o Shamir, t de n y la lista de shares con su
  nombre.
- **Shares en el mapa**: etiqueta `K1·2` (la key con el número de share), siempre con su «Kn», con el color de su
  key. El estado sigue sin ir solo en color.
- **Dispositivo**: qué shares guarda y, para Frostsnap, con qué móvil se desbloquea. Opción de PIN desactivada si el
  modelo del catálogo no tiene PIN.
- **Backup**: entre sus contenidos, shares.
- **Cartera**: opción Taproot y el caso FROST sin descriptor.
- e2e con capturas en cada paso visual, y revisión del usuario en el navegador antes de cada commit visual.

## 8. Fases y commits

Cada fase pasa `npm run check` y el test de resultados congelados. Las fases 1 y 2 son independientes entre sí.

| Fase | Contenido | ¿Visual? |
|---|---|---|
| 0 | Red de seguridad: resultados congelados, tiempos de referencia | no |
| 1 | Taproot `tr(KEY)`: `packages/bitcoin`, `wallet.ts`, catálogo `taproot` | no |
| 2 | Modelo: esquema, `version: 2`, integridad, ediciones con cascada | no |
| 3 | Motor: Shamir (`combine-shares`, ataques ampliados) | no |
| 4 | Motor: FROST (`device-share`, `frost-sign`, `share-xpub`, `coordinators`) | no |
| 5 | Textos del motor, cartera y carta (es y en) | no |
| 6 | Interfaz: fichas, mapa, cartera | sí |
| 7 | Catálogo Frostsnap, ejemplos, guía, CAPACIDADES | sí |
| 8 | Taproot con árbol de scripts y Miniscript en tapscript | parte |

Todo se hace **en local**, en esta rama: ni `main` ni `origin` se tocan mientras tanto, y no hay PR. Dos tramos: el
primero, fases 0 a 7 (keys repartidas con `tr(KEY)`); cuando esté terminado, revisado, probado y entendido, se fusiona
con `main` en local. Después se decide si se publica o se sigue con la fase 8 (la más grande, que nadie necesita para
usar Frostsnap). `docs/CAPACIDADES.md` se actualiza en cada fase con su parte y sus límites.

## 9. Cuestiones abiertas (respondidas)

Fuentes de lo comprobado: frostsnap.com (`/docs/security-architecture/`, `/docs/backup-recovery/`,
`/docs/design-decisions/`) y su código (`docs/key-derivation-design.md`, `frostsnap_coordinator/src/bitcoin.rs`,
`frostsnap_core/src/coordinator.rs`), consultados el 2026-10-31.

1. **Anti-exfil en Frostsnap: sí** (`antiExfil: true`). El móvil añade su propia aleatoriedad al nonce de cada firma
   («anti-klepto»), contra la familia de ataques Dark Skippy. Pero la app es del mismo fabricante: un fabricante
   malicioso controla los dos extremos. Eso va en un campo del catálogo que lo explica (y en el aviso de un solo
   fabricante), no en el motor.
2. **Qué protege el móvil: comprobado.** La share de cada dispositivo está cifrada y para descifrarla hacen falta dos
   cosas: un secreto grabado en el chip del dispositivo, que no se puede leer, y una clave que tiene el coordinador
   (el móvil, en su secure element, tras su bloqueo de pantalla). Esa clave sale de la «imagen del polinomio raíz»,
   que un coordinador nuevo aprende **visitando t dispositivos** de la key. Por tanto:
   - la share de un dispositivo sirve si se tiene su móvil desbloqueado **o** t dispositivos de esa key;
   - con menos de t dispositivos y sin móvil, el ladrón no consigue nada (ni siquiera la xpub: los dispositivos no
     guardan claves públicas, solo la imagen de su share);
   - la extracción física de un dispositivo, aun leyendo la flash, da la share cifrada: sin el móvil o t
     dispositivos, no sirve;
   - las tarjetas de backup son **la share en claro** (25 palabras, formato propio, no BIP-39): sin protección.
   El campo `coordinators` de la key modela los móviles emparejados; la regla `device-share` lleva la alternativa de los t
   dispositivos.
3. **Keys FROST junto a otras keys: no**, al menos en la primera versión. Además, su código no firma hojas de
   tapscript (solo la vía de la key). Una key FROST solo como política entera.
4. **Extracción física en el ESP32-C3**: no hay avisos publicados; el motor no supone nada. Lo que sí cuenta es lo
   de 9.2 (lo extraído está cifrado).
5. **Qué exporta Frostsnap: comprobado.** Sí exporta descriptor (texto y QR): `tr([fp/0/0]xpub…/<0;1>/*)`, con la xpub
   de la cuenta y una ruta propia (no BIP-86): `m/0` es la «appkey», `m/0/0` Bitcoin, `m/0/0/0` segwit v1,
   `m/0/0/0/n` la cuenta. El fingerprint del origen es el de la appkey de Bitcoin (`m/0/0`), no el de la clave maestra,
   y la ruta entre corchetes empieza ahí: `/0` segwit v1 y `/n` la cuenta, así que la cuenta 0 se escribe `[fp/0/0]`
   (comprobado en `multi_x_descriptor_for_account` el 2026-11-14). El umbral es un `u16` y se admite t = n; no hay un
   `n` máximo explícito. El firmware se actualiza desde la app por USB, firmado por Frostsnap y comprobado en cada
   arranque (secure boot con la clave en eFuse); las compilaciones son reproducibles.
6. **Recuperar sin Frostsnap: texto, no motor.** Su propia documentación lo prevé: con t tarjetas de backup, las
   herramientas abiertas `frostsnap-thaw` (Python) y `frost_backup` (Rust) reconstruyen una clave privada extendida
   que se importa en Bitcoin Core o Sparrow, en un ordenador seguro. La carta y la guía lo dicen.
7. **Shamir de dos niveles** (grupos de SLIP-39) y SSKR: fuera de la primera versión.
8. **`version: 2` solo cuando se usa algo nuevo**: confirmado.
9. **Ordenador cuántico: solo decirlo**, sin modelarlo como ataque. En Taproot, la clave pública (ajustada) está en la
   propia salida: queda expuesta en la cadena desde que se recibe, no desde que se gasta, como en `wpkh`/`wsh`, donde
   solo se ve un hash hasta gastar. Con un ordenador cuántico capaz de romper el logaritmo discreto, toda salida
   Taproot se gasta por la vía de la key, aunque la key interna sea NUMS: el árbol de scripts no protege. Matices: en
   `wpkh`/`wsh` la exposición llega igual al reutilizar direcciones, al gastar (ventana en la mempool) o si se filtra
   una xpub. Hay propuestas para salidas resistentes (BIP-360). Se dice en la cartera al elegir `tr` y en la guía.
