"use client";
import { useId } from "react";
import type { CmsSaveInput } from "@/server/cms/schemas";
import { Button } from "../ui/button";
import { Input, Textarea } from "../ui/form-controls";
import { FormField } from "../ui/form-field";
type Settings = Extract<CmsSaveInput, { kind: "settings" }>;
export function SettingsEditor({
  value,
  onChange,
}: {
  value: Settings;
  onChange: (settings: Settings) => void;
}) {
  const prefix = useId();
  return (
    <div className="form-stack">
      <p className="form-hint">
        Enter confirmed public shop information. Leave unknown values empty.
        These fields do not configure shipping fees, tax, payment, accounts or
        theme tokens.
      </p>
      <FormField id={prefix + "-name"} label="Public business name">
        <Input
          id={prefix + "-name"}
          maxLength={250}
          value={value.businessName}
          onChange={(event) =>
            onChange({ ...value, businessName: event.target.value })
          }
        />
      </FormField>
      <FormField id={prefix + "-tagline"} label="Public tagline">
        <Textarea
          id={prefix + "-tagline"}
          maxLength={500}
          value={value.tagline}
          onChange={(event) =>
            onChange({ ...value, tagline: event.target.value })
          }
        />
      </FormField>
      <FormField id={prefix + "-address"} label="Public address">
        <Textarea
          id={prefix + "-address"}
          maxLength={1000}
          value={value.address}
          onChange={(event) =>
            onChange({ ...value, address: event.target.value })
          }
        />
      </FormField>
      <FormField id={prefix + "-phone"} label="Public phone">
        <Input
          id={prefix + "-phone"}
          type="tel"
          maxLength={50}
          value={value.phone}
          onChange={(event) =>
            onChange({ ...value, phone: event.target.value })
          }
        />
      </FormField>
      <FormField id={prefix + "-email"} label="Public email">
        <Input
          id={prefix + "-email"}
          type="email"
          maxLength={254}
          value={value.email}
          onChange={(event) =>
            onChange({ ...value, email: event.target.value })
          }
        />
      </FormField>
      <FormField id={prefix + "-hours"} label="Public opening hours">
        <Textarea
          id={prefix + "-hours"}
          maxLength={1000}
          value={value.hours}
          onChange={(event) =>
            onChange({ ...value, hours: event.target.value })
          }
        />
      </FormField>
      <h2>Public social links</h2>
      <p className="form-hint">
        Optional Facebook or Instagram HTTPS links. These are plain links; no
        embedded widgets or tracking scripts are added.
      </p>
      {value.socialLinks.map((link, index) => (
        <fieldset className="editor-card form-stack" key={index}>
          <legend>Social link {index + 1}</legend>
          <FormField id={prefix + index + "-label"} label="Social link label">
            <Input
              id={prefix + index + "-label"}
              maxLength={100}
              value={link.label}
              onChange={(event) =>
                onChange({
                  ...value,
                  socialLinks: value.socialLinks.map((item, position) =>
                    position === index
                      ? { ...item, label: event.target.value }
                      : item,
                  ),
                })
              }
            />
          </FormField>
          <FormField id={prefix + index + "-href"} label="Social link URL">
            <Input
              id={prefix + index + "-href"}
              type="url"
              maxLength={2048}
              value={link.href}
              onChange={(event) =>
                onChange({
                  ...value,
                  socialLinks: value.socialLinks.map((item, position) =>
                    position === index
                      ? { ...item, href: event.target.value }
                      : item,
                  ),
                })
              }
            />
          </FormField>
          <Button
            variant="outline"
            onClick={() =>
              onChange({
                ...value,
                socialLinks: value.socialLinks.filter(
                  (_, position) => position !== index,
                ),
              })
            }
          >
            Remove social link {index + 1}
          </Button>
        </fieldset>
      ))}
      <Button
        variant="outline"
        disabled={value.socialLinks.length >= 10}
        onClick={() =>
          onChange({
            ...value,
            socialLinks: [...value.socialLinks, { label: "", href: "" }],
          })
        }
      >
        Add social link
      </Button>
    </div>
  );
}
