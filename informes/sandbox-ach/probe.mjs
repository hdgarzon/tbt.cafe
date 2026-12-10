// TBT-5 paso 2 — pruebas en el sandbox de Stripe. Solo lectura de la clave desde
// la variable STRIPE_TEST_KEY; rechaza cualquier clave que no sea de prueba.
// Datos ficticios únicamente. No mueve dinero: crea cuentas y métodos de pago, nada más.
import { writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const KEY = process.env.STRIPE_TEST_KEY || ''
if (!/^(sk|rk)_test_/.test(KEY)) {
  console.error('STRIPE_TEST_KEY ausente o no es una clave de prueba (sk_test_ / rk_test_). No se ejecuta nada.')
  process.exit(1)
}
const V2_VERSION = '2026-10-28.endive' // la que usan los ejemplos de docs.stripe.com/global-payouts
const OUT = join(dirname(fileURLToPath(import.meta.url)), 'results.json')
const stamp = Date.now()
const US_BANK = { routing: '110000000', account: '000123456789' } // números de prueba de Stripe

async function v1(path, params) {
  const body = new URLSearchParams(params)
  const r = await fetch(`https://api.stripe.com/v1/${path}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  })
  return { status: r.status, json: await r.json() }
}

async function v2(path, payload, context) {
  const headers = {
    Authorization: `Bearer ${KEY}`,
    'Content-Type': 'application/json',
    'Stripe-Version': V2_VERSION,
  }
  if (context) headers['Stripe-Context'] = context
  const r = await fetch(`https://api.stripe.com/v2/${path}`, { method: 'POST', headers, body: JSON.stringify(payload) })
  return { status: r.status, json: await r.json() }
}

function summarize(res) {
  if (res.status >= 400) {
    const e = res.json.error || {}
    return { ok: false, status: res.status, code: e.code || e.type || null, message: e.message || null }
  }
  const j = res.json
  return {
    ok: true,
    status: res.status,
    id: j.id,
    country: j.country || j.identity?.country || null,
    capabilities: j.capabilities || j.configuration?.recipient?.capabilities || null,
    requirements: j.requirements?.entries?.map((x) => x.description || x.awaiting_action_from) || null,
  }
}

function v2Recipient(country, capability) {
  return {
    contact_email: `cliente.demo+${country}-${capability}-${stamp}@example.com`,
    display_name: `Cliente Demo ${country.toUpperCase()}`,
    identity: { country, entity_type: 'individual' },
    configuration: { recipient: { capabilities: { bank_accounts: { [capability]: { requested: true } } } } },
    include: ['identity', 'configuration.recipient', 'requirements'],
  }
}

function usBankOsi() {
  return {
    payout_method_data: {
      type: 'bank_account',
      bank_account: { country: 'US', currency: 'usd', account_number: US_BANK.account, routing_number: US_BANK.routing },
    },
  }
}

function v1Account(country, withUsBank) {
  const p = {
    type: 'custom',
    country,
    business_type: 'individual',
    email: `cliente.demo+v1-${country}-${stamp}@example.com`,
    'capabilities[transfers][requested]': 'true',
  }
  if (country !== 'US') p['tos_acceptance[service_agreement]'] = 'recipient'
  if (withUsBank) {
    Object.assign(p, {
      'external_account[object]': 'bank_account',
      'external_account[country]': 'US',
      'external_account[currency]': 'usd',
      'external_account[routing_number]': US_BANK.routing,
      'external_account[account_number]': US_BANK.account,
    })
  }
  return p
}

async function main() {
  const rows = []
  const run = async (row, expected, fn) => {
    try {
      const res = await fn()
      rows.push({ row, expected, result: summarize(res) })
      return res
    } catch (err) {
      rows.push({ row, expected, result: { ok: false, thrown: String(err) } })
      return null
    }
  }

  // Connect (v1): ¿una cuenta conectada de Colombia puede tener una cuenta bancaria de EE. UU.?
  await run('C1 Connect CO recipient + cuenta EE. UU.', 'rechazo', () => v1('accounts', v1Account('CO', true)))
  await run('C2 Connect CO recipient sin banco', 'rechazo o creada (aclara si la plataforma puede abrir cuentas CO)', () => v1('accounts', v1Account('CO', false)))
  await run('C3 control: Connect US + cuenta EE. UU.', 'se crea', () => v1('accounts', v1Account('US', true)))

  // Global Payouts (v2): destinatario de Colombia con ACH a una cuenta de EE. UU.
  const g1 = await run('G1 control: GP destinatario US, bank_accounts.ach', 'se crea', () => v2('core/accounts', v2Recipient('us', 'ach')))
  const g2 = await run('G2 GP destinatario CO, bank_accounts.ach', 'rechazo', () => v2('core/accounts', v2Recipient('co', 'ach')))
  const g3 = await run('G3 GP destinatario CO, bank_accounts.local', 'rechazo (CO no está en la tabla)', () => v2('core/accounts', v2Recipient('co', 'local')))

  const coId = (g2 && g2.status < 400 && g2.json.id) || (g3 && g3.status < 400 && g3.json.id)
  if (coId) {
    await run('G4 GP destinatario CO + cuenta EE. UU. (OutboundSetupIntent)', 'rechazo', () => v2('money_management/outbound_setup_intents', usBankOsi(), coId))
  } else {
    rows.push({ row: 'G4 GP destinatario CO + cuenta EE. UU. (OutboundSetupIntent)', expected: 'rechazo', result: { skipped: 'no se creó ningún destinatario CO' } })
  }
  if (g1 && g1.status < 400) {
    await run('G5 control: GP destinatario US + cuenta EE. UU.', 'se crea (si la cuenta tiene Global Payouts)', () => v2('money_management/outbound_setup_intents', usBankOsi(), g1.json.id))
  }

  writeFileSync(OUT, JSON.stringify({ ran_at: new Date().toISOString(), v2_version: V2_VERSION, rows }, null, 2))
  return rows
}

main().then((rows) => {
  for (const r of rows) {
    const s = r.result
    const verdict = s.skipped ? `omitida: ${s.skipped}` : s.ok ? `OK ${s.id}` : `ERROR ${s.status ?? ''} ${s.code ?? ''} — ${s.message ?? s.thrown ?? ''}`
    console.log(`${r.row}\n  esperado: ${r.expected}\n  resultado: ${verdict}\n`)
  }
  console.log(`Resultados completos en ${OUT}`)
})
