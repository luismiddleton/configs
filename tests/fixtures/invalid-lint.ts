async function doWork(): Promise<void> {
  await Promise.resolve();
}

export function triggerFloatingPromise(): void {
  doWork();
}
