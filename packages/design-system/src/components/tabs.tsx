import {
  useId,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
} from "react";

import { classNames } from "../lib/class-names";

export interface TabItem {
  content: ReactNode;
  disabled?: boolean;
  id: string;
  label: ReactNode;
}

export interface TabsProps {
  "aria-label": string;
  className?: string;
  defaultValue?: string;
  items: readonly TabItem[];
  onValueChange?: (value: string) => void;
  value?: string;
}

export function Tabs({
  "aria-label": ariaLabel,
  className,
  defaultValue,
  items,
  onValueChange,
  value,
}: TabsProps) {
  const baseId = useId();
  const firstEnabled = items.find((item) => !item.disabled)?.id ?? "";
  const [internalValue, setInternalValue] = useState(
    defaultValue ?? firstEnabled,
  );
  const selectedValue = value ?? internalValue;
  const selectedItem =
    items.find((item) => item.id === selectedValue && !item.disabled) ??
    items.find((item) => !item.disabled);

  function select(nextValue: string) {
    if (value === undefined) setInternalValue(nextValue);
    onValueChange?.(nextValue);
  }

  function handleKeyDown(event: ReactKeyboardEvent<HTMLButtonElement>) {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) {
      return;
    }

    event.preventDefault();
    const enabledItems = items.filter((item) => !item.disabled);
    const currentIndex = enabledItems.findIndex(
      (item) => item.id === selectedItem?.id,
    );
    let nextIndex = currentIndex;

    if (event.key === "Home") nextIndex = 0;
    if (event.key === "End") nextIndex = enabledItems.length - 1;
    if (event.key === "ArrowRight") {
      nextIndex = (currentIndex + 1) % enabledItems.length;
    }
    if (event.key === "ArrowLeft") {
      nextIndex =
        (currentIndex - 1 + enabledItems.length) % enabledItems.length;
    }

    const nextItem = enabledItems[nextIndex];
    if (!nextItem) return;
    select(nextItem.id);
    document.getElementById(`${baseId}-tab-${nextItem.id}`)?.focus();
  }

  return (
    <div className={classNames("charto-tabs", className)}>
      <div aria-label={ariaLabel} className="charto-tabs__list" role="tablist">
        {items.map((item) => {
          const selected = item.id === selectedItem?.id;
          return (
            <button
              aria-controls={`${baseId}-panel-${item.id}`}
              aria-selected={selected}
              className="charto-tabs__tab"
              disabled={item.disabled}
              id={`${baseId}-tab-${item.id}`}
              key={item.id}
              onClick={() => select(item.id)}
              onKeyDown={handleKeyDown}
              role="tab"
              tabIndex={selected ? 0 : -1}
              type="button"
            >
              {item.label}
            </button>
          );
        })}
      </div>
      {selectedItem && (
        <div
          aria-labelledby={`${baseId}-tab-${selectedItem.id}`}
          className="charto-tabs__panel"
          id={`${baseId}-panel-${selectedItem.id}`}
          role="tabpanel"
          tabIndex={0}
        >
          {selectedItem.content}
        </div>
      )}
    </div>
  );
}
