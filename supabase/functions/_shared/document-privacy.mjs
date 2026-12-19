// Opaque files cannot be certified from user-controlled metadata, consent or MIME.
// No wallet path, runtime override or caller-provided trust flag is accepted.
export function requireVerifiedDocument() {
  throw Object.assign(new Error('private_document'),{code:'private_document'});
}
