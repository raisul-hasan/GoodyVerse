import type {
  InputHTMLAttributes,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from "react";

export function Input(props: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={`control ${props.className ?? ""}`} />;
}
export function Textarea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...props} className={`control ${props.className ?? ""}`} />;
}
export function Select(props: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} className={`control ${props.className ?? ""}`} />;
}
type ChoiceProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type"> & {
  label: string;
};
export function Checkbox({ label, ...props }: ChoiceProps) {
  return (
    <label className="choice">
      <input {...props} type="checkbox" />
      {label}
    </label>
  );
}
export function Radio({ label, ...props }: ChoiceProps) {
  return (
    <label className="choice">
      <input {...props} type="radio" />
      {label}
    </label>
  );
}
export function Switch({ label, ...props }: ChoiceProps) {
  return (
    <label className="choice">
      <input {...props} type="checkbox" role="switch" />
      {label}
    </label>
  );
}
