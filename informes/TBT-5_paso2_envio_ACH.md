# TBT-5 · Paso 2 — cómo se envía el ACH (informe antes de construir)

Preparado el 2026-11-06 para Henry. No se ha construido nada ni se ha tocado producción.
Fuentes consultadas el 2026-11-06; todas oficiales salvo donde se indica.

> **Por contrastar con §1.** `TBT_WO02_Amendment_US_Bank_Payouts_01.docx` y el Set 7 de
> `TBT_Work_Order_02_Text.md` siguen sin estar adjuntos en TBT-5 (los adjuntos son los seis de
> septiembre y octubre). Los cuatro requisitos se toman del hilo (Federico, 2026-11-05): coincidencia
> de nombre, cuenta verificada, filtro de sanciones, W-8BEN o W-9. Cuando llegue el documento hay
> que comprobar en §1: (a) qué cuenta como "coincidencia" (exacta, o con alguna tolerancia), (b) qué
> cuenta como "verificada" (ruta válida, control de la cuenta o titularidad), (c) si el filtro se
> pasa solo en el alta o en cada pago, (d) quién guarda el formulario fiscal y si sin él se bloquea
> el cobro.

---

## 1. Respuesta corta

**Stripe no puede enviar este ACH tal como lo pide la decisión 95.** Ninguna de sus dos vías encaja:

- **Connect** solo paga a la cuenta bancaria del propio titular de la cuenta conectada, y esa cuenta
  bancaria debe estar en el país de la cuenta conectada. Un vendedor colombiano no puede tener
  como cuenta externa una cuenta de EE. UU.
- **Global Payouts** sí envía ACH, pero solo a destinatarios con país EE. UU. (CO, AR y CL ni
  siquiera están en su lista). Además saca el dinero de la licencia de Stripe: los pagos salen de
  una cuenta Treasury de la plataforma, y Stripe advierte de que eso puede exigir licencia de
  transmisor de dinero. No recoge W-8BEN ni TIN.

**Propuesta: Trolley** (pensado para regalías y pagos a creadores). Cubre de forma documentada el
filtro de sanciones y los W-8BEN/W-9; la coincidencia de nombre y la verificación de la cuenta no
están documentadas y hay que confirmarlas con ellos antes de firmar. Coste aproximado:
**≈ USD 6 000 al año fijos + USD 1 por ACH**, más pequeños cargos por verificación y por formulario.

Antes de cerrar conviene: (1) un "no" escrito de ventas de Stripe, (2) dos pruebas en el sandbox
(§6, **pendientes**: la clave de test de `.env.local` caducó), y (3) que el abogado se pronuncie
sobre licencia y retenciones (§5). Las conclusiones de §2 se apoyan hoy solo en la documentación.

---

## 2. Stripe: qué permite y qué no

### 2.1 Connect con una cuenta bancaria de EE. UU. como cuenta externa — **no**

- La cuenta bancaria debe ser *"A physical bank account in that country denominated in a supported
  transfer currency for that country"*, con la única excepción de cuentas en EUR dentro de Europa.
  [Stripe Support — Requirements to open a Stripe account in another country](https://support.stripe.com/questions/requirements-to-open-a-stripe-account-in-another-country)
- Los pagos transfronterizos de Connect solo existen entre plataformas y cuentas en **EE. UU., Reino
  Unido, EEE, Canadá y Suiza**; fuera de ahí *"Stripe doesn’t support self-serve cross-border
  payouts"* y remite a ventas o a Global Payouts.
  [Connect cross-border payouts](https://docs.stripe.com/connect/cross-border-payouts)
- La misma página: *"You can’t make cross-border payouts to connected accounts under a recipient
  service agreement. For those accounts, use Global payouts."* Nuestras cuentas son v2 con
  `configuration.recipient` (ver §4). Qué acuerdo de servicio les asigna Stripe a las de fuera de
  la región: **pendiente de sandbox** (§6, fila 1.co.v1view).
- La única vía de Connect que llegaba a Latinoamérica era la de stablecoin (vista previa privada,
  solo particulares, Express obligatorio), que la decisión 95 retira.
  [Stablecoin payouts for Connect](https://docs.stripe.com/connect/stablecoin-payouts)

Abrir al vendedor una cuenta conectada **de país EE. UU.** no es una salida: pide dirección física
en EE. UU. y datos fiscales de EE. UU., y declararla sin tenerlos sería falsear la identidad.

### 2.2 Global Payouts — **técnicamente sí para destinatarios de EE. UU., no para nuestro caso**

[Global Payouts](https://docs.stripe.com/global-payouts) ·
[Recipient requirements](https://docs.stripe.com/global-payouts/recipient-requirements) ·
[Comparación con Connect](https://docs.stripe.com/connect/cross-border-payouts-to-recipients/compare-global-payouts)

| Punto | Lo que dice Stripe |
|---|---|
| Quién puede enviar | Empresas en EE. UU. y Reino Unido; requiere **Treasury** (cuenta financiera de la plataforma). |
| ACH a EE. UU. | Fila *"United States · USD · Local bank method"*, pero ligada al país del destinatario (`identity.country = US`). |
| Destinatarios de nuestros países | **CO, AR, CL, UY, PY no aparecen.** Sí aparecen PE, CR, DO, EC, SV, PA y MX, pero en su moneda local o por wire, no ACH a una cuenta de EE. UU. |
| Licencia | *"If you manage your customers’ funds, you might need a license such as an MTL."* En Connect: *"Covered by Stripe’s licensing."* Global Payouts *"is best for businesses that already hold the licenses required to move money themselves"*. |
| Identidad / KYC | Al destinatario solo se le piden "unos pocos datos" (correo, nombre, a veces dirección). No hay KYC como en Connect. |
| Sanciones | La página no describe el filtro sobre destinatarios. |
| Fiscal | [Tax reporting for Global Payouts](https://docs.stripe.com/global-payouts/tax-reporting): vista previa privada, solo 1099 para destinatarios de EE. UU.; *"Global Payouts doesn’t collect TINs from recipients"*; no verifica TIN con el IRS. Nada de W-8BEN. |
| Riesgo | Un pago solo se cancela mientras está en curso; las reversiones no están garantizadas. |

Conclusión: cumpliría el envío solo si mintiéramos sobre el país del destinatario, y aun así
perderíamos lo que Federico busca (identidad, sanciones e impuestos en manos de Stripe).

### 2.3 W-8 / W-9 en Stripe

[W-8 and W-9 tax forms](https://docs.stripe.com/connect/w8-w9-tax-forms): *"available in private
preview for US businesses"*. Recoge W-9, W-8BEN y W-8BEN-E; con Express u onboarding alojado sí se
puede pedir. Pero es para **cuentas conectadas**: no sirve si el pago no pasa por Connect. Precio:
el Dashboard lo muestra antes de activarlo (no es público).

### 2.4 Costes Stripe (referencia)

[Connect pricing](https://stripe.com/connect/pricing): USD 2 por cuenta activa al mes;
0,25 % + USD 0,25 por payout; transfronterizo "desde 0,25 %"; 1099: USD 2,99 por formulario
presentado al IRS, USD 1,49 por estado y USD 2,99 por envío postal. Global Payouts no publica precio.

---

## 3. Propuesta si Stripe no puede: Trolley

**Por qué Trolley:** está hecho para pagos masivos a creadores y titulares de regalías, y trae en
el mismo producto el filtro AML y los formularios fiscales del IRS. La cuenta bancaria lleva su
propio `country`/`currency`, aparte de la dirección del destinatario; que acepte a alguien que vive
en Colombia con una cuenta de EE. UU. es lo más probable, pero la documentación no lo dice:
**hay que confirmarlo con ventas**, igual que las dos casillas pendientes de abajo.

### 3.1 Los cuatro requisitos

| Requisito (según el hilo) | Cómo lo cubre Trolley | Estado |
|---|---|---|
| **Coincidencia de nombre** | La cuenta exige `accountHolderName`: *"Exact name of account owner/holder on their bank account."* Con *Trust* se verifica la identidad con documento y prueba de vida. La comparación nombre de la cuenta ↔ nombre verificado la podemos hacer nosotros al dar de alta. | **A confirmar**: no está documentado que Trolley compruebe el nombre contra el banco. Preguntar en ventas. |
| **Cuenta verificada** | La ruta (`branchId` en EE. UU.) se valida al alta; error inmediato si no existe. | **A confirmar**: la titularidad no está documentada. Si §1 exige titularidad, hace falta un verificador aparte (ver §3.3). |
| **Filtro de sanciones** | `complianceStatus`: *"AML watchlist compliance screening status for the Recipient"*, con estados `pending`, `review`, `verified`, `blocked`. | **Documentado.** Confirmar si se repite en cada pago. |
| **W-8BEN o W-9** | Trolley Tax: *"digital W8/W9 collection, automated withholding, and 1099/1042 e-filing"*; formularios por jurisdicción en el alta, firmados y guardados; reverificación al caducar. | **Documentado.** Confirmar que bloquea el cobro sin formulario válido. |

Fuentes: [API de Trolley](https://developers.trolley.com/api/) · [Trolley Tax](https://trolley.com/tax/) ·
[Trolley Trust](https://trolley.com/trust/) · [Precios](https://trolley.com/pricing/)

### 3.2 Coste (precios publicados, 2026-11-06)

| Concepto | Precio |
|---|---|
| Plan **Pay** (envío de pagos) | USD 2 399 / año |
| Plan **Tax** (W-8/W-9, retención, 1099/1042) — una jurisdicción | USD 2 399 / año |
| Plan **Trust** (verificación de identidad) | USD 1 199 / año, 10 verificaciones gratis al mes; luego USD 2,50 cada una |
| ACH doméstico (EE. UU.) | **USD 1,00 por pago** |
| Formularios al IRS | USD 2,00 por formulario |
| **Total fijo** | **≈ USD 5 997 / año (≈ USD 500 / mes)** |

Para el usuario: ARQ cobra **USD 3 por ACH recibido** y tarda de 3 a 6 días hábiles, según su centro de ayuda
([ARQ — recibir ACH](https://www.arqfinance.com/es-AR/help/articles/how-to-receive-an-ach-transfer)).
Conviene decirlo en la pantalla de cobro junto al coste de transferencia que se configure en /admin.

### 3.3 Alternativas descartadas o de reserva

- **Tipalti Mass Payments**: desde USD 249/mes según su
  [página de precios](https://tipalti.com/pricing/); dicen cubrir W-8/W-9 y OFAC, pero la tarifa por
  pago solo se da con presupuesto. Buena reserva si Trolley no confirma lo de §3.1.
- **Enviar el ACH nosotros** desde un banco de EE. UU. y montar aparte el KYC, las sanciones y los
  formularios fiscales: cargaríamos con los cuatro requisitos y con la licencia. Descartado.
- **Comprobar la titularidad con Stripe Financial Connections**, aunque el envío lo haga otro:
  Stripe la describe para verificar *"the name and address of the external bank account holder"*.
  No he comprobado si las cuentas de ARQ (Lead Bank) se pueden vincular. Solo vale si §1 exige
  titularidad y Trolley no la cubre.

---

## 4. Qué se reaprovecha del código (leído en `origin/main` @ `6bf4615`)

> Este worktree está 54 commits por detrás de `main`; la lectura se hizo sobre `origin/main`, sin tocarlo.

**Se queda tal cual (países con cuenta completa de Stripe):**
- `src/app/api/payouts/connect/route.ts`: alta v2 con `configuration.recipient` + `merchant` en la vía
  directa, clave idempotente por persona, `account_links` alojados.
- `src/lib/payout-disburse.ts` → `refreshConnectAccount` y `disburseBlock` para la vía Connect.
- `payout_connect_accounts` (024, 077) y el handler de `account.updated`.

**Se reaprovecha con cambios para la vía ACH:**
- **Libro de cobros**: `payout_earnings`, `payout_blocks` y `create_payout_block` (020, 065). El
  cálculo del coste ya distingue por `provider` (`stripe_connect_bank`, `stripe_connect_stablecoin`);
  se añade un proveedor nuevo con su coste en `platform_config`, que es el "transfer cost" de /admin.
- **`src/app/api/payouts/collect/route.ts`**: segundo factor, interruptor de pausa, ticket de
  institución y `railsFor`. Cambia la regla: las instituciones con cuenta de EE. UU. van por ACH y
  solo las que no la tienen van al ticket.
- **`src/lib/payout-rails.ts`**: `stripe_connect_stablecoin` y `usdcEnabled` se sustituyen por la
  vía ACH y el interruptor "US bank payouts open".
- **`provider_countries`** (059): `payout_usdc` deja de tener sentido; la "route per country" de §4
  de la enmienda encaja aquí (por ejemplo `payout_route in ('stripe_connect', 'us_bank_ach', 'none')`).
- **Patrón de `disburseBlock`**: idempotencia por `block_id`, `fail_payout_block` +
  aviso + ticket, `settle_payout_block`. La llamada a Stripe se cambia por la del proveedor.
- **Aviso de cambio de destino** (`payout-destination-notice.ts`, `check:payoutnotice`): igual de
  necesario cuando la persona cambie su cuenta de EE. UU.

**Nuevo, sin equivalente hoy:**
- Tabla del destinatario en el proveedor: id, estado del filtro (`pending/verified/blocked`),
  estado del formulario fiscal y estado de la cuenta.
- **Un estado "devuelto"** en el bloque. Hoy `paid` significa "llegó al saldo de Stripe de la
  persona". Un ACH puede devolverse días después (cuenta cerrada, nombre que no coincide), así que
  `paid` solo puede afirmarse con el webhook del proveedor, y una devolución tiene que reabrir las
  ganancias sin pagarlas dos veces.
- Retirada de USDC: 22 archivos según §3 de la enmienda (no lo he contado aún).

---

## 5. Lo que no decide la tecnología

1. **Licencia de transmisor.** Con Connect, Stripe dice que el flujo de pago está *"Covered by
   Stripe’s licensing"*. Con cualquier vía ACH fuera de Connect, el dinero del vendedor sale de
   nuestro saldo hacia el proveedor, y la plataforma entra en el flujo del pago. Que Trolley sea un
   proveedor con licencia no responde por sí solo si tbt.cafe necesita algo. **Para el abogado.**
2. **Retención sobre regalías a no residentes.** El W-8BEN sirve para eso: decidir si hay retención
   y a qué tasa por tratado. Si las regalías de reventa se consideran de fuente estadounidense,
   aparece el 1042-S. Trolley lo automatiza, pero el criterio es del abogado.
3. **Países excluidos por sanciones**, sea cual sea el proveedor: confirmar la lista con el
   abogado y reflejarla en `provider_countries`.

---

## 6. Comprobaciones propuestas (sandbox de Stripe, sin producción)

**Estado: pendientes de sandbox.** El script está escrito; la primera ejecución se paró con
`api_key_expired` porque la clave de test de `.env.local` ha caducado. No llegó a crear nada.
Cuando se rote la clave, basta con correr:

```bash
node /private/tmp/claude-501/-Users-henrygarzon-Projects-tbt-cafe--claude-worktrees-admiring-tereshkova-0db7ab/cead7cef-5b54-453c-a3ca-4c5205bdb796/scratchpad/sandbox-checks/run.js
```

El script no corre si la clave no es `sk_test_`, no la imprime, usa solo datos ficticios
(`Cliente Demo`, `cliente.demo+…@example.com`, ruta de prueba `110000000`) y no mueve dinero. Crea
cinco cuentas de prueba y deja los resultados en `results.json`, en la misma carpeta. Rellenan
esta tabla:

| Fila | Qué hace | Esperado (según la documentación) | Resultado |
|---|---|---|---|
| `1.co.create` | Cuenta v2 `recipient` CO, igual que `payouts/connect` | Se crea; `stripe_transfers` no activo sin la vista previa de stablecoin | *pendiente de sandbox* |
| `1.co.v1view` | Acuerdo de servicio y país, vistos por la API v1 | `recipient` | *pendiente de sandbox* |
| `1.co.us_bank` | Añadir una cuenta de EE. UU. como cuenta externa | **Rechazo** por país de la cuenta bancaria | *pendiente de sandbox* |
| `1.mx.us_bank` | Control: país con cuenta completa (MX) + cuenta de EE. UU. | Rechazo: la regla es de país, no de cobertura | *pendiente de sandbox* |
| `1.us.us_bank` | Control: cuenta US + cuenta de EE. UU. | Se acepta | *pendiente de sandbox* |
| `2.co.recipient` | Destinatario de Global Payouts CO con `bank_accounts.local` | Rechazo o `unsupported`; o falta de acceso a la vista previa | *pendiente de sandbox* |
| `2.co.us_bank` | Registrar una cuenta de EE. UU. para ese destinatario | Rechazo | *pendiente de sandbox* |
| `2.us.*` | Control: el mismo destinatario con país US | Se acepta si la cuenta tiene Global Payouts | *pendiente de sandbox* |

Si una fila contradice lo esperado, cambia §1 y §2, y hay que avisar a Federico antes de construir.

Además, sin depender del sandbox: escribir a ventas de Stripe (la propia documentación remite
ahí) para tener por escrito si hay alguna vía no autoservicio.

Y a Trolley: si comprueba el nombre contra el banco, si verifica la titularidad, si el filtro AML
se repite en cada pago, si sin formulario fiscal válido se bloquea el pago, y precio por volumen.

---

## Anexo — borrador de respuesta para TBT-5 (inglés, no publicado)

Federico — step 2, how the ACH is sent. This is the short version. I'll check it against §1 once
the amendment and Set 7 are attached; they're still not on this task.

**Stripe can't send it the way decision 95 needs.** This rests on Stripe's documentation, checked
6 November. The sandbox checks that would confirm it are written but haven't run yet: the test key
needs rotating first. I'll send the results as soon as I have them.
- **Connect** pays out only to a bank account in the connected account's own country, with an
  exception only for EUR accounts in Europe. A Colombian seller can't add a US account. Cross-border
  Connect payouts only work between the US, UK, EEA, Canada and Switzerland.
- **Global Payouts** does send ACH, but only to recipients whose country is the US. Colombia,
  Argentina and Chile aren't on its list at all. It also takes us out of Stripe's licensing: payouts
  come from our own Treasury account, and Stripe says that may need a money transmitter licence.
  It collects no TINs and no W-8BEN.
- Stripe's W-8/W-9 collection is in private preview, and only for Connect accounts.

**Proposal: Trolley**, which is built for royalty and creator payouts.
- Sanctions screen: yes. Every recipient carries an AML watchlist status (pending / verified / blocked).
- W-8BEN or W-9: yes. Forms are collected digitally, with withholding and 1099/1042 filing.
- Name match and account verified: the account holder name is required and identity is checked
  with ID and liveness. Their docs don't say whether they check the name or ownership against the
  bank. I'll ask them before we commit.
- Cost: about $6,000 a year in fixed plans (Pay, Tax and Trust), plus $1 per domestic ACH, $2.50 per
  ID check after 10 a month, and $2 per IRS form. ARQ charges its users $3 per incoming ACH.

**Needs a decision outside the code:**
1. Licensing. Off Connect, sellers' money leaves our balance to pay them. That's a question for counsel.
2. Withholding on royalties paid to non-US holders. The W-8BEN feeds it, but counsel sets the rule.

**Next, with your OK:** a written answer from Stripe sales, the sandbox results, and Trolley's
answers on name match and ownership. If any of them contradicts the above, I'll tell you before
building. Connect for full-account countries stays exactly as built.

Henry
