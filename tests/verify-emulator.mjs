import assert from 'node:assert/strict'

export async function verificationCode(email) {
  assert.equal(process.env.FIREBASE_AUTH_EMULATOR_HOST, '127.0.0.1:9099')
  const response = await fetch('http://127.0.0.1:9099/emulator/v1/projects/demo-ruralai/oobCodes')
  assert(response.ok)
  const { oobCodes } = await response.json()
  const message = oobCodes.findLast(
    (item) => item.email === email && item.requestType === 'VERIFY_EMAIL',
  )
  assert(message, 'Expected Firebase to send a verification message')
  return message.oobCode
}

export async function followLink(email) {
  const oobCode = await verificationCode(email)
  const result = await fetch(
    'http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:update?key=demo-key',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ oobCode }),
    },
  )
  assert(result.ok, 'Firebase emulator rejected the verification link')
}
