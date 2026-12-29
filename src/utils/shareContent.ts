/* Opens the share menu, or copies the link when the browser has none. True when the menu was shown. */
export async function shareContent(input: {title: string; text: string; url: string}): Promise<boolean> {
  if (navigator.share) {
    await navigator.share(input);
    return true;
  }
  await navigator.clipboard.writeText(input.url);
  return false;
}
