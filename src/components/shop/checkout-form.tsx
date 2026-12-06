"use client";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useShopping } from "./shopping-provider";
import { Button } from "../ui/button";
import { FormField } from "../ui/form-field";
import { Input, Select, Textarea, Checkbox, Radio } from "../ui/form-controls";
import { CheckoutSummary } from "./checkout-summary";
import { requestAddresses } from "@/server/addresses/client";
import type { SavedAddress } from "@/server/addresses/schemas";
import {
  commerceRequest,
  CommerceClientError,
  checkoutStateReplySchema,
  deliveryChoicesReplySchema,
  checkoutQuoteReplySchema,
  checkoutPlacedReplySchema,
  type CheckoutQuote,
} from "@/server/checkout/client";
import {
  checkoutInputSchema,
  type CheckoutInput,
  type CheckoutPlacement,
} from "@/server/checkout/schemas";
export function CheckoutForm() {
  const shopping = useShopping();
  return <CheckoutContents key={shopping?.viewerVersion ?? 0} />;
}
function CheckoutContents() {
  const id = useId(),
    router = useRouter(),
    shopping = useShopping();
  const [ready, setReady] = useState<boolean | null>(null),
    [divisions, setDivisions] = useState<string[]>([]),
    [districts, setDistricts] = useState<string[]>([]),
    [areas, setAreas] = useState<{ id: string; name: string }[]>([]);
  const [customer, setCustomer] = useState(false),
    [customerEmail, setCustomerEmail] = useState(""),
    [savedAddresses, setSavedAddresses] = useState<SavedAddress[]>([]);
  const [contact, setContact] = useState({
    name: "",
    phone: "",
    addressLine: "",
    postalCode: "",
  });
  const [division, setDivision] = useState(""),
    [district, setDistrict] = useState(""),
    [areaId, setAreaId] = useState("");
  const [pending, setPending] = useState(false),
    [error, setError] = useState(""),
    [quote, setQuote] = useState<CheckoutQuote | null>(null),
    [reviewed, setReviewed] = useState(false),
    [uncertain, setUncertain] = useState(false);
  const input = useRef<CheckoutInput | null>(null),
    submission = useRef<CheckoutPlacement | null>(null),
    geography = useRef(0);
  async function load() {
    setError("");
    try {
      const reply = await commerceRequest(
        "/api/checkout/state",
        undefined,
        checkoutStateReplySchema,
      );
      setReady(reply.ready);
      setDivisions(reply.choices.divisions);
      setCustomer(reply.customer);
      setCustomerEmail(reply.email ?? "");
      if (reply.customer)
        setSavedAddresses((await requestAddresses("list")).addresses);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Please retry.");
    }
  }
  useEffect(() => {
    let active = true;
    void commerceRequest(
      "/api/checkout/state",
      undefined,
      checkoutStateReplySchema,
    )
      .then((reply) => {
        if (active) {
          setReady(reply.ready);
          setDivisions(reply.choices.divisions);
          setCustomer(reply.customer);
          setCustomerEmail(reply.email ?? "");
          if (reply.customer)
            void requestAddresses("list")
              .then((result) => {
                if (active) setSavedAddresses(result.addresses);
              })
              .catch(() => {
                if (active)
                  setError(
                    "Saved addresses could not load. You can enter your delivery details manually.",
                  );
              });
        }
      })
      .catch(() => {
        if (active) setError("Checkout could not be loaded. Try again.");
      });
    return () => {
      active = false;
    };
  }, []);
  function invalidate() {
    setQuote(null);
    setReviewed(false);
    input.current = null;
    submission.current = null;
  }
  async function chooseDivision(value: string) {
    const sequence = ++geography.current;
    setDivision(value);
    setDistrict("");
    setAreaId("");
    setDistricts([]);
    setAreas([]);
    invalidate();
    if (!value) return;
    setPending(true);
    try {
      const reply = await commerceRequest(
        "/api/checkout/areas",
        { division: value },
        deliveryChoicesReplySchema,
      );
      if (sequence === geography.current) setDistricts(reply.choices.districts);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Please retry.");
    } finally {
      if (sequence === geography.current) setPending(false);
    }
  }
  async function chooseDistrict(value: string) {
    const sequence = ++geography.current;
    setDistrict(value);
    setAreaId("");
    setAreas([]);
    invalidate();
    if (!value) return;
    setPending(true);
    try {
      const reply = await commerceRequest(
        "/api/checkout/areas",
        { division, district: value },
        deliveryChoicesReplySchema,
      );
      if (sequence === geography.current) setAreas(reply.choices.areas);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Please retry.");
    } finally {
      if (sequence === geography.current) setPending(false);
    }
  }
  async function review(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!shopping?.state) return;
    setPending(true);
    setError("");
    invalidate();
    try {
      const data = new FormData(event.currentTarget),
        parsed = checkoutInputSchema.safeParse({
          cartVersion: shopping.state.cartVersion,
          contact: {
            name: String(data.get("name") ?? ""),
            phone: String(data.get("phone") ?? ""),
            email: String(data.get("email") ?? "").trim(),
          },
          address: {
            addressLine: String(data.get("addressLine") ?? ""),
            postalCode: String(data.get("postalCode") ?? ""),
            areaId,
          },
          paymentMethod: "cod",
          acceptPolicies: data.get("policies") === "on",
        });
      if (!parsed.success)
        throw new Error(
          "Check your name, Bangladesh mobile number, email, delivery address and policy agreement.",
        );
      const reply = await commerceRequest(
        "/api/checkout/quote",
        parsed.data,
        checkoutQuoteReplySchema,
      );
      input.current = parsed.data;
      setQuote(reply.quote);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Please retry.");
    } finally {
      setPending(false);
    }
  }
  async function place() {
    if (!input.current || !quote || !reviewed || !shopping) return;
    setPending(true);
    setError("");
    submission.current ??= {
      ...input.current,
      requestId: crypto.randomUUID(),
      quoteDigest: quote.quoteDigest,
      quoteIssuedAt: quote.quoteIssuedAt,
    };
    try {
      const reply = await commerceRequest(
        "/api/checkout/place",
        submission.current,
        checkoutPlacedReplySchema,
      );
      void shopping.refresh();
      router.replace(`/order-confirmation/${reply.orderId}`);
    } catch (failure) {
      const interrupted =
        failure instanceof CommerceClientError &&
        (failure.status === 0 || failure.status >= 500);
      setUncertain(interrupted);
      setError(failure instanceof Error ? failure.message : "Please retry.");
      if (!interrupted) {
        invalidate();
        void shopping.refresh();
      }
    } finally {
      setPending(false);
    }
  }
  if (ready === null || !shopping?.state)
    return (
      <div className="form-stack">
        <p role={error ? "alert" : "status"}>
          {error || "Loading secure checkout…"}
        </p>
        {error && (
          <Button
            onClick={() => {
              void load();
              void shopping?.refresh();
            }}
          >
            Try again
          </Button>
        )}
      </div>
    );
  if (!ready && !uncertain)
    return (
      <div className="panel form-stack">
        <h2>New orders are currently unavailable</h2>
        <p>
          The shop must publish delivery areas and checkout policies before
          orders can open.
        </p>
        <Link href="/cart" prefetch={false}>
          Return to your cart
        </Link>
      </div>
    );
  if (!shopping.state.cart.length && !uncertain)
    return (
      <div className="panel form-stack">
        <h2>Your cart is empty</h2>
        <p>Add an available item before checking out.</p>
        <Link href="/shop" prefetch={false}>
          Explore the shop
        </Link>
      </div>
    );
  if (shopping.state.cart.some((line) => line.issue) && !uncertain)
    return (
      <div className="panel form-stack">
        <h2>Review your cart first</h2>
        <p>Some items or quantities are no longer available.</p>
        <Link href="/cart" prefetch={false}>
          Review cart
        </Link>
      </div>
    );
  return (
    <div className="cart-layout">
      <form
        className="form-stack"
        onSubmit={review}
        onChange={() => {
          if (!uncertain) invalidate();
        }}
        aria-label="Checkout details"
      >
        {customer && savedAddresses.length > 0 && (
          <FormField id={`${id}-saved`} label="Use a saved address">
            <Select
              id={`${id}-saved`}
              disabled={pending || uncertain}
              defaultValue=""
              onChange={(event) => {
                invalidate();
                const saved = savedAddresses.find(
                  (address) => address.id === event.target.value,
                );
                if (!saved) return;
                setDivision(saved.division);
                setDistrict(saved.district);
                setAreaId(saved.areaId);
                setDistricts([saved.district]);
                setAreas([{ id: saved.areaId, name: saved.area }]);
                setContact({
                  name: saved.recipientName,
                  phone: saved.phone,
                  addressLine: saved.addressLine,
                  postalCode: saved.postalCode,
                });
              }}
            >
              <option value="">Enter an address manually</option>
              {savedAddresses
                .filter((address) => address.available)
                .map((address) => (
                  <option key={address.id} value={address.id}>
                    {address.label}
                    {address.isDefault ? " · Default" : ""}
                  </option>
                ))}
            </Select>
          </FormField>
        )}
        <fieldset className="panel form-stack" disabled={pending || uncertain}>
          <legend>Contact and delivery</legend>
          <FormField id={`${id}-name`} label="Full name">
            <Input
              id={`${id}-name`}
              name="name"
              value={contact.name}
              onChange={(event) =>
                setContact((value) => ({ ...value, name: event.target.value }))
              }
              autoComplete="name"
              required
              maxLength={120}
            />
          </FormField>
          <FormField id={`${id}-phone`} label="Mobile number">
            <Input
              id={`${id}-phone`}
              name="phone"
              value={contact.phone}
              onChange={(event) =>
                setContact((value) => ({ ...value, phone: event.target.value }))
              }
              type="tel"
              autoComplete="tel"
              required
              maxLength={40}
            />
          </FormField>
          <FormField id={`${id}-email`} label="Email (optional for guests)">
            <Input
              id={`${id}-email`}
              name="email"
              defaultValue={customerEmail}
              readOnly={customer}
              type="email"
              autoComplete="email"
              maxLength={254}
            />
          </FormField>
          <FormField id={`${id}-division`} label="Division">
            <Select
              id={`${id}-division`}
              value={division}
              required
              onChange={(event) => void chooseDivision(event.target.value)}
            >
              <option value="">Choose division</option>
              {divisions.map((value) => (
                <option key={value}>{value}</option>
              ))}
            </Select>
          </FormField>
          <FormField id={`${id}-district`} label="District">
            <Select
              id={`${id}-district`}
              value={district}
              required
              disabled={!division || pending}
              onChange={(event) => void chooseDistrict(event.target.value)}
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
              disabled={!district || pending}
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
              value={contact.addressLine}
              onChange={(event) =>
                setContact((value) => ({
                  ...value,
                  addressLine: event.target.value,
                }))
              }
              autoComplete="street-address"
              required
              maxLength={500}
            />
          </FormField>
          <FormField id={`${id}-postal`} label="Postal code (optional)">
            <Input
              id={`${id}-postal`}
              name="postalCode"
              value={contact.postalCode}
              onChange={(event) =>
                setContact((value) => ({
                  ...value,
                  postalCode: event.target.value,
                }))
              }
              inputMode="numeric"
              autoComplete="postal-code"
              pattern="[0-9]{4}"
              maxLength={4}
            />
          </FormField>
          <Radio
            name="paymentMethod"
            label="Cash on delivery"
            value="cod"
            checked
            readOnly
          />
          <Checkbox
            name="policies"
            label="I agree to the published terms and returns policy, available in the final review"
            required
          />
          <Button type="submit" loading={pending}>
            Review final total
          </Button>
        </fieldset>
      </form>
      <div className="form-stack">
        {quote ? (
          <>
            <CheckoutSummary quote={quote} />
            <Checkbox
              label="I reviewed the final total and delivery details"
              checked={reviewed}
              disabled={pending || uncertain}
              onChange={(event) => setReviewed(event.target.checked)}
            />
            <Button
              disabled={!reviewed || pending}
              loading={pending}
              onClick={() => void place()}
            >
              {uncertain ? "Retry the same order request" : "Place COD order"}
            </Button>
            {uncertain && (
              <p role="status">
                The response was interrupted. Retry this same request so an
                existing order is returned without placing a second order.
              </p>
            )}
          </>
        ) : (
          <aside className="panel form-stack">
            <h2>Your order</h2>
            <p>
              Choose your delivery area and review the final server total before
              placing your order.
            </p>
          </aside>
        )}
        {error && (
          <p role="alert" className="form-error">
            {error}
          </p>
        )}
        <Link href="/cart" prefetch={false}>
          Return to cart
        </Link>
      </div>
    </div>
  );
}
