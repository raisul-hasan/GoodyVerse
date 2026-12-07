"use client";
import type { ComponentProps } from "react";
import { Tabs } from "../ui/tabs";
export function AdminEditorSections(props: ComponentProps<typeof Tabs>) {
  return (
    <div className="admin-editor-sections">
      <div className="admin-editor-section-heading">
        <h2>Product content</h2>
        <p>
          Save product details privately, then preview and publish. Posted stock
          changes take effect immediately.
        </p>
      </div>
      <Tabs {...props} />
    </div>
  );
}
