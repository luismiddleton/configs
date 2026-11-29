export function checkEqual(a: unknown, b: unknown): boolean {
  return a == b;
}

export function useVar(): number {
  var x = 1;
  return x;
}

export function useFunctionCallback(items: number[]): number[] {
  return items.map(function (n) {
    return n + 1;
  });
}

export function useExplicitAny(x: any): any {
  return x;
}

declare const describe: {only: (name: string, fn: () => void) => void};
export function badTestOnly(): void {
  describe.only('suite', () => {});
}
