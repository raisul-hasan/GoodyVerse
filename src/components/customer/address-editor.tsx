"use client";
import { useId, useState, type FormEvent } from "react";
import { Input, Select, Textarea, Checkbox } from "../ui/form-controls";
import { FormField } from "../ui/form-field";
import { Button } from "../ui/button";
import { requestAddresses } from "@/server/addresses/client";
import {
  saveAddressSchema,
  type SavedAddress,
} from "@/server/addresses/schemas";
import {
  commerceRequest,
  deliveryChoicesReplySchema,
} from "@/server/checkout/client";
export function AddressEditor({
  address,
  divisions,
  onSaved,
  onCancel,
}: {
  address: SavedAddress | null;
  divisions: string[];
  onSaved: (rows: SavedAddress[]) => void;
  onCancel: () => void;
}) {
  const id = useId(),
    [pending, setPending] = useState(false),
    [error, setError] = useState("");
  const [division, setDivision] = useState(address?.division ?? ""),
    [district, setDistrict] = useState(address?.district ?? ""),
    [areaId, setAreaId] = useState(address?.areaId ?? "");
  const [districts, setDistricts] = useState<string[]>(
      address ? [address.district] : [],
    ),
    [areas, setAreas] = useState<{ id: string; name: string }[]>(
      address ? [{ id: address.areaId, name: address.area }] : [],
    );
  async function divisionChange(value: string) {
    setPending(true);
    setError("");
    setDivision(value);
    setDistrict("");
    setAreaId("");
    setDistricts([]);
    setAreas([]);
    try {
      if (value)
        setDistricts(
          (
            await commerceRequest(
              "/api/checkout/areas",
              { division: value },
              deliveryChoicesReplySchema,
            )
          ).choices.districts,
        );
    } catch {
      setError("Delivery districts could not load. Choose the division again.");
    } finally {
      setPending(false);
    }
  }
  async function districtChange(value: string) {
    setPending(true);
    setError("");
    setDistrict(value);
    setAreaId("");
    setAreas([]);
    try {
      if (value)
        setAreas(
          (
            await commerceRequest(
              "/api/checkout/areas",
              { division, district: value },
              deliveryChoicesReplySchema,
            )
          ).choices.areas,
        );
    } catch {
      setError("Delivery areas could not load. Choose the district again.");
    } finally {
      setPending(false);
    }
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError("");
    const form = new FormData(event.currentTarget);
    try {
      const parsed = saveAddressSchema.safeParse({
        ...(address ? { id: address.id } : {}),
        version: address?.version ?? 0,
        label: form.get("label"),
        recipientName: form.get("recipientName"),
        phone: form.get("phone"),
        addressLine: form.get("addressLine"),
        postalCode: form.get("postalCode"),
        areaId,
        isDefault: form.get("isDefault") === "on",
      });
      if (!parsed.success)
        throw new Error("Check the address fields and choose a delivery area.");
      onSaved((await requestAddresses("save", parsed.data)).addresses);
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : "The address could not be saved.",
      );
    } finally {
      setPending(false);
    }
  }
  return (
    <form
      className="panel form-stack"
      onSubmit={submit}
      aria-label={address ? "Edit saved address" : "Add saved address"}
    >
      <h3>{address ? "Edit address" : "Add address"}</h3>
      <fieldset className="form-stack" disabled={pending}>
        <legend>Delivery address details</legend>
        <FormField id={`${id}-label`} label="Address label">
          <Input
            id={`${id}-label`}
            name="label"
            defaultValue={address?.label ?? ""}
            required
            maxLength={80}
          />
        </FormField>
        <FormField id={`${id}-name`} label="Recipient name">
          <Input
            id={`${id}-name`}
            name="recipientName"
            defaultValue={address?.recipientName ?? ""}
            autoComplete="name"
            required
            maxLength={120}
          />
        </FormField>
        <FormField id={`${id}-phone`} label="Mobile number">
          <Input
            id={`${id}-phone`}
            name="phone"
            type="tel"
            defaultValue={address?.phone ?? ""}
            autoComplete="tel"
            required
            maxLength={40}
          />
        </FormField>
        <FormField id={`${id}-division`} label="Division">
          <Select
            id={`${id}-division`}
            value={division}
            required
            onChange={(event) => void divisionChange(event.target.value)}
          >
            <option value="">Choose division</option>
            {[
              ...new Set([
                ...divisions,
                ...(address ? [address.division] : []),
              ]),
            ].map((value) => (
              <option key={value}>{value}</option>
            ))}
          </Select>
        </FormField>
        <FormField id={`${id}-district`} label="District">
          <Select
            id={`${id}-district`}
            value={district}
            required
            disabled={!division}
            onChange={(event) => void districtChange(event.target.value)}
          >
            <option value="">Choose district</option>
            {districts.map((value) => (
              <option key={value}>{value}</option>
            ))}
          </Select>
        </FormField>
        <FormField id={`${id}-area`} label="Delivery area">
          <Select
            id={`${id}-area`}
            value={areaId}
            required
            disabled={!district}
            onChange={(event) => setAreaId(event.target.value)}
          >
            <option value="">Choose area</option>
            {areas.map((value) => (
              <option key={value.id} value={value.id}>
                {value.name}
              </option>
            ))}
          </Select>
        </FormField>
        <FormField id={`${id}-address`} label="Street and delivery address">
          <Textarea
            id={`${id}-address`}
            name="addressLine"
            defaultValue={address?.addressLine ?? ""}
            autoComplete="street-address"
            required
            maxLength={500}
          />
        </FormField>
        <FormField id={`${id}-postal`} label="Postal code (optional)">
          <Input
            id={`${id}-postal`}
            name="postalCode"
            defaultValue={address?.postalCode ?? ""}
            inputMode="numeric"
            pattern="[0-9]{4}"
            maxLength={4}
          />
        </FormField>
        <Checkbox
          name="isDefault"
          label="Make this my default delivery address"
          defaultChecked={address?.isDefault ?? false}
        />
        <div className="button-row">
          <Button type="submit" loading={pending}>
            Save address
          </Button>
          <Button variant="outline" onClick={onCancel}>
            Cancel editing
          </Button>
        </div>
      </fieldset>
      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}
    </form>
  );
}
