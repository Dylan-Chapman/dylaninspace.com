/** Stops the script with a message saying what to fix. */
export function fail(message: string): never {
  console.error(message);
  process.exit(1);
}
