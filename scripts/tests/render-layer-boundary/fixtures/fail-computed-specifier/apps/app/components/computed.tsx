export async function Computed() {
  const name = "@workspace/" + "database"
  const database = await import(name)
  return <p>{typeof database}</p>
}
