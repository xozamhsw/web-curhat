import { TextareaHTMLAttributes } from "react";

export default function Textarea(
  props: TextareaHTMLAttributes<HTMLTextAreaElement>
) {
  return (
    <textarea
      {...props}
      className="w-full p-3 rounded-xl bg-zinc-900 border border-zinc-800"
    />
  );
}
