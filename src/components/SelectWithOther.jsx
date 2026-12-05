const OTHER_VALUE = "__other__";

export function SelectWithOther({
  id,
  label,
  value,
  options,
  onChange,
  otherPlaceholder = "Write your own...",
}) {
  const isPreset = options.includes(value);
  const selectValue = isPreset ? value : OTHER_VALUE;

  const handleSelectChange = (event) => {
    const next = event.target.value;
    if (next === OTHER_VALUE) {
      if (isPreset) onChange("");
    } else {
      onChange(next);
    }
  };

  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <select id={id} value={selectValue} onChange={handleSelectChange}>
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
        <option value={OTHER_VALUE}>Other (write your own)</option>
      </select>

      {selectValue === OTHER_VALUE && (
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={otherPlaceholder}
          aria-label={`${label} (custom)`}
          style={{ marginTop: 10 }}
          required
        />
      )}
    </div>
  );
}
