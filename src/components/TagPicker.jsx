import { useState } from "react";

export function TagPicker({
  label,
  selected,
  options,
  onChange,
  placeholder = "Add another...",
}) {
  const [customValue, setCustomValue] = useState("");
  const allOptions = Array.from(new Set([...options, ...selected]));

  const toggleItem = (item) => {
    onChange(
      selected.includes(item)
        ? selected.filter((x) => x !== item)
        : [...selected, item]
    );
  };

  const addCustom = () => {
    const trimmed = customValue.trim();
    if (!trimmed) return;
    if (!selected.some((s) => s.toLowerCase() === trimmed.toLowerCase())) {
      onChange([...selected, trimmed]);
    }
    setCustomValue("");
  };

  return (
    <div className="field">
      <label>{label}</label>
      <div className="chips">
        {allOptions.map((item) => {
          const active = selected.includes(item);
          return (
            <button
              key={item}
              type="button"
              className={`chip ${active ? "on" : ""}`}
              aria-pressed={active}
              onClick={() => toggleItem(item)}
            >
              {item}
            </button>
          );
        })}
      </div>

      <div className="inline-add">
        <input
          type="text"
          value={customValue}
          onChange={(e) => setCustomValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              addCustom();
            }
          }}
          placeholder={placeholder}
        />
        <button type="button" className="btn btn-o" onClick={addCustom}>
          Add
        </button>
      </div>
    </div>
  );
}
