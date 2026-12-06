export interface SecretHasher {
  hash(secret: string): Promise<string>
  verify(secret: string, hash: string): Promise<boolean>
}

export const argon2Hasher: SecretHasher = {
  hash: (secret) => Bun.password.hash(secret, { algorithm: 'argon2id' }),
  verify: (secret, hash) => Bun.password.verify(secret, hash),
}
