export function jsonOk<T>(data: T, status = 200) {
  return Response.json(data, { status });
}

export function jsonError(error: string, status: number) {
  return Response.json({ error }, { status });
}
