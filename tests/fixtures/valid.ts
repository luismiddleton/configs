export async function greet(name: string): Promise<string> {
  return `hello ${name}`;
}

export async function runValid(): Promise<string> {
  const items = [1, 2, 3];
  const doubled = items.map(x => x * 2);
  const first = doubled[0]!;
  const obj = {a: first, b: 2};
  const noop = () => {};
  noop();

  // @ts-ignore gts allows ban-ts-comment as a warning, not an error
  const ignored: string = 123;
  void ignored;

  const result = await greet('world');
  return `${result}-${obj.a}`;
}
