import { sha256 } from '@noble/hashes/sha2.js'
import { bytesToHex, utf8ToBytes } from '@noble/hashes/utils.js'

// Identical UTF-8 bindings for the Node gateway and the in-tab simulation.
export function sha256Hex(...parts: string[]) {
  const hash = sha256.create()
  for (const part of parts) hash.update(utf8ToBytes(part))
  return bytesToHex(hash.digest())
}
