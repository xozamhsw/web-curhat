import { BAD_WORDS } from "@/lib/utils/badWords";

export function sanitizeText(text: string) {
  let result = text;

  BAD_WORDS.forEach((word) => {
    const regex = new RegExp(word, "gi");
    result = result.replace(regex, "*".repeat(word.length));
  });

  return result;
}
