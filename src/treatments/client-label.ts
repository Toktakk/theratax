export function clientLabel(
  client: { name: string; automatic: boolean },
  clientNumber: number,
): string {
  return client.automatic ? `Client ${clientNumber}` : client.name;
}
