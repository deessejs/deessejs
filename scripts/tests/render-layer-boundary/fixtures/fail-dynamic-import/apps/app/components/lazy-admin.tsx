export async function LazyAdmin() {
  const auth = await import("@workspace/auth")
  return <p>{typeof auth}</p>
}
