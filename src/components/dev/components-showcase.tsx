"use client";

import { useRef, useState } from "react";
import { Accordion } from "../ui/accordion";
import { Badge } from "../ui/badge";
import { Button } from "../ui/button";
import { Dialog } from "../ui/dialog";
import { Drawer, BottomSheet } from "../ui/drawer";
import { EmptyState, ErrorState, Skeleton } from "../ui/feedback";
import {
  Checkbox,
  Input,
  Radio,
  Select,
  Switch,
  Textarea,
} from "../ui/form-controls";
import { FormField } from "../ui/form-field";
import { Tabs } from "../ui/tabs";
import { Toast } from "../ui/toast";

export function ComponentsShowcase() {
  const dialogTrigger = useRef<HTMLButtonElement>(null);
  const drawerTrigger = useRef<HTMLButtonElement>(null);
  const sheetTrigger = useRef<HTMLButtonElement>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  return (
    <div className="container-shell page-section stack">
      <h1>Component workshop</h1>
      <p>
        Development only. These controls demonstrate interface states; they do
        not create merchant records.
      </p>
      <section className="panel stack" aria-labelledby="demo-actions">
        <h2 id="demo-actions">Actions and feedback</h2>
        <div className="row">
          <Button>Primary action</Button>
          <Button variant="outline">Outline action</Button>
          <Button variant="ghost">Quiet action</Button>
          <Button variant="destructive">Destructive action</Button>
          <Button disabled>Disabled action</Button>
          <Button loading>Saving example</Button>
        </div>
        <div className="row">
          <Badge>Draft example</Badge>
          <Badge tone="success">Success example</Badge>
          <Badge tone="warning">Warning example</Badge>
        </div>
        <Toast message="Example status message" />
        <ErrorState title="Example error">
          Please check the highlighted fields.
        </ErrorState>
        <Skeleton label="Example loading state" />
        <EmptyState title="Example empty state">
          Records appear here after they are added.
        </EmptyState>
      </section>
      <section className="panel stack" aria-labelledby="demo-forms">
        <h2 id="demo-forms">Form controls</h2>
        <FormField
          id="demo-title"
          label="Example title"
          hint="Text entered here stays in this demonstration."
        >
          <Input id="demo-title" aria-describedby="demo-title-hint" />
        </FormField>
        <FormField
          id="demo-error"
          label="Example required field"
          error="Enter a value before saving."
        >
          <Input
            id="demo-error"
            aria-invalid="true"
            aria-describedby="demo-error-error"
          />
        </FormField>
        <FormField id="demo-notes" label="Example notes">
          <Textarea id="demo-notes" />
        </FormField>
        <FormField id="demo-select" label="Example select">
          <Select id="demo-select">
            <option>First choice</option>
            <option>Second choice</option>
          </Select>
        </FormField>
        <Checkbox label="Example checkbox" />
        <Switch label="Example switch" />
        <fieldset>
          <legend>Example radio group</legend>
          <div className="row">
            <Radio name="demo-radio" value="first" label="First radio" />
            <Radio name="demo-radio" value="second" label="Second radio" />
          </div>
        </fieldset>
      </section>
      <section className="panel stack" aria-labelledby="demo-panels">
        <h2 id="demo-panels">Panels and overlays</h2>
        <Tabs
          label="Example tabs"
          items={[
            {
              id: "first",
              label: "First panel",
              content: "First panel content",
            },
            {
              id: "second",
              label: "Second panel",
              content: "Second panel content",
            },
          ]}
        />
        <Accordion title="Example disclosure">
          <p>Disclosure content is available without animation.</p>
        </Accordion>
        <div className="row">
          <Button ref={dialogTrigger} onClick={() => setDialogOpen(true)}>
            Open example dialog
          </Button>
          <Button ref={drawerTrigger} onClick={() => setDrawerOpen(true)}>
            Open example drawer
          </Button>
          <Button ref={sheetTrigger} onClick={() => setSheetOpen(true)}>
            Open example sheet
          </Button>
        </div>
      </section>
      <Dialog
        returnFocusRef={dialogTrigger}
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        title="Example dialog"
      >
        <p>This is a focus-contained native dialog.</p>
        <FormField id="dialog-note" label="Dialog note">
          <Input id="dialog-note" />
        </FormField>
      </Dialog>
      <Drawer
        returnFocusRef={drawerTrigger}
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        title="Example drawer"
      >
        <p>Drawer content</p>
      </Drawer>
      <BottomSheet
        returnFocusRef={sheetTrigger}
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        title="Example sheet"
      >
        <p>Bottom sheet content</p>
      </BottomSheet>
    </div>
  );
}
