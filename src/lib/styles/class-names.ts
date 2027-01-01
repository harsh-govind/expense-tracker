export function joinClassNames(
  ...classNames: Array<string | null | false | undefined>
) {
  return classNames.filter(Boolean).join(" ");
}
