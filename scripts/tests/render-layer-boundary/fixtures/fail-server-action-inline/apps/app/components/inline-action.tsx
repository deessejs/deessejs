export function InlineAction() {
  async function save(formData: FormData): Promise<void> {
    "use server"
    void formData
  }
  return <form action={save} />
}
